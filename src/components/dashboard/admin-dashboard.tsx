"use client";

import { motion, type Variants } from "framer-motion";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
  PieChart,
  Pie,
} from "recharts";
import {
  Database,
  Users,
  Zap,
  Shield,
  Cloud,
  ArrowUpRight,
  TrendingUp,
  Activity,
  LayoutGrid,
  Clock,
  ChevronRight,
  CircleDot,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Cpu,
  Wifi,
  WifiOff,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";

/* ════════════════════════════════════════════════════════════════
   MOCK DATA
   ════════════════════════════════════════════════════════════════ */

const TOKEN_USAGE_DATA = [
  { day: "Lun", tokens: 1200 },
  { day: "Mar", tokens: 3400 },
  { day: "Mer", tokens: 2100 },
  { day: "Jeu", tokens: 4500 },
  { day: "Ven", tokens: 3800 },
  { day: "Sam", tokens: 5200 },
  { day: "Dim", tokens: 2900 },
];

const CATEGORY_COLORS: Record<string, string> = {
  AI: "#10b981",
  Payment: "#f59e0b",
  Data: "#06b6d4",
  Auth: "#8b5cf6",
  Communication: "#f97316",
  Media: "#ec4899",
  IoT: "#14b8a6",
  Social: "#84cc16",
};

const CATEGORY_DATA = [
  { name: "AI", count: 234, color: CATEGORY_COLORS.AI },
  { name: "Payment", count: 189, color: CATEGORY_COLORS.Payment },
  { name: "Data", count: 156, color: CATEGORY_COLORS.Data },
  { name: "Auth", count: 134, color: CATEGORY_COLORS.Auth },
  { name: "Communication", count: 98, color: CATEGORY_COLORS.Communication },
  { name: "Media", count: 87, color: CATEGORY_COLORS.Media },
  { name: "IoT", count: 56, color: CATEGORY_COLORS.IoT },
  { name: "Social", count: 43, color: CATEGORY_COLORS.Social },
];

const ACTIVITY_DATA = [
  {
    user: "Marie Dupont",
    action: "Analyse terminée",
    api: "Stripe API",
    date: "il y a 5min",
    status: "success" as const,
  },
  {
    user: "Jean Martin",
    action: "Soumission API",
    api: "OpenAI GPT",
    date: "il y a 12min",
    status: "pending" as const,
  },
  {
    user: "Sophie Bernard",
    action: "Appel endpoint",
    api: "Twilio SMS",
    date: "il y a 28min",
    status: "success" as const,
  },
  {
    user: "Luc Moreau",
    action: "Échec authentification",
    api: "Auth0 ID",
    date: "il y a 45min",
    status: "error" as const,
  },
  {
    user: "Claire Lefebvre",
    action: "Analyse terminée",
    api: "Firebase RTDB",
    date: "il y a 1h",
    status: "success" as const,
  },
  {
    user: "Pierre Durand",
    action: "Soumission API",
    api: "Spotify Web",
    date: "il y a 1h30",
    status: "pending" as const,
  },
  {
    user: "Emma Rousseau",
    action: "Appel endpoint",
    api: "SendGrid Mail",
    date: "il y a 2h",
    status: "success" as const,
  },
  {
    user: "Hugo Lambert",
    action: "Timeout requête",
    api: "AWS S3",
    date: "il y a 2h30",
    status: "error" as const,
  },
];

const TOP_USERS_DATA = [
  {
    name: "Marie Dupont",
    initials: "MD",
    apis: 47,
    tokens: "245K",
    tokensNum: 245,
    color: "#10b981",
  },
  {
    name: "Jean Martin",
    initials: "JM",
    apis: 38,
    tokens: "198K",
    tokensNum: 198,
    color: "#06b6d4",
  },
  {
    name: "Sophie Bernard",
    initials: "SB",
    apis: 34,
    tokens: "167K",
    tokensNum: 167,
    color: "#f59e0b",
  },
  {
    name: "Luc Moreau",
    initials: "LM",
    apis: 29,
    tokens: "143K",
    tokensNum: 143,
    color: "#8b5cf6",
  },
  {
    name: "Claire Lefebvre",
    initials: "CL",
    apis: 25,
    tokens: "128K",
    tokensNum: 128,
    color: "#ec4899",
  },
];

const HEALTH_DATA = [
  { label: "Réussies", value: 95.2, color: "#10b981", total: 806 },
  { label: "En Attente", value: 3.1, color: "#f59e0b", total: 26 },
  { label: "Échouées", value: 1.7, color: "#ef4444", total: 15 },
];

const IBM_SYNC_DATA = [
  {
    action: "Synchronisation comptes",
    status: "success" as const,
    time: "il y a 3min",
  },
  {
    action: "Import APIs Watson",
    status: "success" as const,
    time: "il y a 15min",
  },
  {
    action: "Mise à jour tokens IAM",
    status: "success" as const,
    time: "il y a 32min",
  },
  {
    action: "SyncCloud Object Storage",
    status: "pending" as const,
    time: "il y a 48min",
  },
  {
    action: "Vérification certificats",
    status: "error" as const,
    time: "il y a 1h",
  },
];

/* ════════════════════════════════════════════════════════════════
   ANIMATION VARIANTS — all initial/hidden states have opacity: 1
   ════════════════════════════════════════════════════════════════ */

const containerVariants: Variants = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05, delayChildren: 0.05 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 1, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.25, 0.46, 0.45, 0.94] },
  },
};

