import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { analyzeApiWithLlm, parseOpenApiSpec } from "@/lib/analysis/analyzer";
import { submitApiSchema } from "@/schemas/api";
import type { LlmAnalysisResponse } from "@/types/api";

interface StaticAnalysisResult {
  endpointCount: number;
  hasAuth: boolean;
  authTypes: string[];
  hasPagination: boolean;
  hasRateLimit: boolean;
  hasWebhooks: boolean;
  methods: string[];
  paths: string[];
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = submitApiSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: "Données invalides", details: validated.error.flatten() },
        { status: 400 }
      );
    }

    const data = validated.data;

    // Créer l'entrée API en base (statut: analyzing)
    const apiEntry = await db.apiEntry.create({
      data: {
        name: data.name,
        description: data.description || null,
        baseUrl: data.url || null,
        sourceType: data.sourceType,
        openApiSpec: data.openApiSpec || null,
        codeSnippet: data.codeSnippet || null,
        officialUrl: data.officialUrl || null,
        repoUrl: data.repoUrl || null,
        status: "analyzing",
      },
    });

    // Analyse statique OpenAPI si disponible
    let staticAnalysis: StaticAnalysisResult | undefined;
    if (data.openApiSpec) {
      try {
        staticAnalysis = parseOpenApiSpec(data.openApiSpec);
      } catch {
        // L'analyse statique a échoué, on continue avec l'agent IA
      }
    }

    // Lancement de l'analyse via l'agent IA (NVIDIA Gemma 4 → fallback z-ai)
    // Timeout global de 180s (120s NVIDIA + 45s z-ai + marge)
    let llmResult: LlmAnalysisResponse | undefined;
    try {
      llmResult = await Promise.race<LlmAnalysisResponse>([
        analyzeApiWithLlm({
          name: data.name,
          openApiSpec: data.openApiSpec,
          codeSnippet: data.codeSnippet,
          url: data.url,
          description: data.description,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Analyse IA timeout global (180s)")), 180000)
        ),
      ]);
    } catch (error) {
      console.error("[API Analyze] Échec global de l'analyse:", error instanceof Error ? error.message : error);
    }

    // Mise à jour avec les résultats
    const updateData: Record<string, unknown> = {
      status: llmResult ? "completed" : "failed",
      lastAnalyzedAt: new Date(),
    };

    if (llmResult) {
      updateData.category = llmResult.category;
      updateData.maturityScore = llmResult.maturityScore;
      updateData.qualityScore = llmResult.qualityScore;
      updateData.performanceScore = llmResult.performanceScore;
    }

    if (staticAnalysis) {
      updateData.endpointCount = staticAnalysis.endpointCount;
      updateData.hasAuth = staticAnalysis.hasAuth;
      updateData.authTypes = staticAnalysis.authTypes.join(",");
      updateData.hasPagination = staticAnalysis.hasPagination;
      updateData.hasRateLimit = staticAnalysis.hasRateLimit;
      updateData.hasWebhooks = staticAnalysis.hasWebhooks;
      if (staticAnalysis.endpointCount > 0) {
        updateData.documentationScore = Math.min(
          100,
          staticAnalysis.endpointCount * 10 + (staticAnalysis.hasAuth ? 20 : 0)
        );
      }
    }

    await db.apiEntry.update({
      where: { id: apiEntry.id },
      data: updateData,
    });

    // Sauvegarder le résultat d'analyse
    if (llmResult) {
      await db.analysisResult.create({
        data: {
          apiEntryId: apiEntry.id,
          version: 1,
          category: llmResult.category,
          summary: llmResult.summary,
          strengths: JSON.stringify(llmResult.strengths),
          weaknesses: JSON.stringify(llmResult.weaknesses),
          tags: JSON.stringify(llmResult.tags),
          snippets: JSON.stringify(llmResult.snippets),
          recommendations: llmResult.recommendations,
        },
      });

      // Créer les tags à partir de l'analyse
      const tagColors = ["#10b981", "#3b82f6", "#8b5cf6", "#f59e0b", "#ec4899", "#06b6d4", "#f97316"];
      for (let i = 0; i < llmResult.tags.length; i++) {
        const tagName = llmResult.tags[i].toLowerCase().trim();
        if (tagName) {
          await db.tag.upsert({
            where: { id: `${tagName}-${apiEntry.id}` },
            create: {
              id: `${tagName}-${apiEntry.id}`,
              name: tagName,
              color: tagColors[i % tagColors.length],
              apiEntries: { connect: { id: apiEntry.id } },
            },
            update: {},
          });
        }
      }
    }

    // Récupérer l'entrée finale
    const final = await db.apiEntry.findUnique({
      where: { id: apiEntry.id },
      include: {
        analysisResults: true,
        tags: true,
        notes: true,
        favorites: { select: { id: true } },
      },
    });

    return NextResponse.json({
      success: true,
      data: final,
      agent: llmResult ? "nvidia-gemma-4" : "fallback",
    });
  } catch (error) {
    console.error("[API Analyze] Erreur serveur:", error);
    return NextResponse.json(
      { error: "Erreur interne du serveur lors de l'analyse" },
      { status: 500 }
    );
  }
}
