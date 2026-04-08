import { NextRequest } from "next/server";
import { runDiscoveryPipeline, type DiscoveryConfig, type DiscoveryProgress } from "@/lib/discovery/discovery-engine";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { topic, maxResults = 15, maxAnalyze = 5 } = body;

    if (!topic || typeof topic !== "string" || topic.trim().length < 2) {
      return new Response(
        JSON.stringify({ error: "Le sujet est requis (minimum 2 caractères)" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    if (maxResults > 30) {
      return new Response(
        JSON.stringify({ error: "maxResults ne peut pas dépasser 30" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    if (maxAnalyze > 10) {
      return new Response(
        JSON.stringify({ error: "maxAnalyze ne peut pas dépasser 10" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // SSE (Server-Sent Events) streaming response
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        function sendEvent(data: DiscoveryProgress) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(data)}\n\n`)
          );
        }

        const config: DiscoveryConfig = {
          topic: topic.trim(),
          maxResults,
          maxAnalyze,
        };

        try {
          const results = await runDiscoveryPipeline(config, sendEvent);
          // Final event with complete results
          sendEvent({
            status: "completed",
            step: "done",
            current: results.length,
            total: results.length,
            message: `Découverte terminée ! ${results.filter((r) => r.stored).length} API(s) ajoutée(s).`,
            discoveredApis: results,
            errors: [],
          });
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          sendEvent({
            status: "error",
            step: "fatal",
            current: 0,
            total: 0,
            message: `Erreur: ${msg}`,
            discoveredApis: [],
            errors: [msg],
          });
        } finally {
          controller.close();
        }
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
    return new Response(
      JSON.stringify({ error: "Erreur serveur" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