const scaleInVariants: Variants = {
  hidden: { opacity: 1, scale: 0.95 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] },
  },
};

/* ════════════════════════════════════════════════════════════════
   SUB-COMPONENTS
   ════════════════════════════════════════════════════════════════ */

function SectionHeader({
  title,
  icon: Icon,
  badge,
  action,
}: {
  title: string;
  icon: React.ElementType;
  badge?: string;
  action?: string;
}) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-emerald-500" />
        <h3 className="text-lg font-semibold">{title}</h3>
        {badge && (
          <Badge variant="secondary" className="text-[10px]">
            {badge}
          </Badge>
        )}
      </div>
      {action && (
        <Button
          variant="ghost"
          size="sm"
          className="text-xs text-muted-foreground gap-1 h-7"
        >
          {action}
          <ChevronRight className="h-3 w-3" />
        </Button>
      )}
    </div>
  );
}

function CardShell({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card
      className={`bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl p-5 hover:shadow-lg transition-shadow duration-300 ${className}`}
    >
      {children}
    </Card>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  trendUp,
  progress,
  progressValue,
  iconColor,
  statusContent,
}: {
  title: string;
  value: string;
  icon: React.ElementType;
  trend?: string;
  trendUp?: boolean;
  progress?: boolean;
  progressValue?: number;
  iconColor?: string;
  statusContent?: React.ReactNode;
}) {
  return (
    <motion.div variants={itemVariants}>
      <CardShell className="group relative overflow-hidden">
        <div className="flex items-start justify-between mb-3">
          <div
            className="flex items-center justify-center rounded-xl p-2.5 transition-transform duration-300 group-hover:scale-110"
            style={{ backgroundColor: `${iconColor || "#10b981"}15` }}
          >
            <Icon className="h-5 w-5" style={{ color: iconColor || "#10b981" }} />
          </div>
          {trend && (
            <div
              className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${
                trendUp
                  ? "text-emerald-600 bg-emerald-500/10"
                  : "text-red-600 bg-red-500/10"
              }`}
            >
              {trendUp ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <TrendingUp className="h-3 w-3 rotate-180" />
              )}
              {trend}
            </div>
          )}
        </div>
        <p className="text-xs font-medium text-muted-foreground mb-1">{title}</p>
        <p className="text-2xl sm:text-3xl font-bold tabular-nums tracking-tight">
          {value}
        </p>
        {progress && typeof progressValue === "number" && (
          <div className="mt-3 space-y-1.5">
            <Progress
              value={progressValue}
              className="h-2 [&>div]:bg-emerald-500"
            />
            <p className="text-[10px] text-muted-foreground">
              {progressValue.toFixed(0)}% du quota utilisé
            </p>
          </div>
        )}
        {statusContent}
      </CardShell>
    </motion.div>
  );
}

function ProgressRing({
  value,
  size = 64,
  strokeWidth = 5,
  color,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  color: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = (value / 100) * circumference;
  const offset = circumference - progress;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="-rotate-90"
    >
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
        initial={{ strokeDashoffset: circumference, opacity: 1 }}
        animate={{ strokeDashoffset: offset, opacity: 1 }}
        transition={{ duration: 1.2, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.4 }}
      />
    </svg>
  );
}

function StatusBadge({
  status,
}: {
  status: "success" | "pending" | "error";
}) {
  const config = {
    success: {
      label: "Succès",
      className:
        "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
      Icon: CheckCircle2,
    },
    pending: {
      label: "En cours",
      className: "bg-amber-500/10 text-amber-600 border-amber-500/20",
      Icon: AlertTriangle,
    },
    error: {
      label: "Échoué",
      className: "bg-red-500/10 text-red-600 border-red-500/20",
      Icon: XCircle,
    },
  };
  const c = config[status];
  return (
    <Badge
      variant="outline"
      className={`text-[10px] px-2 py-0 gap-1 ${c.className}`}
    >
      <c.Icon className="h-2.5 w-2.5" />
      {c.label}
    </Badge>
  );
}

/* ════════════════════════════════════════════════════════════════
   CUSTOM TOOLTIP FOR CHARTS
   ════════════════════════════════════════════════════════════════ */

const tooltipStyle: React.CSSProperties = {
  backgroundColor: "hsl(var(--card))",
  border: "1px solid hsl(var(--border))",
  borderRadius: "8px",
  fontSize: "12px",
  color: "hsl(var(--foreground))",
  boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
};

/* ════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ════════════════════════════════════════════════════════════════ */

export default function AdminDashboard() {
  return (
    <motion.div
      className="space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* ══════════════════════════════════════════════════════════
          SECTION 1 — PAGE HEADER
          ══════════════════════════════════════════════════════════ */}
      <motion.div variants={itemVariants}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3 mb-1">
            <div className="flex items-center justify-center rounded-xl p-2.5 bg-emerald-500/10">
              <Shield className="h-6 w-6 text-emerald-500" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Tableau de Bord Admin
              </h1>
              <p className="text-sm text-muted-foreground">
                Vue d&apos;ensemble de la plateforme API Vault Pro
              </p>
            </div>
          </div>
          <Badge
            variant="outline"
            className="self-start sm:self-auto border-emerald-500/30 bg-emerald-500/5 text-emerald-600 text-xs gap-1.5 px-3 py-1.5"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Propulsé par Luymas AI
          </Badge>
        </div>
      </motion.div>

      {/* ══════════════════════════════════════════════════════════
          SECTION 2 — TOP STATS ROW (4 cards)
          ══════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="APIs Totales"
          value="847"
          icon={Database}
          trend="+12% ce mois"
          trendUp
          iconColor="#10b981"
        />
        <StatCard
          title="Utilisateurs Actifs"
          value="2 341"
          icon={Users}
          trend="+8% ce mois"
          trendUp
          iconColor="#06b6d4"
        />
        <StatCard
          title="Tokens Consommés"
          value="1.2M / 10M"
          icon={Zap}
          progress
          progressValue={12}
          iconColor="#f59e0b"
        />
        <StatCard
          title="Connexion IBM"
          value="Connecté"
          icon={Cloud}
          iconColor="#10b981"
          statusContent={
            <div className="mt-3 flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              </span>
              <span className="text-[11px] text-emerald-600 font-medium">
                IBM Cloud Private actif
              </span>
            </div>
          }
        />
      </div>

      {/* ══════════════════════════════════════════════════════════
          SECTION 3 — TOKEN USAGE CHART + IBM STATUS (side by side)
          ══════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* LEFT: Token Usage Bar Chart (2/3) */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <CardShell>
            <SectionHeader
              title="Consommation de Tokens"
              icon={Zap}
              badge="7 jours"
              action="Voir tout"
            />
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={TOKEN_USAGE_DATA}
                  margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="emeraldGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor="#10b981" stopOpacity={1} />
                      <stop
                        offset="100%"
                        stopColor="#10b981"
                        stopOpacity={0.5}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="hsl(var(--border) / 0.4)"
                  />
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <RechartsTooltip
                    contentStyle={tooltipStyle}
                    cursor={{ fill: "hsl(var(--muted) / 0.2)" }}
                    formatter={(value: number) => [
                      `${value.toLocaleString("fr-FR")} tokens`,
                      "Consommation",
                    ]}
                  />
                  <Bar
                    dataKey="tokens"
                    radius={[6, 6, 0, 0]}
                    barSize={32}
                    fill="url(#emeraldGradient)"
                  >
                    {TOKEN_USAGE_DATA.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill="#10b981"
                        opacity={0.7 + (index / TOKEN_USAGE_DATA.length) * 0.3}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardShell>
        </motion.div>

        {/* RIGHT: IBM Cloud Private Status Card (1/3) */}
        <motion.div variants={itemVariants}>
          <CardShell className="h-full flex flex-col">
            <div className="flex items-center gap-2 mb-5">
              <Cloud className="h-4 w-4 text-emerald-500" />
              <h3 className="text-lg font-semibold">IBM Cloud Private</h3>
            </div>

            <div className="flex-1 space-y-5">
              {/* Connection Status */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
                  </span>
                  <span className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                    Connecté
                  </span>
                </div>
                <Wifi className="h-4 w-4 text-emerald-500" />
              </div>

              {/* Accounts Synced */}
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                  Comptes synchronisés
                </p>
                <p className="text-xl font-bold tabular-nums">12 / 15</p>
                <Progress
                  value={80}
                  className="h-1.5 [&>div]:bg-emerald-500"
                />
              </div>

              {/* Last Sync */}
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                  Dernière synchronisation
                </p>
                <div className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                  <p className="text-sm font-medium">il y a 3 minutes</p>
                </div>
              </div>

              {/* Sync Health */}
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                  Santé de la synchronisation
                </p>
                <div className="flex items-center gap-2">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div
                        key={i}
                        className="h-2 w-6 rounded-full"
                        style={{
                          backgroundColor:
                            i <= 4
                              ? "#10b981"
                              : "hsl(var(--muted) / 0.3)",
                        }}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-medium text-emerald-600">
                    4/5
                  </span>
                </div>
              </div>

              <Separator />

              {/* CTA */}
              <Button
                variant="outline"
                className="w-full gap-2 text-sm border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/5 hover:text-emerald-700"
              >
                Voir IBM Cloud
                <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </div>
          </CardShell>
        </motion.div>
      </div>

      {/* ══════════════════════════════════════════════════════════
          SECTION 4 — CATEGORY DISTRIBUTION (Pie chart)
          ══════════════════════════════════════════════════════════ */}
      <motion.div variants={itemVariants}>
        <CardShell>
          <SectionHeader
            title="Distribution par Catégorie"
            icon={LayoutGrid}
            badge={`${CATEGORY_DATA.length} catégories`}
            action="Voir tout"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            {/* Donut Chart */}
            <div className="flex items-center justify-center h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={CATEGORY_DATA}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="count"
                    stroke="none"
                  >
                    {CATEGORY_DATA.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip
                    contentStyle={tooltipStyle}
                    formatter={(value: number, name: string) => [
                      `${value} APIs`,
                      name,
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Category Badges */}
            <div className="grid grid-cols-2 gap-2">
              {CATEGORY_DATA.map((cat) => (
                <div
                  key={cat.name}
                  className="flex items-center gap-2.5 text-xs px-3 py-2.5 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer"
                >
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="truncate text-muted-foreground font-medium">
                    {cat.name}
                  </span>
                  <span className="ml-auto font-bold tabular-nums">
                    {cat.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </CardShell>
      </motion.div>

      {/* ══════════════════════════════════════════════════════════
          SECTION 5 — ACTIVITY TABLE
          ══════════════════════════════════════════════════════════ */}
      <motion.div variants={itemVariants}>
        <CardShell>
          <SectionHeader
            title="Activité Récente"
            icon={Activity}
            badge={`${ACTIVITY_DATA.length} entrées`}
            action="Voir tout"
          />
          <div className="max-h-[340px] overflow-y-auto rounded-lg custom-scrollbar">
            <div className="min-w-[600px]">
              {/* Table Header */}
              <div className="grid grid-cols-[1.2fr_1fr_1fr_0.8fr_0.8fr] gap-3 px-3 py-2 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider border-b border-border/50">
                <span>Utilisateur</span>
                <span>Action</span>
                <span>API</span>
                <span>Date</span>
                <span className="text-right">Statut</span>
              </div>
              {/* Table Rows */}
              {ACTIVITY_DATA.map((row, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 1, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    delay: 0.3 + index * 0.04,
                    ease: [0.25, 0.46, 0.45, 0.94],
                  }}
                  className={`grid grid-cols-[1.2fr_1fr_1fr_0.8fr_0.8fr] gap-3 px-3 py-2.5 text-sm items-center border-b border-border/30 last:border-b-0 ${
                    index % 2 === 0 ? "bg-muted/20" : ""
                  } hover:bg-muted/40 transition-colors`}
                >
                  <span className="font-medium truncate">{row.user}</span>
                  <span className="text-muted-foreground truncate">
                    {row.action}
                  </span>
                  <span className="truncate">
                    <Badge
                      variant="outline"
                      className="text-[10px] font-normal"
                    >
                      {row.api}
                    </Badge>
                  </span>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {row.date}
                  </span>
                  <div className="flex justify-end">
                    <StatusBadge status={row.status} />
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </CardShell>
      </motion.div>

      {/* ══════════════════════════════════════════════════════════
          SECTION 6 — TOP USERS (horizontal scroll cards)
          ══════════════════════════════════════════════════════════ */}
      <motion.div variants={itemVariants}>
        <SectionHeader
          title="Top Utilisateurs"
          icon={Users}
          badge="5"
          action="Voir tout"
        />
        <div className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory custom-scrollbar">
          {TOP_USERS_DATA.map((user, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 1, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: 0.4 + index * 0.08,
                ease: [0.25, 0.46, 0.45, 0.94],
              }}
              whileHover={{ scale: 1.03, y: -2 }}
              className="snap-start flex-shrink-0 w-[180px]"
            >
              <CardShell className="h-full cursor-pointer">
                <div className="flex flex-col items-center text-center gap-3">
                  {/* Avatar */}
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm ring-2 ring-white/10"
                    style={{ backgroundColor: user.color }}
                  >
                    {user.initials}
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold truncate w-full">
                      {user.name}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {user.apis} APIs
                    </p>
                  </div>
                  <div className="w-full space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                      <span>Tokens</span>
                      <span className="font-medium text-foreground">
                        {user.tokens}
                      </span>
                    </div>
                    <Progress
                      value={(user.tokensNum / 245) * 100}
                      className="h-1.5 [&>div]:bg-emerald-500"
                    />
                  </div>
                </div>
              </CardShell>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* ══════════════════════════════════════════════════════════
          SECTION 7 — API HEALTH OVERVIEW (3 progress ring cards)
          ══════════════════════════════════════════════════════════ */}
      <motion.div variants={itemVariants}>
        <SectionHeader
          title="Santé des APIs"
          icon={Shield}
          action="Voir tout"
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {HEALTH_DATA.map((metric, index) => (
            <motion.div
              key={index}
              variants={scaleInVariants}
              initial={{ opacity: 1, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                delay: 0.5 + index * 0.1,
                ease: [0.25, 0.46, 0.45, 0.94],
              }}
            >
              <CardShell className="group">
                <div className="flex items-center gap-4">
                  <div className="relative flex items-center justify-center flex-shrink-0">
                    <ProgressRing value={metric.value} color={metric.color} />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <motion.span
                        className="text-sm font-bold tabular-nums"
                        style={{ color: metric.color }}
                        initial={{ opacity: 1 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 1 }}
                      >
                        {metric.value}%
                      </motion.span>
                    </div>
                  </div>
                  <div className="space-y-1 flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {metric.label}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {metric.total} analyses
                    </p>
                    <div
                      className="h-1.5 w-full rounded-full mt-2 overflow-hidden"
                      style={{ backgroundColor: `${metric.color}15` }}
                    >
                      <motion.div
                        className="h-full rounded-full"
                        style={{ backgroundColor: metric.color }}
                        initial={{ width: 0, opacity: 1 }}
                        animate={{
                          width: `${metric.value}%`,
                          opacity: 1,
                        }}
                        transition={{
                          duration: 1.2,
                          ease: [0.25, 0.46, 0.45, 0.94],
                          delay: 0.5,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </CardShell>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* ══════════════════════════════════════════════════════════
          SECTION 8 — IBM SYNC STATUS
          ══════════════════════════════════════════════════════════ */}
      <motion.div variants={itemVariants}>
        <CardShell>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4 text-emerald-500" />
              <h3 className="text-lg font-semibold">
                Statut de Synchronisation IBM
              </h3>
              <Badge variant="secondary" className="text-[10px]">
                Récentes
              </Badge>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-muted-foreground gap-1 h-7"
            >
              Historique
              <ChevronRight className="h-3 w-3" />
            </Button>
          </div>

          <div className="overflow-x-auto custom-scrollbar">
            <div className="min-w-[480px]">
              {/* Table Header */}
              <div className="grid grid-cols-[1.5fr_0.8fr_0.7fr] gap-3 px-3 py-2 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider border-b border-border/50">
                <span>Action</span>
                <span className="text-center">Statut</span>
                <span className="text-right">Heure</span>
              </div>
              {/* Table Rows */}
              {IBM_SYNC_DATA.map((row, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 1, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    delay: 0.6 + index * 0.05,
                    ease: [0.25, 0.46, 0.45, 0.94],
                  }}
                  className={`grid grid-cols-[1.5fr_0.8fr_0.7fr] gap-3 px-3 py-3 text-sm items-center border-b border-border/30 last:border-b-0 ${
                    index % 2 === 0 ? "bg-muted/20" : ""
                  } hover:bg-muted/40 transition-colors`}
                >
                  <div className="flex items-center gap-2">
                    <Cpu className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                    <span className="font-medium truncate">{row.action}</span>
                  </div>
                  <div className="flex justify-center">
                    <StatusBadge status={row.status} />
                  </div>
                  <div className="flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span className="whitespace-nowrap">{row.time}</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Summary footer */}
          <div className="flex items-center justify-between mt-4 pt-3 border-t border-border/50">
            <p className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground">3</span> réussies,{" "}
              <span className="font-medium text-foreground">1</span> en cours,{" "}
              <span className="font-medium text-foreground">1</span> échouée
            </p>
            <Button
              variant="outline"
              size="sm"
              className="text-xs gap-1.5 h-7 border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/5 hover:text-emerald-700"
            >
              <RefreshCw className="h-3 w-3" />
              Forcer la synchronisation
            </Button>
          </div>
        </CardShell>
      </motion.div>

      {/* Custom Scrollbar Styles */}
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
          height: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: hsl(var(--muted-foreground) / 0.2);
          border-radius: 9999px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: hsl(var(--muted-foreground) / 0.35);
        }
      `}</style>
    </motion.div>
  );
}
