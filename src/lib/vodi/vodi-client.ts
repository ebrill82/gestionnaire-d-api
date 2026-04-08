/**
 * Client Vodi — NVIDIA OpenAI GPT-OSS 120B
 * Agent conversationnel d'analyse d'APIs
 *
 * Utilise le format OpenAI-compatible avec support du reasoning (chain-of-thought).
 * Le modèle retourne `reasoning_content` dans le delta pour le raisonnement,
 * puis `content` pour la réponse finale.
 */

interface VodiMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface VodiStreamDelta {
  choices?: Array<{
    delta?: {
      content?: string | null;
      reasoning_content?: string | null;
      role?: string;
    };
    finish_reason?: string | null;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface VodiStreamCallbacks {
  onReasoning?: (text: string) => void;
  onContent: (text: string) => void;
  onDone: (fullResponse: { reasoning: string; content: string; usage?: { promptTokens: number; completionTokens: number; totalTokens: number } }) => void;
  onError: (error: string) => void;
}

function getEnvVar(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Variable d'environnement ${name} non définie`);
  }
  return value;
}

/** Vérifier que les variables Vodi sont configurées */
export function isVodiConfigured(): boolean {
  return !!(
    process.env.VODI_API_URL &&
    process.env.VODI_API_KEY &&
    process.env.VODI_MODEL
  );
}

/**
 * Stream une réponse Vodi (GPT-OSS 120B)
 *
 * Appelle l'API NVIDIA en mode streaming et dispatch les chunks via callbacks.
 * Le modèle peut retourner du reasoning_content AVANT le content final.
 */
export async function streamVodiChat(
  systemPrompt: string,
  messages: VodiMessage[],
  callbacks: VodiStreamCallbacks,
  options?: {
    temperature?: number;
    maxTokens?: number;
  }
): Promise<void> {
  const apiUrl = getEnvVar("VODI_API_URL");
  const apiKey = getEnvVar("VODI_API_KEY");
  const model = getEnvVar("VODI_MODEL");
  const defaultMaxTokens = parseInt(getEnvVar("VODI_MAX_TOKENS") || "4096", 10);

  const allMessages: VodiMessage[] = [
    { role: "system", content: systemPrompt },
    ...messages,
  ];

  const payload = {
    model,
    messages: allMessages,
    temperature: options?.temperature ?? 1,
    top_p: 1,
    max_tokens: options?.maxTokens ?? defaultMaxTokens,
    stream: true,
  };

  let response: Response;
  try {
    response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Accept": "text/event-stream",
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erreur de connexion";
    callbacks.onError(`Connexion échouée: ${msg}`);
    return;
  }

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "Inconnu");
    callbacks.onError(`API erreur ${response.status}: ${errorBody.slice(0, 300)}`);
    return;
  }

  const reader = response.body?.getReader();
  if (!reader) {
    callbacks.onError("Impossible de lire le stream");
    return;
  }

  const decoder = new TextDecoder();
  let fullReasoning = "";
  let fullContent = "";
  let usage: VodiStreamDelta["usage"];

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split("\n");

      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (!data || data === "[DONE]") continue;

        try {
          const parsed = JSON.parse(data) as VodiStreamDelta;
          const delta = parsed.choices?.[0]?.delta;

          if (!delta) {
            // Check for usage in the chunk
            if (parsed.usage) usage = parsed.usage;
            continue;
          }

          // Reasoning content (chain-of-thought)
          if (delta.reasoning_content) {
            fullReasoning += delta.reasoning_content;
            callbacks.onReasoning?.(fullReasoning);
          }

          // Final content
          if (delta.content) {
            fullContent += delta.content;
            callbacks.onContent(fullContent);
          }

          // Usage info
          if (parsed.usage) usage = parsed.usage;
        } catch {
          // Ignorer les chunks malformés
        }
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erreur de lecture";
    callbacks.onError(`Erreur de stream: ${msg}`);
  } finally {
    reader.releaseLock();
  }

  callbacks.onDone({
    reasoning: fullReasoning,
    content: fullContent,
    usage: usage
      ? {
          promptTokens: usage.prompt_tokens,
          completionTokens: usage.completion_tokens,
          totalTokens: usage.total_tokens,
        }
      : undefined,
  });
}
