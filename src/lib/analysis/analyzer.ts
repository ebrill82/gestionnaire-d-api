/**
 * Pipeline d'analyse d'API — NVIDIA Gemma 4 31B (primary) + z-ai-web-dev-sdk (fallback)
 *
 * L'agent NVIDIA utilise le mode "thinking" (chain-of-thought) pour des analyses
 * plus profondes et structurées des APIs.
 */

import { nvidiaChat, isNvidiaConfigured } from "./nvidia-client";
import type { LlmAnalysisResponse, ApiCategory } from "@/types/api";
import { analysisResponseSchema } from "@/schemas/api";

const ANALYSIS_SYSTEM_PROMPT = `Tu es un expert senior en architecture API et en évaluation de services web. Tu analyses des spécifications d'API (OpenAPI/Swagger, code source, URL) pour les classifier et évaluer leur qualité avec précision.

Tu DOIS répondre UNIQUEMENT en JSON valide avec la structure exacte suivante :
{
  "category": "une des catégories: auth|data|ai|payment|media|iot|communication|social|search|analytics|storage|infrastructure|developer-tools|uncategorized",
  "summary": "description concise (1-2 phrases) expliquant la fonctionnalité principale de l'API",
  "strengths": ["force 1 détaillée", "force 2 détaillée", "force 3 détaillée"],
  "weaknesses": ["faiblesse 1 détaillée", "faiblesse 2 détaillée"],
  "tags": ["tag1", "tag2", "tag3"],
  "recommendations": "recommandations d'amélioration concrètes en 2-3 phrases",
  "qualityScore": 0-100,
  "performanceScore": 0-100,
  "maturityScore": 0-100,
  "snippets": {
    "curl": "exemple cURL fonctionnel avec l'URL de l'API",
    "javascript": "exemple JavaScript avec fetch ou axios",
    "python": "exemple Python avec requests"
  }
}

Critères d'évaluation précis :
- qualityScore : qualité du code, sécurité (auth, validation, sanitization), documentation, versioning, gestion d'erreurs
- performanceScore : pagination, rate limiting, webhooks, cache, endpoints optimisés, streaming support
- maturityScore : stade de développement, communauté, stabilité, tests, compliance (RFC, standards)

Règles :
- Les scores doivent être réalistes et justifiés par l'analyse
- Les tags doivent être pertinents et en minuscules
- Les snippets doivent être fonctionnels et utiliser l'URL de l'API si disponible
- Le thinking est activé : utilise-le pour approfondir ton analyse avant de répondre
- Réponds UNIQUEMENT avec le JSON final, pas de texte additionnel après`;

function buildUserMessage(input: {
  name: string;
  openApiSpec?: string;
  codeSnippet?: string;
  url?: string;
  description?: string;
}): string {
  const sections: string[] = [];

  sections.push(`## API à analyser`);
  sections.push(`**Nom** : ${input.name}`);
  sections.push(`**Description** : ${input.description || "Non fournie"}`);
  if (input.url) sections.push(`**URL de base** : ${input.url}`);

  if (input.openApiSpec) {
    sections.push(`\n## Spécification OpenAPI/Swagger\n\`\`\`json\n${input.openApiSpec.slice(0, 12000)}\n\`\`\``);
  }

  if (input.codeSnippet) {
    sections.push(`\n## Code source\n\`\`\`\n${input.codeSnippet.slice(0, 10000)}\n\`\`\``);
  }

  sections.push(`\nAnalyse cette API en détail. Identifie sa catégorie, évalue sa qualité, performance et maturité. Génère des snippets d'utilisation concrets. Fournis le résultat en JSON.`);

  return sections.join("\n");
}

