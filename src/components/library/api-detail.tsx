"use client";

import React, { useState, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { atomDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import {
  ArrowLeft,
  Globe,
  Github,
  ExternalLink,
  Shield,
  Clock,
  Zap,
  ChevronDown,
  ChevronUp,
  FileJson,
  Code,
  Star,
  Heart,
  Trash2,
  RefreshCw,
  Copy,
  Check,
  Tag,
  Layers,
  GitBranch,
  AlertTriangle,
  CheckCircle2,
  FileCode2,
  Pencil,
  Save,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

import { useUiStore } from "@/stores/index";
import type { ApiEntryWithAnalysis, ApiCategory } from "@/types/api";
import { CATEGORY_LABELS, CATEGORY_COLORS } from "@/types/api";

/* ------------------------------------------------------------------ */
/*  Props                                                              */
/* ------------------------------------------------------------------ */

interface ApiDetailProps {
  apiId: string;
  onBack: () => void;
}

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  pending: {
    label: "En attente",
    className:
      "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-950 dark:text-yellow-300 dark:border-yellow-800",
  },
  analyzing: {
    label: "Analyse en cours",
    className:
      "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800",
  },
  completed: {
    label: "Terminé",
    className:
      "bg-green-100 text-green-800 border-green-200 dark:bg-green-950 dark:text-green-300 dark:border-green-800",
  },
  failed: {
    label: "Échoué",
    className:
      "bg-red-100 text-red-800 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800",
  },
};

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function getScoreColor(score: number): string {
  if (score <= 25) return "text-red-500";
  if (score <= 50) return "text-orange-500";
  if (score <= 75) return "text-yellow-500";
  return "text-emerald-500";
}

function getScoreRingColor(score: number): string {
  if (score <= 25) return "#ef4444";
  if (score <= 50) return "#f97316";
  if (score <= 75) return "#eab308";
  return "#10b981";
}

function getScoreProgressClass(score: number): string {
  if (score <= 25) return "[&>div]:bg-red-500";
  if (score <= 50) return "[&>div]:bg-orange-500";
  if (score <= 75) return "[&>div]:bg-yellow-500";
  return "[&>div]:bg-emerald-500";
}

function getScoreLabel(score: number): string {
  if (score <= 25) return "Faible";
  if (score <= 50) return "Moyen";
  if (score <= 75) return "Bon";
  return "Excellent";
}

function safeParseJson<T>(str: string | null, fallback: T): T {
  if (!str) return fallback;
  try {
    return JSON.parse(str) as T;
  } catch {
    return fallback;
  }
}

/* ------------------------------------------------------------------ */
/*  Animation Variants                                                 */
/* ------------------------------------------------------------------ */

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: "easeOut" as const },
  },
};

/* ------------------------------------------------------------------ */
/*  Sub-Components                                                     */
/* ------------------------------------------------------------------ */

/* ---- Score Ring ---- */
function ScoreRing({ score, size = 120, strokeWidth = 8 }: { score: number; size?: number; strokeWidth?: number }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = getScoreRingColor(score);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted/30"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.2, ease: "easeOut" as const, delay: 0.3 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-3xl font-bold ${getScoreColor(score)}`}>
          {score}
        </span>
        <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
          {getScoreLabel(score)}
        </span>
      </div>
    </div>
  );
}

/* ---- Metric Card ---- */
function MetricCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number | boolean;
  color?: string;
}) {
  const displayValue = typeof value === "boolean"
    ? (value ? "Oui" : "Non")
    : value;

  return (
    <motion.div variants={itemVariants}>
      <Card className="relative overflow-hidden backdrop-blur-sm bg-card/80 border-border/50 hover:shadow-md transition-shadow duration-300">
        <CardContent className="flex flex-col items-center gap-2 p-4 text-center">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{ backgroundColor: `${color || "#6366f1"}15` }}
          >
            <Icon
              className="h-5 w-5"
              style={{ color: color || "#6366f1" }}
            />
          </div>
          <span className="text-lg font-semibold leading-none">{displayValue}</span>
          <span className="text-xs text-muted-foreground">{label}</span>
        </CardContent>
      </Card>
    </motion.div>
  );
}

