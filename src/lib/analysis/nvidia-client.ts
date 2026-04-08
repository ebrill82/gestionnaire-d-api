/**
 * Client NVIDIA API — Google Gemma 4 31B IT
 * Agent d'analyse IA pour API Vault
 *
 * Supporte le mode "thinking" (chain-of-thought) pour des analyses plus profondes.
 */

interface NvidiaMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface NvidiaPayload {
  model: string;
  messages: NvidiaMessage[];
  max_tokens: number;
  temperature: number;
  top_p: number;
  stream: boolean;
  chat_template_kwargs?: {
    enable_thinking: boolean;
  };
}

interface NvidiaChoice {
  index: number;
  message: {
    role: string;
    content: string;
  };
  finish_reason: string;
}

interface NvidiaResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: NvidiaChoice[];
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

interface NvidiaStreamDelta {
  choices?: Array<{
    delta?: {
      content?: string;
    };
    finish_reason?: string;
  }>;
}

export interface AnalysisResultWithThinking {
  thinking: string;
  content: string;
  raw: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

function getEnvVar(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Variable d'environnement ${name} non définie`);
  }
  return value;
}

/** Extraire le contenu JSON d'une réponse qui peut contenir du thinking */
function extractJsonFromResponse(raw: string): { thinking: string; jsonContent: string } {
  let thinking = "";
  let content = raw;

  // Le mode thinking de Gemma utilise des blocs <think...</think
  const thinkingMatch = raw.match(/<think(?:\s[^>]*)?>([\s\S]*?)<\/think>/i);
  if (thinkingMatch) {
    thinking = thinkingMatch[1].trim();
    // Retirer le bloc thinking du contenu
    content = raw.replace(/<think(?:\s[^>]*)?>[\s\S]*?<\/think>/gi, "").trim();
  }

  // Tenter d'extraire le JSON (avec ou sans blocs code markdown)
  const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, content];
  const jsonStr = (jsonMatch[1]?.trim() || content).trim();

  return { thinking, jsonContent: jsonStr };
}

/** Appel non-streaming à l'API NVIDIA */
export async function nvidiaChat(
  systemPrompt: string,
  userMessage: string,
  options?: {
    temperature?: number;
    maxTokens?: number;
    enableThinking?: boolean;
  }
): Promise<AnalysisResultWithThinking> {
  const apiUrl = getEnvVar("NVIDIA_API_URL");
  const apiKey = getEnvVar("NVIDIA_API_KEY");
  const model = getEnvVar("NVIDIA_MODEL");
  const defaultMaxTokens = parseInt(getEnvVar("NVIDIA_MAX_TOKENS") || "8192", 10);

  const messages: NvidiaMessage[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userMessage },
  ];

  const payload: NvidiaPayload = {
    model,
    messages,
    max_tokens: options?.maxTokens ?? defaultMaxTokens,
    temperature: options?.temperature ?? 0.7,
    top_p: 0.95,
    stream: false,
    chat_template_kwargs: {
      enable_thinking: options?.enableThinking ?? true,
    },
  };

  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    console.error(`[NVIDIA API] Erreur ${response.status}:`, errorBody);
    throw new Error(`NVIDIA API erreur ${response.status}: ${errorBody.slice(0, 500)}`);
  }

  const data = await response.json() as NvidiaResponse;
  const rawContent = data.choices?.[0]?.message?.content;

  if (!rawContent) {
    throw new Error("Réponse vide de l'API NVIDIA");
  }

  const { thinking, jsonContent } = extractJsonFromResponse(rawContent);

  return {
    thinking,
    content: jsonContent,
    raw: rawContent,
    usage: data.usage
      ? {
          promptTokens: data.usage.prompt_tokens,
          completionTokens: data.usage.completion_tokens,
          totalTokens: data.usage.total_tokens,
        }
      : undefined,
  };
}

/** Appel streaming à l'API NVIDIA */
export async function nvidiaChatStream(
  systemPrompt: string,
  userMessage: string,
  onChunk: (text: string) => void,
  onThinking?: (text: string) => void,
  options?: {
    temperature?: number;
    maxTokens?: number;
    enableThinking?: boolean;
  }
): Promise<string> {
  const apiUrl = getEnvVar("NVIDIA_API_URL");
  const apiKey = getEnvVar("NVIDIA_API_KEY");
  const model = getEnvVar("NVIDIA_MODEL");
  const defaultMaxTokens = parseInt(getEnvVar("NVIDIA_MAX_TOKENS") || "8192", 10);

  const messages: NvidiaMessage[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userMessage },
  ];

  const payload: NvidiaPayload = {
    model,
    messages,
    max_tokens: options?.maxTokens ?? defaultMaxTokens,
    temperature: options?.temperature ?? 0.7,
    top_p: 0.95,
    stream: true,
    chat_template_kwargs: {
      enable_thinking: options?.enableThinking ?? true,
    },
  };

  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Accept": "text/event-stream",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`NVIDIA API stream erreur ${response.status}: ${errorBody.slice(0, 500)}`);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error("Impossible de lire le stream");

  const decoder = new TextDecoder();
  let fullContent = "";
  let inThinking = false;
  let thinkingContent = "";
  let contentBuffer = "";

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
          const parsed = JSON.parse(data) as NvidiaStreamDelta;
          const delta = parsed.choices?.[0]?.delta?.content;
          if (!delta) continue;

          fullContent += delta;

          // Détecter les blocs thinking
          if (delta.includes("<think") || delta.includes("</think")) {
            inThinking = true;
            thinkingContent += delta;
            onThinking?.(thinkingContent);

            if (delta.includes("</think")) {
              inThinking = false;
            }
          } else if (inThinking) {
            thinkingContent += delta;
            onThinking?.(thinkingContent);
          } else {
            contentBuffer += delta;
            onChunk(contentBuffer);
          }
        } catch {
          // Ignorer les chunks malformés
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  const { jsonContent } = extractJsonFromResponse(fullContent);
  return jsonContent;
}

/** Vérifier que les variables d'environnement NVIDIA sont configurées */
export function isNvidiaConfigured(): boolean {
  return !!(
    process.env.NVIDIA_API_URL &&
    process.env.NVIDIA_API_KEY &&
    process.env.NVIDIA_MODEL
  );
}
