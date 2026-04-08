/**
 * API Discovery Engine — Agent intelligent de collecte automatique d'APIs
 *
 * Pipeline :
 * 1. Web Search → trouver des APIs pertinentes sur le web
 * 2. Page Reader → extraire les informations des pages trouvées
 * 3. NVIDIA Gemma 4 → analyser et classifier chaque API
 * 4. Base de données → stocker les résultats dans la bibliothèque
 */

import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";
import { analyzeApiWithLlm } from "@/lib/analysis/analyzer";
import type { LlmAnalysisResponse } from "@/types/api";

// ─── Types ───────────────────────────────────────────────────────────────────

export type DiscoveryStatus =
  | "idle"
  | "searching"
  | "reading"
  | "analyzing"
  | "storing"
  | "completed"
  | "error";

export interface DiscoveryProgress {
  status: DiscoveryStatus;
  step: string;
  current: number;
  total: number;
  message: string;
  discoveredApis: DiscoveredApi[];
  errors: string[];
}

export interface DiscoveredApi {
  name: string;
  description: string;
  url: string;
  sourceUrl: string;
  sourceSnippet?: string;
  analyzed: boolean;
  analysisResult?: LlmAnalysisResponse;
  stored: boolean;
  error?: string;
}

export interface DiscoveryConfig {
  topic: string;
  maxResults?: number; // default 15
  maxAnalyze?: number; // default 5
  categories?: string[];
}

// ─── Search Queries Generator ────────────────────────────────────────────────

function generateSearchQueries(topic: string): string[] {
  const queries = [
    `${topic} API documentation 2024 2025`,
    `${topic} REST API free open`,
    `best ${topic} API endpoints`,
  ];

  // Add category-specific queries
  const categoryQueries: Record<string, string[]> = {
    default: [`${topic} developer API reference`, `${topic} public API swagger`],
    ai: [`best AI ${topic} API models`, `${topic} machine learning API`],
    payment: [`${topic} payment gateway API`, `${topic} fintech API`],
    data: [`${topic} database API`, `${topic} data processing API`],
    media: [`${topic} media API streaming`, `${topic} image video API`],
    auth: [`${topic} authentication API`, `${topic} OAuth identity API`],
  };

  // Pick the most relevant set
  const lowerTopic = topic.toLowerCase();
  let matched = false;
  for (const [key, queries] of Object.entries(categoryQueries)) {
    if (key !== "default" && lowerTopic.includes(key)) {
      queries.push(...queries);
      matched = true;
      break;
    }
  }
  if (!matched) {
    queries.push(...categoryQueries.default);
  }

  return queries;
}

// ─── Page Content Processor ──────────────────────────────────────────────────

interface ExtractedApiInfo {
  name: string;
  description: string;
  url: string;
  baseUrl?: string;
  confidence: number; // 0-1
}