/** Analyse avec NVIDIA Gemma 4 (agent principal) */
async function analyzeWithNvidia(
  input: { name: string; openApiSpec?: string; codeSnippet?: string; url?: string; description?: string }
): Promise<LlmAnalysisResponse> {
  const userMessage = buildUserMessage(input);

  const result = await nvidiaChat(ANALYSIS_SYSTEM_PROMPT, userMessage, {
    temperature: 0.7,
    enableThinking: true,
    maxTokens: 16384,
  });

  // Logging du thinking pour debug
  if (result.thinking) {
    console.log(`[NVIDIA Thinking] ${result.thinking.slice(0, 300)}...`);
  }
  if (result.usage) {
    console.log(`[NVIDIA Usage] prompt=${result.usage.promptTokens}, completion=${result.usage.completionTokens}, total=${result.usage.totalTokens}`);
  }

  // Parser le JSON de la réponse
  let parsed: unknown;
  try {
    parsed = JSON.parse(result.content);
  } catch {
    // Essayer d'extraire un objet JSON de la réponse brute
    const match = result.raw.match(/\{[\s\S]*"category"[\s\S]*\}/);
    if (match) {
      parsed = JSON.parse(match[0]);
    } else {
      throw new Error(`Impossible de parser la réponse JSON: ${result.content.slice(0, 200)}`);
    }
  }

  const validated = analysisResponseSchema.parse(parsed);
  return validated as LlmAnalysisResponse;
}

/** Analyse avec z-ai-web-dev-sdk (fallback) */
async function analyzeWithZai(
  input: { name: string; openApiSpec?: string; codeSnippet?: string; url?: string; description?: string }
): Promise<LlmAnalysisResponse> {
  const ZAI = await import("z-ai-web-dev-sdk");
  const zai = await ZAI.default.create();
  const userMessage = buildUserMessage(input);

  const completion = await zai.chat.completions.create({
    messages: [
      { role: "assistant", content: ANALYSIS_SYSTEM_PROMPT },
      { role: "user", content: userMessage },
    ],
    thinking: { type: "disabled" },
  });

  const raw = completion.choices[0]?.message?.content;
  if (!raw) throw new Error("Réponse vide du LLM (z-ai)");

  const jsonMatch = raw.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, raw];
  const jsonStr = jsonMatch[1]?.trim() || raw.trim();

  const parsed = JSON.parse(jsonStr);
  const validated = analysisResponseSchema.parse(parsed);
  return validated as LlmAnalysisResponse;
}

/** Pipeline d'analyse principal : NVIDIA → fallback z-ai → fallback statique */
export async function analyzeApiWithLlm(
  input: { name: string; openApiSpec?: string; codeSnippet?: string; url?: string; description?: string }
): Promise<LlmAnalysisResponse> {
  // 1. Essayer NVIDIA Gemma 4 (agent principal avec thinking)
  if (isNvidiaConfigured()) {
    try {
      console.log("[Analyse] Tentative avec NVIDIA Gemma 4 (thinking mode)...");
      const result = await Promise.race<LlmAnalysisResponse>([
        analyzeWithNvidia(input),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Timeout NVIDIA API (120s)")), 120000)
        ),
      ]);
      console.log(`[Analyse] NVIDIA Gemma 4 ✓ — catégorie: ${result.category}, maturité: ${result.maturityScore}`);
      return result;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.warn(`[Analyse] NVIDIA Gemma 4 ✗ — ${msg}. Basculement vers z-ai...`);
    }
  }

  // 2. Fallback z-ai-web-dev-sdk
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      console.log(`[Analyse] Tentative z-ai-web-dev-sdk (tentative ${attempt}/2)...`);
      const result = await Promise.race<LlmAnalysisResponse>([
        analyzeWithZai(input),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Timeout z-ai (45s)")), 45000)
        ),
      ]);
      console.log(`[Analyse] z-ai ✓ — catégorie: ${result.category}, maturité: ${result.maturityScore}`);
      return result;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.warn(`[Analyse] z-ai ✗ — ${msg}`);
      if (attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }
  }

  // 3. Fallback statique minimal
  console.warn(`[Analyse] Tous les agents ont échoué — fallback statique pour "${input.name}"`);
  return {
    category: "uncategorized" as ApiCategory,
    summary: `Analyse automatique de ${input.name}. L'analyse IA n'a pas pu aboutir — veuillez réessayer.`,
    strengths: ["API détectée", "Source fournie"],
    weaknesses: ["Analyse IA indisponible — vérifiez la configuration des agents"],
    tags: ["auto-analysé", "fallback"],
    recommendations: "Réessayez plus tard ou vérifiez que les clés API sont configurées correctement.",
    qualityScore: 25,
    performanceScore: 20,
    maturityScore: 15,
    snippets: {
      curl: `# Exemple cURL\n# curl -X GET "${input.url || "https://api.example.com"}" \\\n#   -H "Authorization: Bearer YOUR_TOKEN"`,
      javascript: `// Exemple JavaScript\n// const response = await fetch("${input.url || "https://api.example.com"}", {\n//   headers: { "Authorization": "Bearer YOUR_TOKEN" }\n// });`,
      python: `# Exemple Python\n# import requests\n# response = requests.get("${input.url || "https://api.example.com"}",\n#   headers={"Authorization": "Bearer YOUR_TOKEN"})`,
    },
  };
}

