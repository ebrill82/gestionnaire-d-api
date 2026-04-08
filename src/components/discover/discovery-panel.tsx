"use client";

import { useCallback, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  Search,
  Radar,
  Globe,
  Brain,
  Database,
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowLeft,
  Sparkles,
  Zap,
  ChevronDown,
  ExternalLink,
  Star,
  AlertTriangle,
  Layers,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { useUiStore, useApiStore } from "@/stores/index";
import type {
  DiscoveryProgress,
  DiscoveryStatus,
  DiscoveredApi,
} from "@/lib/discovery/discovery-engine";

// ─── Suggested Topics ────────────────────────────────────────────────────────

const SUGGESTED_TOPICS = [
  { label: "🤖 Intelligence Artificielle", value: "artificial intelligence" },
  { label: "💳 Paiement & Fintech", value: "payment" },
  { label: "📊 Data & Analytics", value: "data analytics" },
  { label: "🔗 Communication & Messaging", value: "communication messaging" },
  { label: "🌤️ Météo & Environnement", value: "weather environment" },
  { label: "🎮 Gaming & Entertainment", value: "gaming entertainment" },
  { label: "🔒 Sécurité & Auth", value: "authentication security" },
  { label: "🛒 E-commerce", value: "e-commerce shopping" },
  { label: "🗺️ Maps & Location", value: "maps geolocation" },
  { label: "📸 Media & Images", value: "image video processing" },
];

// ─── Status Config ───────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  DiscoveryStatus,
  { icon: React.ElementType; color: string; label: string }
> = {
  idle: { icon: Radar, color: "text-muted-foreground", label: "En attente" },
  searching: {
    icon: Search,
    color: "text-blue-500",
    label: "Recherche web",
  },
  reading: {
    icon: Globe,
    color: "text-amber-500",
    label: "Lecture des pages",
  },
  analyzing: {
    icon: Brain,
    color: "text-purple-500",
    label: "Analyse IA (NVIDIA Gemma 4)",
  },
  storing: {
    icon: Database,
    color: "text-emerald-500",
    label: "Stockage en base",
  },
  completed: {
    icon: CheckCircle2,
    color: "text-green-500",
    label: "Terminé",
  },
  error: { icon: XCircle, color: "text-red-500", label: "Erreur" },
};

// ─── Progress Steps ──────────────────────────────────────────────────────────

const PIPELINE_STEPS = [
  { key: "searching", label: "Recherche web", icon: Search },
  { key: "reading", label: "Lecture pages", icon: Globe },
  { key: "analyzing", label: "Analyse IA", icon: Brain },
  { key: "storing", label: "Stockage", icon: Database },
] as const;

function getStepIndex(status: DiscoveryStatus): number {
  const map: Record<DiscoveryStatus, number> = {
    idle: -1,
    searching: 0,
    reading: 1,
    analyzing: 2,
    storing: 3,
    completed: 4,
    error: -1,
  };
  return map[status];
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function DiscoveryPanel() {
  const [topic, setTopic] = useState("");
  const [maxResults, setMaxResults] = useState([15]);
  const [maxAnalyze, setMaxAnalyze] = useState([5]);
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [progress, setProgress] = useState<DiscoveryProgress | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const setActiveTab = useUiStore((s) => s.setActiveTab);
  const setSelectedApiId = useUiStore((s) => s.setSelectedApiId);
  const refreshApis = useApiStore((s) => s.refreshApis);

  const handleDiscover = useCallback(async () => {
    if (!topic.trim() || isDiscovering) return;

    setIsDiscovering(true);
    setProgress(null);

    abortRef.current = new AbortController();

    try {
      const response = await fetch("/api/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topic.trim(),
          maxResults: maxResults[0],
          maxAnalyze: maxAnalyze[0],
        }),
        signal: abortRef.current.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          (errorData as { error?: string }).error || `Erreur ${response.status}`
        );
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("Impossible de lire le flux SSE");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data: DiscoveryProgress = JSON.parse(line.slice(6));
              setProgress(data);

              if (data.status === "completed") {
                const stored = data.discoveredApis.filter((a) => a.stored).length;
                toast.success(
                  `Découverte terminée ! ${stored} API(s) ajoutée(s) à votre bibliothèque.`,
                  { duration: 5000 }
                );
                // Refresh the library
                refreshApis();
              }
            } catch {
              // Ignore malformed events
            }
          }
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        toast.info("Découverte annulée.");
      } else {
        const msg = err instanceof Error ? err.message : "Erreur inconnue";
        toast.error(msg);
        setProgress({
          status: "error",
          step: "fatal",
          current: 0,
          total: 0,
          message: msg,
          discoveredApis: [],
          errors: [msg],
        });
      }
    } finally {
      setIsDiscovering(false);
      abortRef.current = null;
    }
  }, [topic, maxResults, maxAnalyze, isDiscovering, refreshApis]);

  const handleStop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const handleViewApi = useCallback(
    (api: DiscoveredApi) => {
      toast.info("Recherche dans la bibliothèque...");
      // Refresh and navigate to library
      refreshApis();
      setActiveTab("library");
    },
    [refreshApis, setActiveTab]
  );

  const currentStepIndex = progress ? getStepIndex(progress.status) : -1;
  const progressPercent =
    progress && progress.total > 0
      ? Math.round((progress.current / progress.total) * 100)
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" as const }}
      className="mx-auto w-full max-w-4xl px-4 py-8"
    >
      {/* Back button */}
      <motion.div
        initial={{ opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.1 }}
        className="mb-6"
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setActiveTab("dashboard")}
          className="gap-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Retour au tableau de bord
        </Button>
      </motion.div>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="mb-8 text-center"
      >
        <div className="inline-flex items-center justify-center size-14 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 mb-4">
          <Radar className="size-7 text-primary" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          Agent de Découverte
        </h1>
        <p className="text-muted-foreground mt-2 max-w-lg mx-auto">
          L&apos;agent explore le web automatiquement, trouve des APIs pertinentes,
          les analyse avec l&apos;IA NVIDIA Gemma 4 et les ajoute à votre
          bibliothèque.
        </p>
      </motion.div>

      {/* Search Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <Card className="border-0 shadow-lg bg-gradient-to-br from-white via-card to-muted/30 overflow-hidden">
          <CardContent className="p-6">
            {/* Topic Input */}
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !isDiscovering) handleDiscover();
                  }}
                  placeholder="Ex : artificial intelligence, payment, weather API..."
                  className="pl-10 h-12 text-base"
                  disabled={isDiscovering}
                />
              </div>

              {/* Suggested Topics */}
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_TOPICS.slice(0, 5).map((s) => (
                  <button
                    key={s.value}
                    onClick={() => setTopic(s.value)}
                    disabled={isDiscovering}
                    className="px-3 py-1.5 text-xs rounded-full border border-muted-foreground/20 bg-muted/30 hover:bg-muted/60 hover:border-muted-foreground/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {s.label}
                  </button>
                ))}
                {SUGGESTED_TOPICS.length > 5 && (
                  <Select
                    onValueChange={(val) => setTopic(val)}
                    disabled={isDiscovering}
                  >
                    <SelectTrigger className="w-auto h-7 text-xs rounded-full border-muted-foreground/20 bg-muted/30 px-3">
                      <span className="flex items-center gap-1">
                        Plus <ChevronDown className="size-3" />
                      </span>
                    </SelectTrigger>
                    <SelectContent>
                      {SUGGESTED_TOPICS.slice(5).map((s) => (
                        <SelectItem key={s.value} value={s.value}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              {/* Advanced Settings Toggle */}
              <button
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <ChevronDown
                  className={`size-3 transition-transform ${showAdvanced ? "rotate-180" : ""}`}
                />
                Paramètres avancés
              </button>

              <AnimatePresence>
                {showAdvanced && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-lg bg-muted/30 border border-muted-foreground/10">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-sm font-medium">
                            Pages à explorer
                          </label>
                          <span className="text-sm text-muted-foreground tabular-nums">
                            {maxResults[0]}
                          </span>
                        </div>
                        <Slider
                          value={maxResults}
                          onValueChange={setMaxResults}
                          min={5}
                          max={30}
                          step={5}
                          disabled={isDiscovering}
                        />
                        <p className="text-xs text-muted-foreground">
                          Plus de pages = plus de résultats, mais plus lent
                        </p>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-sm font-medium">
                            APIs à analyser
                          </label>
                          <span className="text-sm text-muted-foreground tabular-nums">
                            {maxAnalyze[0]}
                          </span>
                        </div>
                        <Slider
                          value={maxAnalyze}
                          onValueChange={setMaxAnalyze}
                          min={1}
                          max={10}
                          step={1}
                          disabled={isDiscovering}
                        />
                        <p className="text-xs text-muted-foreground">
                          Chaque analyse prend ~15-30s avec NVIDIA Gemma 4
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Submit Button */}
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                {!isDiscovering ? (
                  <Button
                    onClick={handleDiscover}
                    disabled={!topic.trim()}
                    className="w-full h-11 gap-2 font-medium"
                  >
                    <Sparkles className="size-4" />
                    Lancer la découverte automatique
                  </Button>
                ) : (
                  <Button
                    onClick={handleStop}
                    variant="destructive"
                    className="w-full h-11 gap-2 font-medium"
                  >
                    <XCircle className="size-4" />
                    Arrêter la découverte
                  </Button>
                )}
              </motion.div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Progress Section */}
      <AnimatePresence>
        {progress && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="mt-6 space-y-4"
          >
            {/* Pipeline Steps */}
            <Card className="border-0 shadow-md">
              <CardContent className="p-5">
                {/* Current Status */}
                <div className="flex items-center gap-3 mb-5">
                  {(() => {
                    const cfg = STATUS_CONFIG[progress.status];
                    const Icon = cfg.icon;
                    const isAnimated =
                      progress.status !== "completed" &&
                      progress.status !== "error" &&
                      progress.status !== "idle";
                    return (
                      <div
                        className={`flex items-center justify-center size-10 rounded-xl ${
                          progress.status === "completed"
                            ? "bg-green-100 dark:bg-green-900/30"
                            : progress.status === "error"
                              ? "bg-red-100 dark:bg-red-900/30"
                              : "bg-primary/10"
                        }`}
                      >
                        {isAnimated ? (
                          <Loader2
                            className={`size-5 ${cfg.color} animate-spin`}
                          />
                        ) : (
                          <Icon className={`size-5 ${cfg.color}`} />
                        )}
                      </div>
                    );
                  })()}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">
                      {progress.message}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {STATUS_CONFIG[progress.status].label}
                    </p>
                  </div>
                  {progressPercent > 0 && progressPercent < 100 && (
                    <span className="text-sm font-semibold tabular-nums text-primary">
                      {progressPercent}%
                    </span>
                  )}
                </div>

                {/* Progress Bar */}
                {progress.status !== "idle" && progress.status !== "error" && (
                  <div className="h-2 rounded-full bg-muted overflow-hidden mb-5">
                    <motion.div
                      className={`h-full rounded-full ${
                        progress.status === "completed"
                          ? "bg-green-500"
                          : "bg-primary"
                      }`}
                      initial={{ width: 0 }}
                      animate={{
                        width:
                          progress.status === "completed" ? "100%" : `${progressPercent}%`,
                      }}
                      transition={{ duration: 0.5, ease: "easeOut" }}
                    />
                  </div>
                )}

                {/* Pipeline Steps Visualization */}
                <div className="flex items-center gap-1 sm:gap-2">
                  {PIPELINE_STEPS.map((step, idx) => {
                    const StepIcon = step.icon;
                    const isActive = currentStepIndex === idx;
                    const isDone = currentStepIndex > idx;

                    return (
                      <div
                        key={step.key}
                        className="flex items-center gap-1 sm:gap-2 flex-1"
                      >
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div
                                className={`flex items-center justify-center size-7 sm:size-8 rounded-lg transition-all ${
                                  isDone
                                    ? "bg-green-100 dark:bg-green-900/30 text-green-600"
                                    : isActive
                                      ? "bg-primary/15 text-primary ring-2 ring-primary/30"
                                      : "bg-muted text-muted-foreground/50"
                                }`}
                              >
                                {isActive ? (
                                  <Loader2 className="size-3.5 sm:size-4 animate-spin" />
                                ) : isDone ? (
                                  <CheckCircle2 className="size-3.5 sm:size-4" />
                                ) : (
                                  <StepIcon className="size-3.5 sm:size-4" />
                                )}
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="text-xs font-medium">
                                {step.label}
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                        {idx < PIPELINE_STEPS.length - 1 && (
                          <div
                            className={`flex-1 h-0.5 rounded-full transition-all ${
                              currentStepIndex > idx
                                ? "bg-green-500"
                                : "bg-muted-foreground/20"
                            }`}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Discovered APIs List */}
            {progress.discoveredApis.length > 0 && (
              <Card className="border-0 shadow-md">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Layers className="size-4 text-primary" />
                      <CardTitle className="text-base">
                        APIs découvertes
                      </CardTitle>
                    </div>
                    <Badge
                      variant="secondary"
                      className="tabular-nums text-xs"
                    >
                      {progress.discoveredApis.filter((a) => a.stored).length}/
                      {progress.discoveredApis.length} stockées
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-2 max-h-96 overflow-y-auto pr-1 custom-scrollbar">
                    <AnimatePresence>
                      {progress.discoveredApis.map((api, idx) => (
                        <motion.div
                          key={`${api.name}-${idx}`}
                          initial={{ opacity: 0, x: -12 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 12 }}
                          transition={{ delay: idx * 0.05 }}
                          className="p-3 rounded-lg border border-border/60 bg-card hover:bg-accent/30 transition-colors group"
                        >
                          <div className="flex items-start gap-3">
                            {/* Status Icon */}
                            <div className="mt-0.5 shrink-0">
                              {api.stored ? (
                                <CheckCircle2 className="size-4 text-green-500" />
                              ) : api.analyzed ? (
                                <Loader2 className="size-4 text-amber-500 animate-spin" />
                              ) : api.error ? (
                                <XCircle className="size-4 text-red-400" />
                              ) : (
                                <div className="size-4 rounded-full border-2 border-muted-foreground/30" />
                              )}
                            </div>

                            {/* Content */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="text-sm font-medium truncate">
                                  {api.name}
                                </h4>
                                {api.analysisResult && (
                                  <Badge
                                    variant="outline"
                                    className="text-[10px] px-1.5 py-0"
                                  >
                                    {api.analysisResult.category}
                                  </Badge>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                                {api.description}
                              </p>

                              {/* Scores */}
                              {api.analysisResult && (
                                <div className="flex items-center gap-3 mt-2">
                                  <TooltipProvider>
                                    {[
                                      {
                                        label: "Qualité",
                                        value: api.analysisResult.qualityScore,
                                      },
                                      {
                                        label: "Performance",
                                        value: api.analysisResult.performanceScore,
                                      },
                                      {
                                        label: "Maturité",
                                        value: api.analysisResult.maturityScore,
                                      },
                                    ].map((score) => (
                                      <Tooltip key={score.label}>
                                        <TooltipTrigger asChild>
                                          <div className="flex items-center gap-1">
                                            <span className="text-[10px] text-muted-foreground">
                                              {score.label}
                                            </span>
                                            <span
                                              className={`text-xs font-semibold tabular-nums ${
                                                score.value >= 70
                                                  ? "text-green-600"
                                                  : score.value >= 40
                                                    ? "text-amber-600"
                                                    : "text-red-500"
                                              }`}
                                            >
                                              {score.value}
                                            </span>
                                          </div>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                          <p className="text-xs">
                                            Score {score.label}: {score.value}/100
                                          </p>
                                        </TooltipContent>
                                      </Tooltip>
                                    ))}
                                  </TooltipProvider>
                                </div>
                              )}

                              {/* Error */}
                              {api.error && (
                                <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
                                  <AlertTriangle className="size-3" />
                                  {api.error.slice(0, 100)}
                                </p>
                              )}
                            </div>

                            {/* Actions */}
                            {api.stored && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleViewApi(api)}
                                className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0 gap-1 text-xs"
                              >
                                <ExternalLink className="size-3" />
                                <span className="hidden sm:inline">Voir</span>
                              </Button>
                            )}
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>

                  {/* View in Library Button */}
                  {progress.status === "completed" &&
                    progress.discoveredApis.some((a) => a.stored) && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="mt-4 pt-3 border-t"
                      >
                        <Button
                          onClick={() => setActiveTab("library")}
                          variant="outline"
                          className="w-full gap-2"
                        >
                          <Star className="size-4" />
                          Voir dans la bibliothèque
                        </Button>
                      </motion.div>
                    )}
                </CardContent>
              </Card>
            )}

            {/* Errors */}
            {progress.errors.length > 0 && (
              <Card className="border-red-200 dark:border-red-900/50 bg-red-50/50 dark:bg-red-950/20">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="size-4 text-red-500" />
                    <p className="text-sm font-medium text-red-700 dark:text-red-400">
                      Avertissements
                    </p>
                  </div>
                  <ul className="space-y-1">
                    {progress.errors.map((err, i) => (
                      <li
                        key={i}
                        className="text-xs text-red-600 dark:text-red-400"
                      >
                        {err}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Info Cards (when idle) */}
      {!progress && !isDiscovering && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          {[
            {
              icon: Search,
              title: "Recherche Web",
              description:
                "L'agent cherche automatiquement des APIs pertinentes sur le web en utilisant plusieurs requêtes ciblées.",
              color: "text-blue-500",
              bg: "bg-blue-100 dark:bg-blue-900/30",
            },
            {
              icon: Brain,
              title: "Analyse IA (NVIDIA)",
              description:
                "Chaque API découverte est analysée par NVIDIA Gemma 4 avec le mode thinking pour une classification précise.",
              color: "text-purple-500",
              bg: "bg-purple-100 dark:bg-purple-900/30",
            },
            {
              icon: Database,
              title: "Stockage Auto",
              description:
                "Les APIs analysées sont automatiquement stockées dans votre bibliothèque avec scores, tags et snippets.",
              color: "text-emerald-500",
              bg: "bg-emerald-100 dark:bg-emerald-900/30",
            },
          ].map((item) => (
            <Card key={item.title} className="border-0 shadow-sm">
              <CardContent className="p-4 text-center">
                <div
                  className={`inline-flex items-center justify-center size-10 rounded-xl ${item.bg} mb-3`}
                >
                  <item.icon className={`size-5 ${item.color}`} />
                </div>
                <h3 className="text-sm font-semibold mb-1">{item.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </motion.div>
      )}
    </motion.div>
  );
}