/* ---- Code Block ---- */
function CodeBlock({
  language,
  code,
  label,
}: {
  language: string;
  code: string;
  label: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success("Copié dans le presse-papier");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Impossible de copier");
    }
  }, [code]);

  return (
    <motion.div variants={itemVariants}>
      <Card className="overflow-hidden bg-card/80 backdrop-blur-sm border-border/50">
        <CardHeader className="flex flex-row items-center justify-between pb-3 pt-4 px-4 space-y-0">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs font-mono px-2 py-0.5">
              {language}
            </Badge>
            <CardDescription className="text-sm font-medium text-foreground">
              {label}
            </CardDescription>
          </div>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={handleCopy}
                >
                  <AnimatePresence mode="wait">
                    {copied ? (
                      <motion.div
                        key="check"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                        transition={{ duration: 0.15 }}
                      >
                        <Check className="h-4 w-4 text-emerald-500" />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="copy"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                        transition={{ duration: 0.15 }}
                      >
                        <Copy className="h-4 w-4 text-muted-foreground" />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {copied ? "Copié !" : "Copier le code"}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </CardHeader>
        <CardContent className="p-0">
          <div className="rounded-b-lg overflow-hidden">
            <SyntaxHighlighter
              language={language === "javascript" ? "javascript" : language === "python" ? "python" : "bash"}
              style={atomDark as Record<string, React.CSSProperties>}
              customStyle={{
                margin: 0,
                borderRadius: "0 0 0.5rem 0.5rem",
                padding: "1rem",
                fontSize: "0.8rem",
                lineHeight: "1.6",
                background: "#1e1e2e",
              }}
              showLineNumbers
              lineNumberStyle={{ color: "#6c7086", minWidth: "2.5em" }}
            >
              {code}
            </SyntaxHighlighter>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

/* ---- Loading Skeleton ---- */
function DetailSkeleton() {
  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header skeleton */}
      <div className="flex items-center gap-3">
        <Skeleton className="h-9 w-9 rounded-lg" />
        <Skeleton className="h-8 w-48" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Skeleton className="h-6 w-24 rounded-full" />
        <Skeleton className="h-6 w-28 rounded-full" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-6">
        <div className="space-y-4">
          <Skeleton className="h-40 w-full rounded-xl" />
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
        </div>
        <div className="flex justify-center">
          <Skeleton className="h-[120px] w-[120px] rounded-full" />
        </div>
      </div>
      <Skeleton className="h-10 w-full rounded-xl" />
      <Skeleton className="h-96 w-full rounded-xl" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Component                                                     */
/* ------------------------------------------------------------------ */

export default function ApiDetail({ apiId, onBack }: ApiDetailProps) {
  const queryClient = useQueryClient();
  const { isAnalyzing, setIsAnalyzing } = useUiStore();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [expandedRecommendations, setExpandedRecommendations] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [isEditingCode, setIsEditingCode] = useState(false);
  const [editCodeText, setEditCodeText] = useState("");
  const [isSavingCode, setIsSavingCode] = useState(false);

  /* ---- Fetch ---- */
  const {
    data: response,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<{
    success: boolean;
    data: ApiEntryWithAnalysis;
  }>({
    queryKey: ["api-detail", apiId],
    queryFn: async () => {
      const res = await fetch(`/api/api-entries/${apiId}`);
      if (!res.ok) throw new Error("API non trouvée");
      const json = await res.json();
      if (!json.success) throw new Error(json.error || "Erreur inconnue");
      return json;
    },
    enabled: !!apiId,
    refetchOnWindowFocus: false,
  });

  const api = response?.data;

  /* ---- Derived data ---- */
  const latestAnalysis = api?.analysisResults?.[0] ?? null;
  const strengths = safeParseJson<string[]>(latestAnalysis?.strengths ?? null, []);
  const weaknesses = safeParseJson<string[]>(latestAnalysis?.weaknesses ?? null, []);
  const snippets = safeParseJson<{ curl?: string; javascript?: string; python?: string }>(
    latestAnalysis?.snippets ?? null,
    {}
  );

  /* ---- Handlers ---- */
  const handleDelete = useCallback(async () => {
    if (!api) return;
    const confirmed = window.confirm(
      `Êtes-vous sûr de vouloir supprimer "${api.name}" ? Cette action est irréversible.`
    );
    if (!confirmed) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/api-entries?id=${apiId}`, { method: "DELETE" });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || "Erreur");
      toast.success(`"${api.name}" supprimé avec succès`);
      queryClient.invalidateQueries({ queryKey: ["api-entries"] });
      onBack();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Erreur lors de la suppression";
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  }, [api, apiId, onBack, queryClient]);

  const handleRefresh = useCallback(async () => {
    if (!api) return;
    setIsRefreshing(true);
    setIsAnalyzing(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: api.name,
          description: api.description || undefined,
          sourceType: api.sourceType,
          url: api.baseUrl || undefined,
          openApiSpec: undefined,
          codeSnippet: undefined,
          officialUrl: api.officialUrl || undefined,
          repoUrl: api.repoUrl || undefined,
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || "Erreur d'analyse");
      toast.success("Analyse relancée avec succès");
      queryClient.invalidateQueries({ queryKey: ["api-detail", apiId] });
      queryClient.invalidateQueries({ queryKey: ["api-entries"] });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Erreur lors de l'analyse";
      toast.error(message);
    } finally {
      setIsRefreshing(false);
      setIsAnalyzing(false);
    }
  }, [api, apiId, queryClient, setIsAnalyzing]);

  const handleToggleFavorite = useCallback(async () => {
    if (!api) return;
    try {
      const res = await fetch(`/api/api-entries/${apiId}/favorite`, {
        method: "POST",
      });
      const json = await res.json();
      if (!json.success) throw new Error("Erreur");
      toast.success(api.isFavorite ? "Retiré des favoris" : "Ajouté aux favoris");
      queryClient.invalidateQueries({ queryKey: ["api-detail", apiId] });
      queryClient.invalidateQueries({ queryKey: ["api-entries"] });
    } catch {
      toast.error("Erreur lors de la mise à jour des favoris");
    }
  }, [api, apiId, queryClient]);

  const handleAddNote = useCallback(async () => {
    if (!noteText.trim() || !apiId) return;
    try {
      const res = await fetch(`/api/api-entries/${apiId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "addNote", content: noteText.trim() }),
      });
      const json = await res.json();
      if (!json.success) throw new Error("Erreur");
      toast.success("Note ajoutée");
      setNoteText("");
      queryClient.invalidateQueries({ queryKey: ["api-detail", apiId] });
    } catch {
      toast.error("Erreur lors de l'ajout de la note");
    }
  }, [noteText, apiId, queryClient]);

  const handleSaveCode = useCallback(async () => {
    if (!editCodeText.trim() || !apiId) return;
    setIsSavingCode(true);
    try {
      const res = await fetch(`/api/api-entries/${apiId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ codeSnippet: editCodeText.trim() }),
        },
      );
      const json = await res.json();
      if (!json.success) throw new Error("Erreur");
      toast.success("Code source mis à jour");
      setIsEditingCode(false);
      setEditCodeText("");
      queryClient.invalidateQueries({ queryKey: ["api-detail", apiId] });
    } catch {
      toast.error("Erreur lors de la sauvegarde du code");
    } finally {
      setIsSavingCode(false);
    }
  }, [editCodeText, apiId, queryClient]);

  /* ---- Render: Loading ---- */
  if (isLoading) {
    return <DetailSkeleton />;
  }

  /* ---- Render: Error ---- */
  if (isError || !api) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center gap-4 py-20 px-4"
      >
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
          <AlertTriangle className="h-8 w-8 text-destructive" />
        </div>
        <h3 className="text-lg font-semibold">
          {error?.message || "API non trouvée"}
        </h3>
        <p className="text-sm text-muted-foreground text-center max-w-md">
          Une erreur est survenue lors du chargement des détails de cette API.
        </p>
        <div className="flex gap-2 mt-2">
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Réessayer
          </Button>
          <Button onClick={onBack}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Retour
          </Button>
        </div>
      </motion.div>
    );
  }

  const statusConfig = STATUS_CONFIG[api.status] ?? STATUS_CONFIG.pending;
  const categoryColor = CATEGORY_COLORS[api.category] ?? "#9ca3af";

  /* ---- Render: Main ---- */
  return (
    <TooltipProvider delayDuration={300}>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6"
      >
        <ScrollArea className="h-full">
          <div className="p-4 md:p-6 lg:p-8 space-y-6">
            {/* ============================================================ */}
            {/*  HEADER                                                      */}
            {/* ============================================================ */}
            <motion.div variants={itemVariants} className="space-y-4">
              {/* Top row: back + name */}
              <div className="flex items-start gap-3">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      className="shrink-0 mt-0.5"
                      onClick={onBack}
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Retour à la bibliothèque</TooltipContent>
                </Tooltip>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
                      {api.name}
                    </h1>
                    <Badge
                      variant="outline"
                      className="text-xs px-2 py-0.5 h-6"
                      style={{
                        backgroundColor: `${categoryColor}18`,
                        color: categoryColor,
                        borderColor: `${categoryColor}40`,
                      }}
                    >
                      {CATEGORY_LABELS[api.category]}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={`text-xs px-2 py-0.5 h-6 ${statusConfig.className}`}
                    >
                      {statusConfig.label}
                    </Badge>
                  </div>

                  {api.description && (
                    <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                      {api.description}
                    </p>
                  )}

                  {api.baseUrl && (
                    <p className="text-xs text-muted-foreground/70 font-mono mt-1 truncate">
                      {api.baseUrl}
                    </p>
                  )}
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant={api.isFavorite ? "default" : "outline"}
                      size="sm"
                      className="gap-1.5"
                      onClick={handleToggleFavorite}
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          api.isFavorite ? "fill-current" : ""
                        }`}
                      />
                      {api.isFavorite ? "Favori" : "Favoris"}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    {api.isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      onClick={handleRefresh}
                      disabled={isRefreshing || isAnalyzing}
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
                      />
                      Actualiser l&apos;analyse
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Relancer l&apos;analyse IA</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={handleDelete}
                      disabled={isDeleting}
                    >
                      <Trash2 className="h-4 w-4" />
                      Supprimer
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Supprimer cette API</TooltipContent>
                </Tooltip>

                <Separator orientation="vertical" className="h-6 mx-1" />

                {api.officialUrl && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="outline" size="sm" className="gap-1.5" asChild>
                        <a href={api.officialUrl} target="_blank" rel="noopener noreferrer">
                          <Globe className="h-4 w-4" />
                          Site officiel
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{api.officialUrl}</TooltipContent>
                  </Tooltip>
                )}

                {api.repoUrl && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="outline" size="sm" className="gap-1.5" asChild>
                        <a href={api.repoUrl} target="_blank" rel="noopener noreferrer">
                          <Github className="h-4 w-4" />
                          Dépôt
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{api.repoUrl}</TooltipContent>
                  </Tooltip>
                )}
              </div>
            </motion.div>

            {/* ============================================================ */}
            {/*  SCORES SECTION                                              */}
            {/* ============================================================ */}
            <motion.div
              variants={itemVariants}
              className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-6"
            >
              {/* Left: quality & performance bars */}
              <Card className="backdrop-blur-sm bg-card/80 border-border/50">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Star className="h-4 w-4 text-amber-500" />
                    Scores de qualité
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  {/* Quality Score */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Qualité</span>
                      <span className={`text-sm font-bold ${getScoreColor(api.qualityScore)}`}>
                        {api.qualityScore}/100
                      </span>
                    </div>
                    <Progress
                      value={api.qualityScore}
                      className={`h-2.5 ${getScoreProgressClass(api.qualityScore)}`}
                    />
                    <p className="text-xs text-muted-foreground">
                      Qualité globale du code, de la documentation et de la conception
                    </p>
                  </div>

                  {/* Performance Score */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Performance</span>
                      <span className={`text-sm font-bold ${getScoreColor(api.performanceScore)}`}>
                        {api.performanceScore}/100
                      </span>
                    </div>
                    <Progress
                      value={api.performanceScore}
                      className={`h-2.5 ${getScoreProgressClass(api.performanceScore)}`}
                    />
                    <p className="text-xs text-muted-foreground">
                      Temps de réponse, gestion du cache et optimisations
                    </p>
                  </div>

                  {/* Documentation Score */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Documentation</span>
                      <span className={`text-sm font-bold ${getScoreColor(api.documentationScore)}`}>
                        {api.documentationScore}/100
                      </span>
                    </div>
                    <Progress
                      value={api.documentationScore}
                      className={`h-2.5 ${getScoreProgressClass(api.documentationScore)}`}
                    />
                    <p className="text-xs text-muted-foreground">
                      Complétude et clarté de la documentation fournie
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Right: Maturity score ring */}
              <Card className="backdrop-blur-sm bg-card/80 border-border/50 flex items-center justify-center p-6">
                <div className="flex flex-col items-center gap-3">
                  <span className="text-sm font-medium text-muted-foreground">
                    Score de maturité
                  </span>
                  <ScoreRing score={api.maturityScore} size={130} strokeWidth={10} />
                  <p className="text-xs text-muted-foreground text-center max-w-[200px]">
                    Évaluation globale de la maturité et de la fiabilité de l&apos;API
                  </p>
                </div>
              </Card>
            </motion.div>

            {/* ============================================================ */}
            {/*  TABS                                                        */}
            {/* ============================================================ */}
            <motion.div variants={itemVariants}>
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="w-full grid grid-cols-4 mb-4">
                  <TabsTrigger value="overview" className="gap-1.5 text-sm">
                    <Layers className="h-4 w-4 hidden sm:inline" />
                    Vue d&apos;ensemble
                  </TabsTrigger>
                  <TabsTrigger value="analysis" className="gap-1.5 text-sm">
                    <FileJson className="h-4 w-4 hidden sm:inline" />
                    Analyse IA
                  </TabsTrigger>
                  <TabsTrigger value="snippets" className="gap-1.5 text-sm">
                    <Code className="h-4 w-4 hidden sm:inline" />
                    Extraits de code
                  </TabsTrigger>
                  <TabsTrigger value="source" className="gap-1.5 text-sm">
                    <FileCode2 className="h-4 w-4 hidden sm:inline" />
                    Code Source
                  </TabsTrigger>
                </TabsList>

                {/* ======================================================== */}
                {/*  TAB 1: Vue d'ensemble                                    */}
                {/* ======================================================== */}
                <TabsContent value="overview" className="space-y-6 mt-0">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key="overview"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      transition={{ duration: 0.25 }}
                      className="space-y-6"
                    >
                      {/* Summary */}
                      {latestAnalysis?.summary ? (
                        <Card className="backdrop-blur-sm bg-card/80 border-border/50">
                          <CardHeader className="pb-3">
                            <CardTitle className="text-base">Résumé</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                              {latestAnalysis.summary}
                            </p>
                          </CardContent>
                        </Card>
                      ) : (
                        <Card className="backdrop-blur-sm bg-card/80 border-border/50">
                          <CardContent className="py-8 text-center">
                            <p className="text-sm text-muted-foreground">
                              Aucune analyse disponible pour le moment.
                            </p>
                            <Button
                              variant="outline"
                              size="sm"
                              className="mt-3 gap-1.5"
                              onClick={handleRefresh}
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                              Lancer l&apos;analyse
                            </Button>
                          </CardContent>
                        </Card>
                      )}

                      {/* Key metrics grid */}
                      <div>
                        <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                          <Layers className="h-4 w-4 text-muted-foreground" />
                          Métriques clés
                        </h3>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                          <MetricCard
                            icon={Layers}
                            label="Endpoints"
                            value={api.endpointCount}
                            color="#6366f1"
                          />
                          <MetricCard
                            icon={Shield}
                            label="Authentification"
                            value={api.authTypes || (api.hasAuth ? "Oui" : "Non")}
                            color="#10b981"
                          />
                          <MetricCard
                            icon={Clock}
                            label="Limitation de débit"
                            value={api.hasRateLimit}
                            color="#f59e0b"
                          />
                          <MetricCard
                            icon={ChevronDown}
                            label="Pagination"
                            value={api.hasPagination}
                            color="#ec4899"
                          />
                          <MetricCard
                            icon={Zap}
                            label="Webhooks"
                            value={api.hasWebhooks}
                            color="#06b6d4"
                          />
                          <MetricCard
                            icon={Star}
                            label="Score doc."
                            value={api.documentationScore}
                            color="#8b5cf6"
                          />
                        </div>
                      </div>

                      {/* Tags */}
                      {api.tags.length > 0 && (
                        <Card className="backdrop-blur-sm bg-card/80 border-border/50">
                          <CardHeader className="pb-3">
                            <CardTitle className="text-base flex items-center gap-2">
                              <Tag className="h-4 w-4" />
                              Tags
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="flex flex-wrap gap-2">
                              {api.tags.map((tag) => (
                                <Badge
                                  key={tag.id}
                                  variant="outline"
                                  className="text-xs px-2.5 py-1 rounded-full font-medium"
                                  style={{
                                    backgroundColor: `${tag.color}15`,
                                    color: tag.color,
                                    borderColor: `${tag.color}35`,
                                  }}
                                >
                                  {tag.name}
                                </Badge>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {/* Notes */}
                      <Card className="backdrop-blur-sm bg-card/80 border-border/50">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base flex items-center gap-2">
                            <FileJson className="h-4 w-4" />
                            Notes personnelles
                          </CardTitle>
                          <CardDescription>
                            Ajoutez vos notes et observations sur cette API
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {api.notes.length > 0 && (
                            <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                              {api.notes.map((note) => (
                                <motion.div
                                  key={note.id}
                                  initial={{ opacity: 0, y: 8 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  className="rounded-lg border border-border/50 bg-muted/30 p-3"
                                >
                                  <p className="text-sm leading-relaxed">{note.content}</p>
                                  <p className="text-[10px] text-muted-foreground/60 mt-1.5">
                                    {new Date(note.createdAt).toLocaleDateString("fr-FR", {
                                      day: "numeric",
                                      month: "long",
                                      year: "numeric",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })}
                                  </p>
                                </motion.div>
                              ))}
                            </div>
                          )}

                          <div className="flex gap-2">
                            <Textarea
                              placeholder="Ajouter une note..."
                              value={noteText}
                              onChange={(e) => setNoteText(e.target.value)}
                              className="min-h-[60px] resize-none text-sm"
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                                  handleAddNote();
                                }
                              }}
                            />
                            <Button
                              size="sm"
                              className="shrink-0 self-end"
                              onClick={handleAddNote}
                              disabled={!noteText.trim()}
                            >
                              <Check className="h-4 w-4 mr-1" />
                              Ajouter
                            </Button>
                          </div>
                          <p className="text-[10px] text-muted-foreground/50">
                            Ctrl+Entrée pour ajouter rapidement
                          </p>
                        </CardContent>
                      </Card>
                    </motion.div>
                  </AnimatePresence>
                </TabsContent>

                {/* ======================================================== */}
                {/*  TAB 2: Analyse IA                                       */}
                {/* ======================================================== */}
                <TabsContent value="analysis" className="space-y-6 mt-0">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key="analysis"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      transition={{ duration: 0.25 }}
                      className="space-y-6"
                    >
                      {latestAnalysis ? (
                        <>
                          {/* Analysis summary */}
                          <Card className="backdrop-blur-sm bg-card/80 border-border/50">
                            <CardHeader className="pb-3">
                              <div className="flex items-center justify-between">
                                <CardTitle className="text-base flex items-center gap-2">
                                  <FileJson className="h-4 w-4" />
                                  Analyse détaillée
                                </CardTitle>
                                <Badge variant="secondary" className="text-xs">
                                  v{latestAnalysis.version}
                                </Badge>
                              </div>
                              {latestAnalysis.createdAt && (
                                <CardDescription>
                                  Dernière analyse le{" "}
                                  {new Date(latestAnalysis.createdAt).toLocaleDateString(
                                    "fr-FR",
                                    {
                                      day: "numeric",
                                      month: "long",
                                      year: "numeric",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    }
                                  )}
                                </CardDescription>
                              )}
                            </CardHeader>
                            <CardContent>
                              {latestAnalysis.summary && (
                                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                                  {latestAnalysis.summary}
                                </p>
                              )}
                            </CardContent>
                          </Card>

                          {/* Strengths & Weaknesses */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Strengths */}
                            <Card className="backdrop-blur-sm bg-card/80 border-border/50">
                              <CardHeader className="pb-3">
                                <CardTitle className="text-base flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                                  <CheckCircle2 className="h-4 w-4" />
                                  Points forts
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                {strengths.length > 0 ? (
                                  <ul className="space-y-2">
                                    {strengths.map((s, i) => (
                                      <motion.li
                                        key={i}
                                        initial={{ opacity: 0, x: -8 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: i * 0.05 }}
                                        className="flex items-start gap-2 text-sm"
                                      >
                                        <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                                        <span className="text-muted-foreground leading-relaxed">
                                          {s}
                                        </span>
                                      </motion.li>
                                    ))}
                                  </ul>
                                ) : (
                                  <p className="text-sm text-muted-foreground">
                                    Aucun point fort identifié.
                                  </p>
                                )}
                              </CardContent>
                            </Card>

                            {/* Weaknesses */}
                            <Card className="backdrop-blur-sm bg-card/80 border-border/50">
                              <CardHeader className="pb-3">
                                <CardTitle className="text-base flex items-center gap-2 text-orange-600 dark:text-orange-400">
                                  <AlertTriangle className="h-4 w-4" />
                                  Points faibles
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                {weaknesses.length > 0 ? (
                                  <ul className="space-y-2">
                                    {weaknesses.map((w, i) => (
                                      <motion.li
                                        key={i}
                                        initial={{ opacity: 0, x: -8 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: i * 0.05 }}
                                        className="flex items-start gap-2 text-sm"
                                      >
                                        <AlertTriangle className="h-4 w-4 text-orange-500 mt-0.5 shrink-0" />
                                        <span className="text-muted-foreground leading-relaxed">
                                          {w}
                                        </span>
                                      </motion.li>
                                    ))}
                                  </ul>
                                ) : (
                                  <p className="text-sm text-muted-foreground">
                                    Aucun point faible identifié.
                                  </p>
                                )}
                              </CardContent>
                            </Card>
                          </div>

                          {/* Recommendations */}
                          {latestAnalysis.recommendations && (
                            <Card className="backdrop-blur-sm bg-card/80 border-border/50">
                              <CardHeader className="pb-3">
                                <CardTitle className="text-base flex items-center gap-2">
                                  <GitBranch className="h-4 w-4" />
                                  Recommandations
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                <div className="relative">
                                  <AnimatePresence>
                                    <motion.div
                                      initial={false}
                                      animate={{
                                        height: expandedRecommendations ? "auto" : 80,
                                        overflow: "hidden",
                                      }}
                                      transition={{ duration: 0.3 }}
                                    >
                                      <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                                        {latestAnalysis.recommendations}
                                      </p>
                                    </motion.div>
                                  </AnimatePresence>

                                  {latestAnalysis.recommendations.length > 200 && (
                                    <div className="relative -mt-6 pt-6 bg-gradient-to-t from-card/80 to-transparent">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="w-full text-xs gap-1"
                                        onClick={() =>
                                          setExpandedRecommendations(!expandedRecommendations)
                                        }
                                      >
                                        {expandedRecommendations ? (
                                          <>
                                            <ChevronUp className="h-3.5 w-3.5" />
                                            Réduire
                                          </>
                                        ) : (
                                          <>
                                            <ChevronDown className="h-3.5 w-3.5" />
                                            Voir plus
                                          </>
                                        )}
                                      </Button>
                                    </div>
                                  )}
                                </div>
                              </CardContent>
                            </Card>
                          )}

                          {/* Version history */}
                          {api.analysisResults.length > 1 && (
                            <Card className="backdrop-blur-sm bg-card/80 border-border/50">
                              <CardHeader className="pb-3">
                                <CardTitle className="text-base flex items-center gap-2">
                                  <GitBranch className="h-4 w-4" />
                                  Historique des analyses
                                </CardTitle>
                                <CardDescription>
                                  {api.analysisResults.length} version(s) disponible(s)
                                </CardDescription>
                              </CardHeader>
                              <CardContent>
                                <div className="space-y-2 max-h-60 overflow-y-auto">
                                  {api.analysisResults.map((result, i) => (
                                    <div
                                      key={result.id}
                                      className={`flex items-center gap-3 rounded-lg border p-3 transition-colors ${
                                        i === 0
                                          ? "border-primary/30 bg-primary/5"
                                          : "border-border/50 bg-muted/20"
                                      }`}
                                    >
                                      <Badge
                                        variant={i === 0 ? "default" : "secondary"}
                                        className="text-xs shrink-0"
                                      >
                                        v{result.version}
                                      </Badge>
                                      <div className="flex-1 min-w-0">
                                        <p className="text-sm truncate">
                                          {result.summary
                                            ? result.summary.substring(0, 100) + "..."
                                            : "Pas de résumé"}
                                        </p>
                                      </div>
                                      <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                                        {new Date(result.createdAt).toLocaleDateString(
                                          "fr-FR",
                                          {
                                            day: "numeric",
                                            month: "short",
                                            year: "numeric",
                                          }
                                        )}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>
                          )}
                        </>
                      ) : (
                        <Card className="backdrop-blur-sm bg-card/80 border-border/50">
                          <CardContent className="py-16 text-center">
                            <FileJson className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
                            <h3 className="text-base font-semibold mb-1">
                              Aucune analyse disponible
                            </h3>
                            <p className="text-sm text-muted-foreground mb-4 max-w-md mx-auto">
                              Lancez une analyse IA pour obtenir des informations détaillées
                              sur cette API.
                            </p>
                            <Button
                              className="gap-1.5"
                              onClick={handleRefresh}
                              disabled={isRefreshing || isAnalyzing}
                            >
                              <RefreshCw
                                className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
                              />
                              Lancer l&apos;analyse
                            </Button>
                          </CardContent>
                        </Card>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </TabsContent>

                {/* ======================================================== */}
                {/*  TAB 3: Extraits de code                                 */}
                {/* ======================================================== */}
                <TabsContent value="snippets" className="space-y-4 mt-0">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key="snippets"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      transition={{ duration: 0.25 }}
                      className="space-y-4"
                    >
                      {/* cURL */}
                      <CodeBlock
                        language="bash"
                        code={
                          snippets.curl ||
                          `curl -X GET "${api.baseUrl || "https://api.example.com"}/endpoint" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json"`
                        }
                        label="cURL"
                      />

                      {/* JavaScript */}
                      <CodeBlock
                        language="javascript"
                        code={
                          snippets.javascript ||
                          `const response = await fetch("${api.baseUrl || "https://api.example.com"}/endpoint", {
  method: "GET",
  headers: {
    "Authorization": "Bearer YOUR_API_KEY",
    "Content-Type": "application/json",
  },
});

const data = await response.json();
console.log(data);`
                        }
                        label="JavaScript"
                      />

                      {/* Python */}
                      <CodeBlock
                        language="python"
                        code={
                          snippets.python ||
                          `import requests

response = requests.get(
    "${api.baseUrl || "https://api.example.com"}/endpoint",
    headers={
        "Authorization": "Bearer YOUR_API_KEY",
        "Content-Type": "application/json",
    }
)

data = response.json()
print(data)`
                        }
                        label="Python"
                      />
                    </motion.div>
                  </AnimatePresence>
                </TabsContent>

                {/* ======================================================== */}
                {/*  TAB 4: Code Source                                       */}
                {/* ======================================================== */}
                <TabsContent value="source" className="space-y-6 mt-0">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key="source"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      transition={{ duration: 0.25 }}
                      className="space-y-6"
                    >
                      {/* Source info header */}
                      <Card className="backdrop-blur-sm bg-card/80 border-border/50">
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10">
                                <FileCode2 className="h-5 w-5 text-violet-500" />
                              </div>
                              <div>
                                <CardTitle className="text-base">Code Source</CardTitle>
                                <CardDescription>
                                  {api.sourceType === "code"
                                    ? "Code source soumis lors de l'ajout"
                                    : api.sourceType === "openapi"
                                    ? "Spécification OpenAPI / Swagger"
                                    : "Ajouté via URL"}
                                </CardDescription>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant={api.isFree ? "secondary" : "outline"} className="text-xs">
                                {api.isFree ? "Gratuit" : "Payant"}
                              </Badge>
                              {api.language && (
                                <Badge variant="outline" className="text-xs font-mono">
                                  {api.language}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </CardHeader>
                      </Card>

                      {/* Code content area */}
                      {api.codeSnippet ? (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h3 className="text-sm font-semibold flex items-center gap-2">
                              <Code className="h-4 w-4 text-muted-foreground" />
                              Code source de l&apos;API
                            </h3>
                            {isEditingCode ? (
                              <div className="flex gap-2">
                                <Button size="sm" variant="outline" onClick={() => { setIsEditingCode(false); setEditCodeText(""); }}>
                                  Annuler
                                </Button>
                                <Button size="sm" onClick={handleSaveCode} disabled={isSavingCode}>
                                  {isSavingCode ? <RefreshCw className="h-3.5 w-3.5 animate-spin mr-1" /> : <Save className="h-3.5 w-3.5 mr-1" />}
                                  Sauvegarder
                                </Button>
                              </div>
                            ) : (
                              <Button size="sm" variant="outline" className="gap-1.5" onClick={() => { setIsEditingCode(true); setEditCodeText(api.codeSnippet || ""); }}>
                                <Pencil className="h-3.5 w-3.5" />
                                Modifier
                              </Button>
                            )}
                          </div>

                          {isEditingCode ? (
                            <Card className="overflow-hidden border-border/50">
                              <CardContent className="p-0">
                                <Textarea
                                  value={editCodeText}
                                  onChange={(e) => setEditCodeText(e.target.value)}
                                  className="min-h-[300px] resize-y font-mono text-sm rounded-none border-0 focus-visible:ring-0"
                                  placeholder="Collez votre code source ici..."
                                />
                              </CardContent>
                            </Card>
                          ) : (
                            <CodeBlock
                              language={api.language || "javascript"}
                              code={api.codeSnippet}
                              label={`${api.name} — Source`}
                            />
                          )}
                        </div>
                      ) : api.openApiSpec ? (
                        <div className="space-y-3">
                          <h3 className="text-sm font-semibold flex items-center gap-2">
                            <FileJson className="h-4 w-4 text-muted-foreground" />
                            Spécification OpenAPI
                          </h3>
                          <CodeBlock
                            language="json"
                            code={api.openApiSpec}
                            label={`${api.name} — OpenAPI Spec`}
                          />
                        </div>
                      ) : (
                        /* No code: show add form */
                        <Card className="backdrop-blur-sm bg-card/80 border-border/50">
                          <CardHeader className="pb-3">
                            <CardTitle className="text-base flex items-center gap-2">
                              <FileCode2 className="h-4 w-4 text-muted-foreground" />
                              Aucun code source
                            </CardTitle>
                            <CardDescription>
                              Ajoutez le code source de votre API pour le consulter et le modifier ici.
                            </CardDescription>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            <Textarea
                              value={editCodeText}
                              onChange={(e) => setEditCodeText(e.target.value)}
                              placeholder={`// Collez ici le code source de votre API\n// Controllers, routes, handlers...\napp.get('/users', async (req, res) => {\n  const users = await User.findAll();\n  res.json(users);\n});`}
                              rows={12}
                              className="resize-y font-mono text-sm"
                            />
                            <div className="flex items-center justify-between">
                              <p className="text-xs text-muted-foreground">
                                Le code sera sauvegardé avec votre API
                              </p>
                              <Button size="sm" onClick={handleSaveCode} disabled={!editCodeText.trim() || isSavingCode}>
                                {isSavingCode ? <RefreshCw className="h-3.5 w-3.5 animate-spin mr-1" /> : <Save className="h-3.5 w-3.5 mr-1" />}
                                Sauvegarder le code
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </TabsContent>
              </Tabs>
            </motion.div>
          </div>
        </ScrollArea>
      </motion.div>
    </TooltipProvider>
  );
}