/** Analyse statique basique d'une spec OpenAPI */
export function parseOpenApiSpec(spec: string): {
  endpointCount: number;
  hasAuth: boolean;
  authTypes: string[];
  hasPagination: boolean;
  hasRateLimit: boolean;
  hasWebhooks: boolean;
  methods: string[];
  paths: string[];
} {
  try {
    const doc = JSON.parse(spec);
    const paths = doc.paths || {};
    const endpointCount = Object.keys(paths).length;
    const methods: string[] = [];
    const pathList: string[] = [];

    for (const [path, methodsObj] of Object.entries(paths)) {
      pathList.push(path);
      const m = methodsObj as Record<string, unknown>;
      for (const method of ["get", "post", "put", "patch", "delete", "options", "head"]) {
        if (m[method]) methods.push(method.toUpperCase());
      }
    }

    // Détection d'authentification
    const securitySchemes = doc.components?.securitySchemes || doc.securityDefinitions || {};
    const authTypes: string[] = [];
    if (securitySchemes.bearerAuth || securitySchemes.BearerAuth || securitySchemes.bearer) authTypes.push("bearer");
    if (securitySchemes.apiKey || securitySchemes.ApiKey) authTypes.push("apikey");
    if (securitySchemes.oauth2 || securitySchemes.OAuth2) authTypes.push("oauth2");
    if (securitySchemes.basicAuth || securitySchemes.BasicAuth || securitySchemes.basic) authTypes.push("basic");

    // Détection de rate limit
    let hasRateLimit = false;
    const specStr = JSON.stringify(doc).toLowerCase();
    if (specStr.includes("ratelimit") || specStr.includes("rate-limit") || specStr.includes("x-ratelimit")) {
      hasRateLimit = true;
    }

    // Détection de pagination
    let hasPagination = false;
    if (specStr.includes("page") && (specStr.includes("per_page") || specStr.includes("pagesize") || specStr.includes("limit"))) {
      hasPagination = true;
    }

    // Détection de webhooks
    const hasWebhooks = !!(doc.webhooks && Object.keys(doc.webhooks).length > 0);

    return {
      endpointCount,
      hasAuth: authTypes.length > 0 || !!doc.security,
      authTypes,
      hasPagination,
      hasRateLimit,
      hasWebhooks,
      methods,
      paths: pathList,
    };
  } catch {
    return {
      endpointCount: 0,
      hasAuth: false,
      authTypes: [],
      hasPagination: false,
      hasRateLimit: false,
      hasWebhooks: false,
      methods: [],
      paths: [],
    };
  }
}
