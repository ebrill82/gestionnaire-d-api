import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { isVodiConfigured } from "@/lib/vodi/vodi-client";

const VODI_SYSTEM_PROMPT = `Tu es Vodi, un agent IA expert en analyse et classification d'APIs. Tu travailles pour API Vault, une plateforme propulsée par Luymas AI.

Ton rôle :
- Analyser les APIs que les utilisateurs te soumettent (URL, nom, description)
- Les classifier par catégorie (payment, ai, data, auth, communication, social, media, iot, analytics, storage, infrastructure, developer-tools, search)
- Évaluer leur qualité, performance et maturité sur 100
- Suggérer des alternatives gratuites si pertinent

Style de réponse :
- Professionnel mais chaleureux, concis et structuré
- EN FRANÇAIS
- Utilise des emojis avec modération
- Structure avec Markdown (##, **, listes)
- Quand tu analyses une API : Catégorie, Scores, Résumé, Forces, Faiblesses, Tags, Recommandation`;

interface ChatRequestBody {
  message: string;
  conversationId?: string;
  history?: Array<{ role: string; content: string }>;
}

export async function POST(request: NextRequest) {
  try {
    const body: ChatRequestBody = await request.json();
    const { message, conversationId, history = [] } = body;

    if (!message || typeof message !== "string" || message.trim().length === 0) {
      return new Response(JSON.stringify({ error: "Le message est requis" }), {
        status: 400, headers: { "Content-Type": "application/json" },
      });
    }

    // Create conversation + save user message BEFORE starting stream
    let convId = conversationId;
    if (!convId) {
      const conv = await db.conversation.create({
        data: { title: message.slice(0, 60), agent: "Vodi" },
      });
      convId = conv.id;
    }
    await db.message.create({
      data: { conversationId: convId, role: "user", content: message.trim() },
    });

    // Build chat history
    const chatHistory = history.slice(-10).map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

    // If Vodi not configured → return JSON mock
    if (!isVodiConfigured()) {
      const mock = generateFallbackResponse(message.trim());
      await db.message.create({ data: { conversationId: convId, role: "assistant", content: mock } });
      return new Response(
        JSON.stringify({ type: "full", conversationId: convId, content: mock, source: "mock" }),
        { headers: { "Content-Type": "application/json" } }
      );
    }

    // ─── SSE Stream — NVIDIA fetch happens INSIDE the stream ───
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        function send(event: object) {
          try { controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`)); }
          catch { /* controller closed */ }
        }

        send({ type: "meta", conversationId: convId });

        try {
          const apiUrl = process.env.VODI_API_URL!;
          const apiKey = process.env.VODI_API_KEY!;
          const model = process.env.VODI_MODEL!;
          const maxTokens = parseInt(process.env.VODI_MAX_TOKENS || "4096", 10);

          const nvidiaRes = await Promise.race([
            fetch(apiUrl, {
              method: "POST",
              headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json",
                "Accept": "text/event-stream",
              },
              body: JSON.stringify({
                model,
                messages: [
                  { role: "system", content: VODI_SYSTEM_PROMPT },
                  ...chatHistory,
                ],
                temperature: 1,
                top_p: 1,
                max_tokens: maxTokens,
                stream: true,
              }),
            }),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error("NVIDIA timeout (30s)")), 30000)
            ),
          ]);

          if (!nvidiaRes.ok) {
            const errBody = await nvidiaRes.text().catch(() => "?");
            console.error("[Vodi] NVIDIA error:", nvidiaRes.status, errBody.slice(0, 200));
            const fallback = generateFallbackResponse(message.trim());
            await db.message.create({ data: { conversationId: convId, role: "assistant", content: fallback } });
            send({ type: "done", content: fallback, source: "fallback" });
            controller.close();
            return;
          }

          const reader = nvidiaRes.body?.getReader();
          if (!reader) {
            send({ type: "done", content: "Stream indisponible", source: "error" });
            controller.close();
            return;
          }

          const decoder = new TextDecoder();
          let fullReasoning = "";
          let fullContent = "";

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            for (const line of chunk.split("\n")) {
              if (!line.startsWith("data:")) continue;
              const data = line.slice(5).trim();
              if (!data || data === "[DONE]") continue;

              try {
                const parsed = JSON.parse(data);
                const delta = parsed.choices?.[0]?.delta;
                if (delta?.reasoning_content) {
                  fullReasoning += delta.reasoning_content;
                  send({ type: "reasoning", text: fullReasoning });
                }
                if (delta?.content) {
                  fullContent += delta.content;
                  send({ type: "content", text: fullContent });
                }
              } catch { /* skip */ }
            }
          }

          reader.releaseLock();

          // Save to DB (fire and forget)
          const tokens = Math.ceil((message.length + fullContent.length) / 4);
          Promise.all([
            db.message.create({
              data: {
                conversationId: convId,
                role: "assistant",
                content: fullContent || "Pas de réponse générée.",
              },
            }),
            db.tokenUsage.create({ data: { tokens, action: "chat" } }),
          ]).catch(() => {});

          send({ type: "done", content: fullContent, tokensUsed: tokens });

        } catch (err) {
          console.error("[Vodi] Stream error:", err);
          const fallback = generateFallbackResponse(message.trim());
          await db.message.create({ data: { conversationId: convId, role: "assistant", content: fallback } }).catch(() => {});
          send({ type: "done", content: fallback, source: "fallback" });
        }

        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    console.error("[Chat API] Error:", error);
    return new Response(
      JSON.stringify({ error: "Erreur interne du serveur" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}

function generateFallbackResponse(message: string): string {
  const lower = message.toLowerCase();

  if (lower.includes("stripe") || lower.includes("paiement") || lower.includes("payment")) {
    return `## 🏦 Stripe API\n\n**Catégorie** : Paiement & Fintech\n\n### Scores\n- **Qualité** : 95/100\n- **Performance** : 92/100\n- **Maturité** : 98/100\n\n### Résumé\nStripe est l'une des APIs de paiement les plus matures du marché.\n\n### Forces\n- Documentation exhaustive\n- Webhooks fiables\n- 135+ devises\n- PCI DSS niveau 1\n\n### Faiblesses\n- Frais (2.9% + $0.30)\n\n### Tags\n\`fintech\` \`paiement\` \`subscriptions\`\n\n### ✅ Recommandation\nIdéal pour e-commerce et SaaS.`;
  }

  if (lower.includes("github") || lower.includes("git")) {
    return `## 🐙 GitHub API\n\n**Catégorie** : Outils Développeur\n\n### Scores\n- **Qualité** : 96/100\n- **Maturité** : 99/100\n\n### ✅ Recommandation\nIncontournable pour CI/CD.`;
  }

  if (lower.includes("ia") || lower.includes("ai") || lower.includes("gpt") || lower.includes("llm")) {
    return `## 🤖 APIs Intelligence Artificielle\n\n**Catégorie** : IA & Machine Learning\n\n| API | Score | Limite |\n|-----|-------|--------|\n| Google Gemini | 92 | 60 req/min |\n| HuggingFace | 88 | Illimité |\n| Groq | 85 | 30 req/min |\n\n### ✅ Recommandation\n**Google Gemini API** — meilleur rapport qualité/limite gratuite.`;
  }

  return `Bonjour ! 👋 Je suis **Vodi**, votre agent IA d'analyse d'APIs.\n\nJe peux :\n- 🔍 **Analyser** une API\n- 🏷️ **Classifier** par catégorie\n- 💰 **Trouver** des APIs gratuites\n\nEssayez : "Analyse l'API Stripe" 🚀`;
}

export async function GET() {
  try {
    const conversations = await db.conversation.findMany({
      where: { userId: null },
      orderBy: { updatedAt: "desc" },
      take: 20,
      include: {
        messages: { orderBy: { createdAt: "desc" }, take: 1 },
        _count: { select: { messages: true } },
      },
    });
    return new Response(
      JSON.stringify({
        success: true,
        conversations: conversations.map((c) => ({
          id: c.id, title: c.title,
          lastMessage: c.messages[0]?.content?.slice(0, 80) || "",
          timestamp: c.updatedAt, messageCount: c._count.messages,
        })),
      }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch {
    return new Response(JSON.stringify({ success: true, conversations: [] }), { headers: { "Content-Type": "application/json" } });
  }
}
