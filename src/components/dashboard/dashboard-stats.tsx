"use client";

import { useQuery } from "@tanstack/react-query";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
} from "recharts";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  Database,
  CheckCircle2,
  Clock,
  AlertTriangle,
  TrendingUp,
  Layers,
  Globe,
  Shield,
  RefreshCw,
  ChevronRight,
  BarChart3,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  type DashboardStats,
  type ApiEntryWithAnalysis,
  CATEGORY_LABELS,
  CATEGORY_COLORS,
  type ApiCategory,
} from "@/types/api";
import { useUiStore } from "@/stores/index";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";

/* ────────────────────────────────────────────────
   Query
   ──────────────────────────────────────────────── */

async function fetchDashboardStats(): Promise<DashboardStats> {
  const res = await fetch("/api/stats");
  if (!res.ok) throw new Error("Erreur lors du chargement des statistiques");
  const json = await res.json();
  if (!json.success) throw new Error(json.error || "Erreur inconnue");
  return json.data as DashboardStats;
}

/* ────────────────────────────────────────────────
   Animation helpers
   ──────────────────────────────────────────────── */

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] as const },
  },
};

/* ────────────────────────────────────────────────
   Sub-components
   ──────────────────────────────────────────────── */

function StatCard({
  title,
  value,
  icon: Icon,
  accentColor,
  subtext,
}: {
  title: string;
  value: number;
  icon: React.ElementType;
  accentColor: string;
  subtext?: string;
}) {
  return (
    <motion.div variants={itemVariants}>
      <Card className="relative overflow-hidden backdrop-blur-xl bg-card/80 border-border/50 hover:shadow-lg transition-shadow duration-300 group">
        <CardContent className="p-5">
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">{title}</p>
              <p className="text-3xl font-bold tracking-tight tabular-nums">{value}</p>
              {subtext && (
                <p className="text-xs text-muted-foreground">{subtext}</p>
              )}
            </div>
            <div
              className="flex items-center justify-center rounded-xl p-3 transition-transform duration-300 group-hover:scale-110"
              style={{ backgroundColor: `${accentColor}15` }}
            >
              <Icon className="h-5 w-5" style={{ color: accentColor }} />
            </div>
          </div>
        </CardContent>
        {/* Bottom accent line */}
        <div
          className="absolute bottom-0 left-0 h-[3px] w-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{ background: `linear-gradient(90deg, ${accentColor}, transparent)` }}
        />
      </Card>
    </motion.div>
  );
}

function StatCardSkeleton() {
  return (
    <Card className="backdrop-blur-xl bg-card/80 border-border/50">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-16" />
          </div>
          <Skeleton className="h-11 w-11 rounded-xl" />
        </div>
      </CardContent>
    </Card>
  );
}

function CircularScore({ score }: { score: number }) {
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 100) * circumference;
  const offset = circumference - progress;

  const getColor = (s: number) => {
    if (s >= 75) return "#10b981";
    if (s >= 50) return "#f59e0b";
    if (s >= 25) return "#f97316";
    return "#ef4444";
  };

  const color = getColor(score);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative flex items-center justify-center">
        <svg width="140" height="140" viewBox="0 0 140 140" className="-rotate-90">
          {/* Background circle */}
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            className="text-muted/50"
          />
          {/* Progress circle */}
          <motion.circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.2, ease: "easeOut" as const, delay: 0.3 }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            className="text-3xl font-bold tabular-nums"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.6 }}
            style={{ color }}
          >
            {score}
          </motion.span>
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium">
            / 100
          </span>
        </div>
      </div>
      <p className="text-xs text-muted-foreground text-center">
        {score >= 75
          ? "Excellente maturité"
          : score >= 50
            ? "Bonne maturité"
            : score >= 25
              ? "Maturité moyenne"
              : "Maturité faible"}
      </p>
    </div>
  );
}

function MaturityScoreCard({ score }: { score: number }) {
  return (
    <motion.div variants={itemVariants}>
      <Card className="backdrop-blur-xl bg-card/80 border-border/50 hover:shadow-lg transition-shadow duration-300">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            <CardTitle className="text-sm font-medium">Score Moyen</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-4">
          <CircularScore score={score} />
        </CardContent>
      </Card>
    </motion.div>
  );
}

