export type ApiCategory =
  | "auth"
  | "data"
  | "ai"
  | "payment"
  | "media"
  | "iot"
  | "communication"
  | "social"
  | "search"
  | "analytics"
  | "storage"
  | "infrastructure"
  | "developer-tools"
  | "uncategorized";

export type SourceType = "url" | "openapi" | "code";

export type AnalysisStatus = "pending" | "analyzing" | "completed" | "failed";

export interface ApiEntryWithAnalysis {
  id: string;
  name: string;
  description: string | null;
  baseUrl: string | null;
  sourceType: SourceType;
  category: ApiCategory;
  language: string | null;
  status: AnalysisStatus;
  version: string | null;
  officialUrl: string | null;
  repoUrl: string | null;
  maturityScore: number;
  qualityScore: number;
  performanceScore: number;
  endpointCount: number;
  hasRateLimit: boolean;
  hasPagination: boolean;
  hasWebhooks: boolean;
  hasAuth: boolean;
  authTypes: string | null;
  documentationScore: number;
  lastAnalyzedAt: string | null;
  createdAt: string;
  updatedAt: string;
  tags: { id: string; name: string; color: string }[];
  analysisResults: AnalysisResultData[];
  notes: { id: string; content: string; createdAt: string }[];
  codeSnippet: string | null;
  openApiSpec: string | null;
  isFree: boolean;
  _count?: { favorites: number };
  isFavorite?: boolean;
}

export interface AnalysisResultData {
  id: string;
  apiEntryId: string;
  version: number;
  category: string | null;
  summary: string | null;
  strengths: string | null;
  weaknesses: string | null;
  tags: string | null;
  snippets: string | null;
  recommendations: string | null;
  createdAt: string;
}

export interface DashboardStats {
  totalApis: number;
  completedAnalyses: number;
  pendingAnalyses: number;
  failedAnalyses: number;
  averageMaturity: number;
  categoryDistribution: { category: string; count: number }[];
  recentApis: ApiEntryWithAnalysis[];
  topApis: ApiEntryWithAnalysis[];
}

export interface SubmitApiPayload {
  name: string;
  description?: string;
  sourceType: SourceType;
  url?: string;
  openApiSpec?: string;
  codeSnippet?: string;
  officialUrl?: string;
  repoUrl?: string;
}

export interface FilterState {
  search: string;
  categories: ApiCategory[];
  status: AnalysisStatus[];
  sortBy: "recent" | "name" | "score" | "endpoints";
  sortOrder: "asc" | "desc";
  minScore: number;
  viewMode: "grid" | "list";
}

export interface LlmAnalysisResponse {
  category: ApiCategory;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  tags: string[];
  recommendations: string;
  qualityScore: number;
  performanceScore: number;
  maturityScore: number;
  snippets: {
    curl: string;
    javascript: string;
    python: string;
  };
}

export const CATEGORY_LABELS: Record<ApiCategory, string> = {
  auth: "Authentification",
  data: "Données",
  ai: "Intelligence Artificielle",
  payment: "Paiement",
  media: "Média",
  iot: "IoT",
  communication: "Communication",
  social: "Social",
  search: "Recherche",
  analytics: "Analytique",
  storage: "Stockage",
  infrastructure: "Infrastructure",
  "developer-tools": "Outils Dev",
  uncategorized: "Non classé",
};

export const CATEGORY_COLORS: Record<ApiCategory, string> = {
  auth: "#10b981",
  data: "#3b82f6",
  ai: "#8b5cf6",
  payment: "#f59e0b",
  media: "#ec4899",
  iot: "#06b6d4",
  communication: "#14b8a6",
  social: "#f97316",
  search: "#6366f1",
  analytics: "#84cc16",
  storage: "#78716c",
  infrastructure: "#64748b",
  "developer-tools": "#a855f7",
  uncategorized: "#9ca3af",
};

export const ALL_CATEGORIES: ApiCategory[] = [
  "auth", "data", "ai", "payment", "media", "iot",
  "communication", "social", "search", "analytics",
  "storage", "infrastructure", "developer-tools", "uncategorized",
];