function extractApiInfoFromPage(
  pageContent: string,
  pageTitle: string,
  pageUrl: string
): ExtractedApiInfo | null {
  // Remove HTML tags for text processing
  const text = pageContent
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!text || text.length < 100) return null;

  // Heuristics to detect API documentation pages
  const apiIndicators = [
    "api key",
    "endpoint",
    "rest api",
    "graphql",
    "authentication",
    "authorization",
    "bearer token",
    "rate limit",
    "json response",
    "http request",
    "get /",
    "post /",
    "swagger",
    "openapi",
    "api reference",
    "developer portal",
  ];

  const lowerText = text.toLowerCase();
  const indicatorCount = apiIndicators.filter((indicator) =>
    lowerText.includes(indicator)
  ).length;

  // Need at least 3 indicators to consider this an API page
  if (indicatorCount < 3) return null;

  // Extract API name from title
  const title = pageTitle.replace(/\s*API\s*/i, " API ").trim();

  // Try to extract base URL
  const urlPatterns = [
    /https?:\/\/[a-zA-Z0-9][-a-zA-Z0-9]*\.[a-zA-Z]{2,}(\/api\/[^\s"'<]+)/,
    /https?:\/\/api\.[a-zA-Z0-9][-a-zA-Z0-9]*\.[a-zA-Z]{2,}[^\s"'<]*/,
    /https?:\/\/[a-zA-Z0-9][-a-zA-Z0-9]*\.api\.[a-zA-Z]{2,}[^\s"'<]*/,
  ];

  let baseUrl: string | undefined;
  for (const pattern of urlPatterns) {
    const match = text.match(pattern);
    if (match) {
      baseUrl = match[0].replace(/[.,;:!?)>\s]*$/, "");
      break;
    }
  }

  // Extract a description (first meaningful paragraph)
  const descMatch = text.match(
    /(?:is a|provides?|offers?|enables?)\s+([^.]{20,200})\./i
  );
  const description = descMatch
    ? descMatch[1].trim()
    : `${title} — API service discovered via web search.`;

  const confidence = Math.min(1, indicatorCount / 8);

  return {
    name: title,
    description,
    url: baseUrl || pageUrl,
    baseUrl,
    confidence,
  };
}

// ─── Deduplication ──────────────────────────────────────────────────────────

function deduplicateApis(apis: ExtractedApiInfo[]): ExtractedApiInfo[] {
  const seen = new Set<string>();
  const unique: ExtractedApiInfo[] = [];

  // Sort by confidence descending
  const sorted = [...apis].sort((a, b) => b.confidence - a.confidence);

  for (const api of sorted) {
    const key = api.name.toLowerCase().replace(/\s+/g, "");
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(api);
    }
  }

  return unique;
}

// ─── Main Discovery Pipeline ─────────────────────────────────────────────────

export async function runDiscoveryPipeline(
  config: DiscoveryConfig,
  onProgress?: (progress: DiscoveryProgress) => void
): Promise<DiscoveredApi[]> {
  const {
    topic,
    maxResults = 15,
    maxAnalyze = 5,
  } = config;

  const discoveredApis: DiscoveredApi[] = [];
  const errors: string[] = [];
  let zai: Awaited<ReturnType<typeof ZAI.create>> | null = null;

  function emit(status: DiscoveryStatus, step: string, current: number, total: number, message: string) {
    onProgress?.({
      status,
      step,
      current,
      total,
      message,
      discoveredApis: [...discoveredApis],
      errors: [...errors],
    });
  }

  try {
    // ── Step 1: Initialize SDK ──
    emit("searching", "init", 0, 1, "Initialisation du moteur de recherche...");
    zai = await ZAI.create();

    // ── Step 2: Web Search ──
    const queries = generateSearchQueries(topic);
    const allSearchResults: Array<{
      url: string;
      name: string;
      snippet: string;
      host_name: string;
    }> = [];

    emit("searching", "search", 0, queries.length, `Recherche web pour "${topic}"...`);

    for (let i = 0; i < queries.length; i++) {
      try {
        const results = await Promise.race([
          zai.functions.invoke("web_search", {
            query: queries[i],
            num: Math.ceil(maxResults / queries.length),
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error("Search timeout (30s)")), 30000)
          ),
        ]);

        if (Array.isArray(results)) {
          allSearchResults.push(...results);
        }
        emit(
          "searching",
          "search",
          i + 1,
          queries.length,
          `${allSearchResults.length} résultats trouvés...`
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(`Search error "${queries[i]}": ${msg}`);
      }
    }

    if (allSearchResults.length === 0) {
      emit("error", "search", 0, 0, "Aucun résultat trouvé. Essayez un autre sujet.");
      return discoveredApis;
    }

    // Deduplicate search results by URL
    const uniqueResults = Array.from(
      new Map(allSearchResults.map((r) => [r.url, r])).values()
    );

    // ── Step 3: Read pages and extract API info ──
    const topResults = uniqueResults.slice(0, maxResults);
    const extractedApis: ExtractedApiInfo[] = [];

    emit("reading", "pages", 0, topResults.length, `Lecture de ${topResults.length} pages...`);

    // Process in batches of 3 to avoid overwhelming the service
    const batchSize = 3;
    for (let batchStart = 0; batchStart < topResults.length; batchStart += batchSize) {
      const batch = topResults.slice(batchStart, batchStart + batchSize);

      const batchResults = await Promise.allSettled(
        batch.map(async (result) => {
          try {
            const pageResult = await Promise.race([
              zai.functions.invoke("page_reader", { url: result.url }),
              new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error("Page read timeout (20s)")), 20000)
              ),
            ]);

            const html = pageResult?.data?.html || "";
            const title = pageResult?.data?.title || result.name;

            const apiInfo = extractApiInfoFromPage(html, title, result.url);
            if (apiInfo && apiInfo.confidence >= 0.3) {
              return {
                ...apiInfo,
                sourceUrl: result.url,
                sourceSnippet: result.snippet,
              };
            }
            return null;
          } catch {
            return null;
          }
        })
      );

      for (const settled of batchResults) {
        if (settled.status === "fulfilled" && settled.value) {
          extractedApis.push(settled.value);
        }
      }

      const progress = Math.min(batchStart + batchSize, topResults.length);
      emit(
        "reading",
        "pages",
        progress,
        topResults.length,
        `${extractedApis.length} APIs identifiées sur ${progress} pages lues...`
      );
    }

    if (extractedApis.length === 0) {
      emit("error", "extract", 0, 0, "Aucune API détectée dans les pages lues. Essayez un sujet plus spécifique.");
      return discoveredApis;
    }

    // Deduplicate extracted APIs
    const uniqueApis = deduplicateApis(extractedApis);
    const apisToAnalyze = uniqueApis.slice(0, maxAnalyze);

    // Add non-analyzed APIs as "discovered but not analyzed"
    for (const api of apisToAnalyze) {
      discoveredApis.push({
        name: api.name,
        description: api.description,
        url: api.url,
        sourceUrl: api.sourceUrl,
        sourceSnippet: api.sourceSnippet,
        analyzed: false,
        stored: false,
      });
    }

    emit("analyzing", "llm", 0, apisToAnalyze.length, `Analyse IA de ${apisToAnalyze.length} APIs avec NVIDIA Gemma 4...`);

    // ── Step 4: Analyze with NVIDIA Gemma 4 ──
    for (let i = 0; i < apisToAnalyze.length; i++) {
      const api = apisToAnalyze[i];
      const idx = discoveredApis.findIndex((d) => d.url === api.url && d.name === api.name);
      if (idx === -1) continue;

      try {
        emit(
          "analyzing",
          "llm",
          i + 1,
          apisToAnalyze.length,
          `Analyse de "${api.name}" (${i + 1}/${apisToAnalyze.length})...`
        );

        const llmResult = await analyzeApiWithLlm({
          name: api.name,
          description: api.description,
          url: api.url,
        });

        discoveredApis[idx] = {
          ...discoveredApis[idx],
          analyzed: true,
          analysisResult: llmResult,
        };

        emit(
          "storing",
          "db",
          i + 1,
          apisToAnalyze.length,
          `Analyse de "${api.name}" terminée — stockage...`
        );

        // ── Step 5: Store in database ──
        const apiEntry = await db.apiEntry.create({
          data: {
            name: api.name,
            description: llmResult.summary || api.description,
            baseUrl: api.url,
            sourceType: "url",
            status: "completed",
            category: llmResult.category,
            qualityScore: llmResult.qualityScore,
            performanceScore: llmResult.performanceScore,
            maturityScore: llmResult.maturityScore,
            lastAnalyzedAt: new Date(),
          },
        });

        // Store analysis result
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

        // Create tags
        const tagColors = [
          "#10b981", "#3b82f6", "#8b5cf6", "#f59e0b",
          "#ec4899", "#06b6d4", "#f97316",
        ];
        for (let t = 0; t < llmResult.tags.length; t++) {
          const tagName = llmResult.tags[t].toLowerCase().trim();
          if (tagName) {
            await db.tag.upsert({
              where: { id: `${tagName}-${apiEntry.id}` },
              create: {
                id: `${tagName}-${apiEntry.id}`,
                name: tagName,
                color: tagColors[t % tagColors.length],
                apiEntries: { connect: { id: apiEntry.id } },
              },
              update: {},
            });
          }
        }

        discoveredApis[idx].stored = true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(`Analysis error "${api.name}": ${msg}`);
        discoveredApis[idx].error = msg;
      }
    }

    const stored = discoveredApis.filter((a) => a.stored).length;
    emit(
      "completed",
      "done",
      discoveredApis.length,
      discoveredApis.length,
      `Découverte terminée ! ${stored} API(s) ajoutée(s) à la bibliothèque.`
    );

    return discoveredApis;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    errors.push(`Pipeline error: ${msg}`);
    emit("error", "fatal", 0, 0, `Erreur fatale: ${msg}`);
    return discoveredApis;
  }
}