function CategoryBarChartCard({
  distribution,
}: {
  distribution: DashboardStats["categoryDistribution"];
}) {
  const chartData = distribution
    .filter((d) => d.count > 0)
    .map((d) => ({
      name: CATEGORY_LABELS[d.category as ApiCategory] || d.category,
      count: d.count,
      color: CATEGORY_COLORS[d.category as ApiCategory] || "#9ca3af",
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return (
    <motion.div variants={itemVariants}>
      <Card className="backdrop-blur-xl bg-card/80 border-border/50 hover:shadow-lg transition-shadow duration-300">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-primary" />
            <CardTitle className="text-sm font-medium">
              Distribution Catégories
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {chartData.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
              Aucune donnée disponible
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
              >
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  className="text-muted-foreground"
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={120}
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  className="text-muted-foreground"
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: "12px",
                    color: "hsl(var(--foreground))",
                  }}
                  cursor={{ fill: "hsl(var(--muted) / 0.3)" }}
                  formatter={(value: number, name: string) => [
                    `${value} API${value > 1 ? "s" : ""}`,
                    "Nombre",
                  ]}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={20}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

function MiddleSectionSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
      <Card className="backdrop-blur-xl bg-card/80 border-border/50">
        <CardHeader className="pb-2">
          <Skeleton className="h-4 w-28" />
        </CardHeader>
        <CardContent className="flex justify-center py-6">
          <Skeleton className="h-[140px] w-[140px] rounded-full" />
        </CardContent>
      </Card>
      <Card className="backdrop-blur-xl bg-card/80 border-border/50">
        <CardHeader className="pb-2">
          <Skeleton className="h-4 w-40" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[240px] w-full rounded-lg" />
        </CardContent>
      </Card>
    </div>
  );
}

function MaturityBadge({ score }: { score: number }) {
  const variant =
    score >= 75
      ? "default"
      : score >= 50
        ? "secondary"
        : score >= 25
          ? "outline"
          : "destructive";

  const label =
    score >= 75
      ? "Excellent"
      : score >= 50
        ? "Bon"
        : score >= 25
          ? "Moyen"
          : "Faible";

  return <Badge variant={variant}>{label} ({score})</Badge>;
}

function RecentApiCard({ api }: { api: ApiEntryWithAnalysis }) {
  const setSelectedApiId = useUiStore((s) => s.setSelectedApiId);
  const setActiveTab = useUiStore((s) => s.setActiveTab);

  const handleClick = () => {
    setSelectedApiId(api.id);
    setActiveTab("library");
    toast.info(`Ouverture de "${api.name}"`);
  };

  const categoryLabel = CATEGORY_LABELS[api.category] || api.category;
  const categoryColor = CATEGORY_COLORS[api.category] || "#9ca3af";

  const statusConfig: Record<
    string,
    { label: string; color: string; icon: React.ElementType }
  > = {
    completed: { label: "Terminé", color: "#10b981", icon: CheckCircle2 },
    pending: { label: "En attente", color: "#f59e0b", icon: Clock },
    analyzing: { label: "Analyse", color: "#3b82f6", icon: Globe },
    failed: { label: "Échoué", color: "#ef4444", icon: AlertTriangle },
  };

  const statusInfo = statusConfig[api.status] || statusConfig.pending;
  const StatusIcon = statusInfo.icon;

  const formattedDate = api.createdAt
    ? formatDistanceToNow(new Date(api.createdAt), {
        addSuffix: true,
        locale: fr,
      })
    : "Date inconnue";

  return (
    <motion.div
      variants={itemVariants}
      className="group cursor-pointer"
      onClick={handleClick}
    >
      <Card className="backdrop-blur-xl bg-card/80 border-border/50 hover:shadow-lg hover:border-primary/30 transition-all duration-300">
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            {/* Category color dot */}
            <div
              className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
              style={{ backgroundColor: `${categoryColor}15` }}
            >
              <BarChart3 className="h-5 w-5" style={{ color: categoryColor }} />
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h4 className="font-semibold text-sm truncate">{api.name}</h4>
                <StatusIcon
                  className="h-3.5 w-3.5 flex-shrink-0"
                  style={{ color: statusInfo.color }}
                />
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge
                  variant="outline"
                  className="text-[10px] px-1.5 py-0 font-medium"
                  style={{
                    borderColor: `${categoryColor}40`,
                    color: categoryColor,
                  }}
                >
                  {categoryLabel}
                </Badge>
                {api.status === "completed" && (
                  <MaturityBadge score={api.maturityScore} />
                )}
                <span className="text-[10px] text-muted-foreground">
                  {formattedDate}
                </span>
              </div>
            </div>

            {/* Arrow */}
            <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex-shrink-0" />
          </div>

          {/* Description preview */}
          {api.description && (
            <p className="mt-2 text-xs text-muted-foreground line-clamp-1 pl-14">
              {api.description}
            </p>
          )}

          {/* Subtle stats bar */}
          <div className="mt-3 ml-14 flex items-center gap-4 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <Globe className="h-3 w-3" />
              {api.endpointCount} endpoint{api.endpointCount !== 1 ? "s" : ""}
            </span>
            {api.hasAuth && (
              <span className="flex items-center gap-1">
                <Shield className="h-3 w-3" />
                Auth
              </span>
            )}
            {api.hasRateLimit && (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Rate limit
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function RecentApisSkeleton() {
  return (
    <>
      {Array.from({ length: 4 }).map((_, i) => (
        <Card key={i} className="backdrop-blur-xl bg-card/80 border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <Skeleton className="h-10 w-10 rounded-lg flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-40" />
                <div className="flex gap-2">
                  <Skeleton className="h-5 w-16 rounded-md" />
                  <Skeleton className="h-5 w-20 rounded-md" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </>
  );
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-16 text-center"
    >
      <div className="rounded-full bg-destructive/10 p-4 mb-4">
        <AlertTriangle className="h-8 w-8 text-destructive" />
      </div>
      <h3 className="text-lg font-semibold mb-1">
        Erreur de chargement
      </h3>
      <p className="text-sm text-muted-foreground mb-4 max-w-sm">
        Impossible de charger les statistiques du tableau de bord.
        Vérifiez votre connexion et réessayez.
      </p>
      <Button onClick={onRetry} variant="outline" className="gap-2">
        <RefreshCw className="h-4 w-4" />
        Réessayer
      </Button>
    </motion.div>
  );
}

/* ────────────────────────────────────────────────
   Main Component
   ──────────────────────────────────────────────── */

export default function DashboardStats() {
  const {
    data: stats,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery<DashboardStats>({
    queryKey: ["dashboard-stats"],
    queryFn: fetchDashboardStats,
    refetchInterval: 30_000,
    staleTime: 15_000,
  });

  if (isError) {
    return <ErrorState onRetry={() => refetch()} />;
  }

  if (isLoading || !stats) {
    return (
      <div className="space-y-6">
        {/* Stat cards skeleton */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
        </div>
        {/* Middle section skeleton */}
        <MiddleSectionSkeleton />
        {/* Recent APIs skeleton */}
        <Card className="backdrop-blur-xl bg-card/80 border-border/50">
          <CardHeader>
            <Skeleton className="h-5 w-48" />
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <RecentApisSkeleton />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const completionRate =
    stats.totalApis > 0
      ? Math.round((stats.completedAnalyses / stats.totalApis) * 100)
      : 0;

  return (
    <motion.div
      className="space-y-6 lg:space-y-8"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* ── Top: Stat Cards ──────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        <StatCard
          title="Total APIs"
          value={stats.totalApis}
          icon={Database}
          accentColor="#3b82f6"
          subtext="APIs enregistrées"
        />
        <StatCard
          title="Analysées"
          value={stats.completedAnalyses}
          icon={CheckCircle2}
          accentColor="#10b981"
          subtext={`${completionRate}% du total`}
        />
        <StatCard
          title="En attente"
          value={stats.pendingAnalyses}
          icon={Clock}
          accentColor="#f59e0b"
          subtext="Analyse en cours"
        />
        <StatCard
          title="Échouées"
          value={stats.failedAnalyses}
          icon={AlertTriangle}
          accentColor="#ef4444"
          subtext="À vérifier"
        />
      </div>

      {/* ── Middle: Score + Categories ───────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
        <MaturityScoreCard score={stats.averageMaturity} />
        <CategoryBarChartCard distribution={stats.categoryDistribution} />
      </div>

      {/* ── Bottom: Recent APIs ──────────────── */}
      <motion.div variants={itemVariants}>
        <Card className="backdrop-blur-xl bg-card/80 border-border/50 hover:shadow-lg transition-shadow duration-300">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm font-medium">
                  APIs Récemment Analysées
                </CardTitle>
                <Badge variant="secondary" className="text-[10px]">
                  {stats.recentApis.length}
                </Badge>
              </div>
              {isFetching && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex items-center gap-1 text-[10px] text-muted-foreground"
                >
                  <RefreshCw className="h-3 w-3 animate-spin" />
                  Actualisation…
                </motion.div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {stats.recentApis.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="rounded-full bg-muted p-4 mb-3">
                  <Database className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">
                  Aucune API analysée pour le moment.
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Soumettez votre première API pour commencer.
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1 custom-scrollbar">
                <AnimatePresence mode="popLayout">
                  {stats.recentApis.map((api) => (
                    <RecentApiCard key={api.id} api={api} />
                  ))}
                </AnimatePresence>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Scrollbar style */}
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: hsl(var(--muted-foreground) / 0.25);
          border-radius: 9999px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: hsl(var(--muted-foreground) / 0.4);
        }
      `}</style>
    </motion.div>
  );
}
