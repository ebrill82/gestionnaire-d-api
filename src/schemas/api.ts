import { z } from "zod";

export const submitApiSchema = z.object({
  name: z.string().min(1, "Le nom est requis").max(200, "Le nom est trop long"),
  description: z.string().max(2000, "La description est trop longue").optional(),
  sourceType: z.enum(["url", "openapi", "code"]),
  url: z.string().url("URL invalide").optional().or(z.literal("")),
  openApiSpec: z.string().max(100000, "Le fichier OpenAPI est trop volumineux").optional().or(z.literal("")),
  codeSnippet: z.string().max(50000, "Le code est trop volumineux").optional().or(z.literal("")),
  officialUrl: z.string().url("URL invalide").optional().or(z.literal("")),
  repoUrl: z.string().url("URL invalide").optional().or(z.literal("")),
}).refine(
  (data) => {
    if (data.sourceType === "url") return !!data.url && data.url.length > 0;
    if (data.sourceType === "openapi") return !!data.openApiSpec && data.openApiSpec.length > 0;
    if (data.sourceType === "code") return !!data.codeSnippet && data.codeSnippet.length > 0;
    return false;
  },
  { message: "Veuillez fournir le contenu selon le type de source sélectionné", path: ["sourceType"] }
);

export type SubmitApiFormData = z.infer<typeof submitApiSchema>;

export const apiEntryFilterSchema = z.object({
  search: z.string().optional(),
  categories: z.array(z.string()).optional(),
  status: z.array(z.string()).optional(),
  sortBy: z.enum(["recent", "name", "score", "endpoints"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
  minScore: z.number().min(0).max(100).optional(),
  page: z.number().min(1).optional(),
  limit: z.number().min(1).max(100).optional(),
});

export const analysisResponseSchema = z.object({
  category: z.string(),
  summary: z.string(),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  tags: z.array(z.string()),
  recommendations: z.string(),
  qualityScore: z.number().min(0).max(100),
  performanceScore: z.number().min(0).max(100),
  maturityScore: z.number().min(0).max(100),
  snippets: z.object({
    curl: z.string(),
    javascript: z.string(),
    python: z.string(),
  }),
});
