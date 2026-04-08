"use client";

import { useCallback, useEffect, useState } from "react";
import { motion, type Variants } from "framer-motion";
import {
  Cloud,
  Shield,
  ShieldCheck,
  RefreshCw,
  Link,
  Unlink,
  Settings,
  Activity,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

/* ────────────────────────────────────────────────
   Types
   ──────────────────────────────────────────────── */

interface IbmConfigStatus {
  configured: boolean;
  mode: "ibm" | "standalone" | "hybrid";
  host: string;
  missingVars: string[] | null;
}

interface IbmUserConnection {
  connected: boolean;
  ibmAccountId: string | null;
  syncedAt: string | null;
}

interface IbmHealth {
  connected: boolean;
  latencyMs: number;
  version?: string;
  error?: string;
}

interface IbmStatusData {
  config: IbmConfigStatus;
  userConnection: IbmUserConnection | null;
  health: IbmHealth | null;
}

interface IbmAccount {
  id: string;
  name: string;
  description?: string;
  baseUrl?: string;
  category?: string;
  status?: string;
  createdAt?: string;
  tags?: { id: string; name: string }[];
  _count?: { favorites: number };
}

interface SyncLogEntry {
  id: string;
  action: string;
  status: string;
  details?: string;
  createdAt: string;
}

/* ────────────────────────────────────────────────
   Animation Variants
   ──────────────────────────────────────────────── */

const containerVariants: Variants = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 1, y: 0 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] as const },
  },
};

/* ────────────────────────────────────────────────
   Helpers
   ──────────────────────────────────────────────── */

function modeBadge(mode: "ibm" | "standalone" | "hybrid") {
  switch (mode) {
    case "ibm":
      return (
        <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 hover:bg-emerald-500/15">
          <ShieldCheck className="h-3 w-3 mr-1" />
          IBM
        </Badge>
      );
    case "hybrid":
      return (
        <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20 hover:bg-amber-500/15">
          <Shield className="h-3 w-3 mr-1" />
          Hybride
        </Badge>
      );
    default:
      return (
        <Badge variant="secondary">
          <Shield className="h-3 w-3 mr-1" />
          Standalone
        </Badge>
      );
  }
}

function formatDate(iso: string | null): string {
  if (!iso) return "Jamais";
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function actionLabel(action: string): string {
  switch (action) {
    case "connect":
      return "Connexion";
    case "disconnect":
      return "Déconnexion";
    case "sync_accounts":
      return "Sync Comptes";
    case "import_api":
      return "Import API";
    default:
      return action;
  }
}

function syncStatusBadge(status: string) {
  switch (status) {
    case "success":
      return (
        <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px] px-2 py-0">
          <CheckCircle2 className="h-2.5 w-2.5 mr-1" />
          Succès
        </Badge>
      );
    case "error":
      return (
        <Badge className="bg-red-500/10 text-red-600 border-red-500/20 text-[10px] px-2 py-0">
          <XCircle className="h-2.5 w-2.5 mr-1" />
          Erreur
        </Badge>
      );
    default:
      return (
        <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20 text-[10px] px-2 py-0">
          <Clock className="h-2.5 w-2.5 mr-1" />
          En attente
        </Badge>
      );
  }
}

/* ────────────────────────────────────────────────
   Sub-components
   ──────────────────────────────────────────────── */

function SectionHeader({
  title,
  icon: Icon,
  badge,
}: {
  title: string;
  icon: React.ElementType;
  badge?: string;
}) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <div className="flex items-center justify-center rounded-lg p-1.5 bg-emerald-500/10">
        <Icon className="h-4 w-4 text-emerald-500" />
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      {badge && (
        <Badge variant="secondary" className="text-[10px]">
          {badge}
        </Badge>
      )}
    </div>
  );
}

/* ── Skeleton Loaders ──────────────────────────── */

function AccountsGridSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <Card
          key={i}
          className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl p-5"
        >
          <Skeleton className="h-5 w-3/4 mb-3" />
          <Skeleton className="h-3 w-1/2 mb-2" />
          <Skeleton className="h-6 w-20" />
        </Card>
      ))}
    </div>
  );
}

function SyncHistorySkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="grid grid-cols-[1fr_0.8fr_1fr_0.8fr] gap-3 px-3 py-2.5 items-center"
        >
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-20 ml-auto" />
        </div>
      ))}
    </div>
  );
}

/* ────────────────────────────────────────────────
   Main Component
   ──────────────────────────────────────────────── */

export default function IbmCloudPanel() {
  // ── State ───────────────────────────────────────
  const [statusData, setStatusData] = useState<IbmStatusData | null>(null);
  const [accounts, setAccounts] = useState<IbmAccount[]>([]);
  const [syncLogs, setSyncLogs] = useState<SyncLogEntry[]>([]);
  const [isLoadingStatus, setIsLoadingStatus] = useState(true);
  const [isLoadingAccounts, setIsLoadingAccounts] = useState(false);
  const [isLoadingSyncLogs, setIsLoadingSyncLogs] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Connection form state
  const [formHost, setFormHost] = useState("");
  const [formPort, setFormPort] = useState("8443");
  const [formClientId, setFormClientId] = useState("");
  const [formClientSecret, setFormClientSecret] = useState("");

  // Derived booleans
  const isConnected = statusData?.userConnection?.connected ?? false;
  const ibmMode = statusData?.config.mode ?? "standalone";
  const health = statusData?.health ?? null;
  const accountId = statusData?.userConnection?.ibmAccountId ?? null;
  const syncedAt = statusData?.userConnection?.syncedAt ?? null;

  // ── Fetch IBM status ────────────────────────────
  const fetchStatus = useCallback(async () => {
    setIsLoadingStatus(true);
    setError(null);
    try {
      const res = await fetch("/api/ibm");
      if (!res.ok) throw new Error("Erreur lors du chargement du statut");
      const json = await res.json();
      if (json.success) {
        setStatusData(json.data);
      } else {
        setError(json.error || "Erreur inconnue");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur réseau");
    } finally {
      setIsLoadingStatus(false);
    }
  }, []);

  // ── Fetch IBM accounts ──────────────────────────
  const fetchAccounts = useCallback(async () => {
    setIsLoadingAccounts(true);
    try {
      const res = await fetch("/api/ibm/accounts?nocache=true");
      if (!res.ok) {
        // If 400/401, just show empty — user might not be connected
        setAccounts([]);
        return;
      }
      const json = await res.json();
      if (json.success && json.data?.accounts) {
        setAccounts(json.data.accounts);
      }
    } catch {
      setAccounts([]);
    } finally {
      setIsLoadingAccounts(false);
    }
  }, []);

  // ── Fetch sync logs ─────────────────────────────
  const fetchSyncLogs = useCallback(async () => {
    setIsLoadingSyncLogs(true);
    try {
      const res = await fetch("/api/ibm/logs");
      if (!res.ok) {
        // No dedicated route yet — show empty
        setSyncLogs([]);
        return;
      }
      const json = await res.json();
      if (json.success && json.data?.logs) {
        setSyncLogs(json.data.logs.slice(0, 10));
      }
    } catch {
      setSyncLogs([]);
    } finally {
      setIsLoadingSyncLogs(false);
    }
  }, []);

  // ── Initial load ────────────────────────────────
  useEffect(() => {
    fetchStatus();
    fetchSyncLogs();
  }, [fetchStatus, fetchSyncLogs]);

  // Auto-fetch accounts when connected
  useEffect(() => {
    if (isConnected) {
      fetchAccounts();
    }
  }, [isConnected, fetchAccounts]);

  // ── Connect action ──────────────────────────────
  const handleConnect = async () => {
    setIsConnecting(true);
    setError(null);
    try {
      const res = await fetch("/api/ibm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          host: formHost,
          port: parseInt(formPort, 10) || 8443,
          clientId: formClientId,
          clientSecret: formClientSecret,
        }),
      });
      const json = await res.json();
      if (json.success) {
        await fetchStatus();
      } else {
        setError(json.error || "Échec de la connexion");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur réseau");
    } finally {
      setIsConnecting(false);
    }
  };

  // ── Disconnect action ───────────────────────────
  const handleDisconnect = async () => {
    setError(null);
    try {
      const res = await fetch("/api/ibm", { method: "DELETE" });
      const json = await res.json();
      if (json.success) {
        setStatusData(null);
        setAccounts([]);
        await fetchStatus();
      } else {
        setError(json.error || "Échec de la déconnexion");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur réseau");
    }
  };

  // ── Sync action ─────────────────────────────────
  const handleSync = async () => {
    setIsSyncing(true);
    setError(null);
    try {
      await fetchAccounts();
      await fetchSyncLogs();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de synchronisation");
    } finally {
      setIsSyncing(false);
    }
  };

  /* ────────────────────────────────────────────────
     Render
     ──────────────────────────────────────────────── */

  return (
    <motion.div
      className="space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* ── Page Header ─────────────────────── */}
      <motion.div variants={itemVariants}>
        <div className="flex items-center gap-3 mb-1">
          <div className="flex items-center justify-center rounded-xl p-2 bg-emerald-500/10">
            <Cloud className="h-5 w-5 text-emerald-500" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              IBM Cloud Private
            </h1>
            <p className="text-sm text-muted-foreground">
              Gestion de la connexion et synchronisation avec IBM Cloud Private
            </p>
          </div>
          {statusData && modeBadge(ibmMode)}
        </div>
      </motion.div>

      {/* ── Global Error ────────────────────── */}
      {error && (
        <motion.div variants={itemVariants}>
          <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 text-sm">
            <XCircle className="h-5 w-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        </motion.div>
      )}

      {/* ──────────────────────────────────────────────
          Section 1: Connection Status Card
          ────────────────────────────────────────────── */}
      <motion.div variants={itemVariants}>
        <Card className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl overflow-hidden">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Link className="h-4 w-4 text-emerald-500" />
              <CardTitle>Statut de Connexion</CardTitle>
            </div>
            <CardDescription>
              Configurez et gérez la connexion à votre instance IBM Cloud Private
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingStatus ? (
              /* Loading skeleton */
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <Skeleton className="h-6 w-28" />
                </div>
                <Skeleton className="h-4 w-full max-w-md" />
                <Skeleton className="h-4 w-64" />
                <div className="flex gap-3 mt-4">
                  <Skeleton className="h-10 w-32" />
                  <Skeleton className="h-10 w-32" />
                </div>
              </div>
            ) : !isConnected ? (
              /* ── Not Connected: Connection Form ── */
              <div className="space-y-5">
                {/* Status indicator */}
                <div className="flex items-center gap-3 mb-2">
                  <div className="flex items-center justify-center h-9 w-9 rounded-full bg-amber-500/10">
                    <Shield className="h-4 w-4 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-amber-600">
                      Non connecté
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {ibmMode === "standalone"
                        ? "Mode standalone — aucune configuration IBM détectée"
                        : ibmMode === "hybrid"
                          ? "Mode hybride — configuration partielle"
                          : "IBM détecté mais non encore connecté"}
                    </p>
                  </div>
                </div>

                {/* Missing vars warning */}
                {statusData?.config.missingVars &&
                  statusData.config.missingVars.length > 0 && (
                    <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-600 text-xs">
                      <Settings className="h-3.5 w-3.5 flex-shrink-0" />
                      <span>
                        Variables manquantes :{" "}
                        {statusData.config.missingVars.join(", ")}
                      </span>
                    </div>
                  )}

                <Separator />

                {/* Connection form */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="ibm-host" className="text-xs font-medium">
                      IBM Host
                    </Label>
                    <Input
                      id="ibm-host"
                      placeholder="ibm-cloud.example.com"
                      value={formHost}
                      onChange={(e) => setFormHost(e.target.value)}
                      className="h-9"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ibm-port" className="text-xs font-medium">
                      Port
                    </Label>
                    <Input
                      id="ibm-port"
                      type="number"
                      placeholder="8443"
                      value={formPort}
                      onChange={(e) => setFormPort(e.target.value)}
                      className="h-9"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ibm-client-id" className="text-xs font-medium">
                      Client ID
                    </Label>
                    <Input
                      id="ibm-client-id"
                      placeholder="ibm-client-id"
                      value={formClientId}
                      onChange={(e) => setFormClientId(e.target.value)}
                      className="h-9"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="ibm-client-secret"
                      className="text-xs font-medium"
                    >
                      Client Secret
                    </Label>
                    <Input
                      id="ibm-client-secret"
                      type="password"
                      placeholder="••••••••"
                      value={formClientSecret}
                      onChange={(e) => setFormClientSecret(e.target.value)}
                      className="h-9"
                    />
                  </div>
                </div>

                {/* Info text */}
                <p className="text-xs text-muted-foreground leading-relaxed">
                  La connexion utilise le flux OAuth2 Client Credentials. Vos
                  identifiants sont stockés de manière sécurisée et chiffrée côté
                  serveur. Les tokens sont automatiquement rafraîchis lorsque
                  nécessaire.
                </p>

                {/* Connect button */}
                <Button
                  onClick={handleConnect}
                  disabled={isConnecting}
                  className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-500/25 hover:from-emerald-500 hover:to-teal-500 transition-all"
                >
                  {isConnecting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Connexion en cours...
                    </>
                  ) : (
                    <>
                      <Link className="h-4 w-4 mr-2" />
                      Connecter
                    </>
                  )}
                </Button>
              </div>
            ) : (
              /* ── Connected: Status Display ── */
              <div className="space-y-5">
                {/* Connected badge + info */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center h-9 w-9 rounded-full bg-emerald-500/10">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge className="bg-emerald-500/15 text-emerald-600 border-emerald-500/25 hover:bg-emerald-500/20">
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          Connecté
                        </Badge>
                        {health?.connected && (
                          <span className="text-xs text-muted-foreground">
                            {health.latencyMs}ms
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        IBM Cloud Private v{health?.version ?? "3.2.x"}
                      </p>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Connection details grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Account ID */}
                  <div className="space-y-1">
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                      Compte IBM
                    </p>
                    <p className="text-sm font-mono truncate">
                      {accountId ?? "N/A"}
                    </p>
                  </div>
                  {/* Host */}
                  <div className="space-y-1">
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                      Hôte
                    </p>
                    <p className="text-sm truncate">
                      {statusData?.config.host ?? "N/A"}
                    </p>
                  </div>
                  {/* Last sync */}
                  <div className="space-y-1">
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                      Dernière synchronisation
                    </p>
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3 w-3 text-muted-foreground" />
                      <p className="text-sm">{formatDate(syncedAt)}</p>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Action buttons */}
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    onClick={handleSync}
                    disabled={isSyncing}
                    className="border-border/50 hover:bg-muted/50"
                  >
                    {isSyncing ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Synchronisation...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Synchroniser
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleDisconnect}
                    className="border-red-500/30 text-red-600 hover:bg-red-500/10 hover:text-red-700 hover:border-red-500/50 transition-colors"
                  >
                    <Unlink className="h-4 w-4 mr-2" />
                    Déconnecter
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* ──────────────────────────────────────────────
          Section 2: IBM Accounts Grid
          ────────────────────────────────────────────── */}
      <motion.div variants={itemVariants}>
        <SectionHeader
          title="Comptes IBM"
          icon={ShieldCheck}
          badge={`${accounts.length} compte${accounts.length !== 1 ? "s" : ""}`}
        />

        {!isConnected ? (
          /* Not connected: prompt */
          <Card className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl p-8">
            <div className="flex flex-col items-center justify-center text-center gap-3">
              <div className="flex items-center justify-center h-12 w-12 rounded-full bg-muted/50">
                <Shield className="h-6 w-6 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Connexion requise
                </p>
                <p className="text-xs text-muted-foreground/70 mt-1">
                  Connectez-vous à IBM Cloud Private pour voir vos comptes
                </p>
              </div>
            </div>
          </Card>
        ) : isLoadingAccounts ? (
          <AccountsGridSkeleton />
        ) : accounts.length === 0 ? (
          /* Empty state */
          <Card className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl p-8">
            <div className="flex flex-col items-center justify-center text-center gap-3">
              <div className="flex items-center justify-center h-12 w-12 rounded-full bg-muted/50">
                <Cloud className="h-6 w-6 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Aucun compte trouvé
                </p>
                <p className="text-xs text-muted-foreground/70 mt-1">
                  Aucun compte IBM n&apos;a été synchronisé. Cliquez sur
                  &quot;Synchroniser&quot; pour importer vos comptes.
                </p>
              </div>
            </div>
          </Card>
        ) : (
          /* Accounts grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {accounts.map((account, index) => (
              <motion.div
                key={account.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: 0.1 + index * 0.05,
                  duration: 0.35,
                  ease: [0.25, 0.46, 0.45, 0.94],
                }}
                whileHover={{ y: -2, transition: { duration: 0.2 } }}
              >
                <Card className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl p-5 hover:shadow-lg transition-shadow duration-300 cursor-default h-full">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-emerald-500/10">
                        <Shield className="h-4 w-4 text-emerald-500" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">
                          {account.name}
                        </p>
                        <p className="text-[10px] text-muted-foreground font-mono truncate">
                          {account.id}
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant="outline"
                      className="text-[10px] bg-emerald-500/10 text-emerald-600 border-emerald-500/20 flex-shrink-0"
                    >
                      <CheckCircle2 className="h-2.5 w-2.5 mr-1" />
                      Actif
                    </Badge>
                  </div>
                  {account.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
                      {account.description}
                    </p>
                  )}
                  {account.category && (
                    <Badge variant="secondary" className="text-[10px]">
                      {account.category}
                    </Badge>
                  )}
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {/* ──────────────────────────────────────────────
          Section 3: Sync History
          ────────────────────────────────────────────── */}
      <motion.div variants={itemVariants}>
        <Card className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl overflow-hidden">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-500" />
              <CardTitle>Historique de Synchronisation</CardTitle>
            </div>
            <CardDescription>
              Dernières opérations de synchronisation avec IBM Cloud Private
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingSyncLogs ? (
              <SyncHistorySkeleton />
            ) : syncLogs.length === 0 ? (
              /* Empty state */
              <div className="flex flex-col items-center justify-center py-8 text-center gap-2">
                <Clock className="h-8 w-8 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">
                  Aucune opération de synchronisation enregistrée
                </p>
                <p className="text-xs text-muted-foreground/60">
                  Les opérations de connexion et synchronisation apparaîtront ici
                </p>
              </div>
            ) : (
              /* Sync history table */
              <div className="max-h-[400px] overflow-y-auto rounded-lg custom-scrollbar">
                <div className="min-w-[500px]">
                  {/* Table header */}
                  <div className="grid grid-cols-[1fr_0.8fr_1fr_0.8fr] gap-3 px-3 py-2 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider border-b border-border/50">
                    <span>Action</span>
                    <span>Statut</span>
                    <span>Détails</span>
                    <span className="text-right">Date</span>
                  </div>
                  {/* Table rows */}
                  {syncLogs.map((log, index) => (
                    <motion.div
                      key={log.id}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.15 + index * 0.03 }}
                      className={`grid grid-cols-[1fr_0.8fr_1fr_0.8fr] gap-3 px-3 py-2.5 text-sm items-center border-b border-border/30 last:border-b-0 ${
                        index % 2 === 0 ? "bg-muted/20" : ""
                      } hover:bg-muted/40 transition-colors`}
                    >
                      <span className="font-medium text-sm">
                        {actionLabel(log.action)}
                      </span>
                      <div>{syncStatusBadge(log.status)}</div>
                      <span className="text-xs text-muted-foreground truncate">
                        {log.details || "—"}
                      </span>
                      <span className="text-xs text-muted-foreground whitespace-nowrap text-right">
                        {formatDate(log.createdAt)}
                      </span>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* ──────────────────────────────────────────────
          Section 4: Configuration Info
          ────────────────────────────────────────────── */}
      <motion.div variants={itemVariants}>
        <Card className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl overflow-hidden">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-emerald-500" />
              <CardTitle>Configuration</CardTitle>
            </div>
            <CardDescription>
              Informations sur l&apos;environnement et les fonctionnalités IBM Cloud
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Environment mode */}
              <div className="flex items-center justify-between py-2">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Mode d&apos;environnement</span>
                </div>
                <div className="flex items-center gap-2">
                  {modeBadge(ibmMode)}
                  <span className="text-xs text-muted-foreground">
                    {ibmMode === "standalone"
                      ? "Fonctionnement autonome, sans IBM"
                      : ibmMode === "hybrid"
                        ? "Config partielle — certaines variables sont manquantes"
                        : "Mode complet avec IBM Cloud Private"}
                  </span>
                </div>
              </div>

              <Separator />

              {/* API base URL */}
              <div className="flex items-center justify-between py-2">
                <div className="flex items-center gap-2">
                  <Cloud className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">URL de base API</span>
                </div>
                <code className="text-xs font-mono bg-muted/50 px-2.5 py-1 rounded-md text-muted-foreground max-w-xs truncate">
                  {statusData?.config.host
                    ? `https://${statusData.config.host}:8443/idmgmt/identity/api/v1`
                    : "Non configuré"}
                </code>
              </div>

              <Separator />

              {/* Feature flags */}
              <div className="py-2">
                <div className="flex items-center gap-2 mb-3">
                  <Settings className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Fonctionnalités</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* Feature: OAuth2 Auth */}
                  <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-muted/30">
                    <div className="flex items-center justify-center h-7 w-7 rounded-md bg-emerald-500/10 flex-shrink-0">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium">Authentification OAuth2</p>
                      <p className="text-[10px] text-muted-foreground">
                        Client Credentials avec refresh automatique
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className={`text-[9px] ml-auto flex-shrink-0 ${
                        ibmMode !== "standalone"
                          ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {ibmMode !== "standalone" ? "Actif" : "Inactif"}
                    </Badge>
                  </div>

                  {/* Feature: Account Sync */}
                  <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-muted/30">
                    <div className="flex items-center justify-center h-7 w-7 rounded-md bg-emerald-500/10 flex-shrink-0">
                      <RefreshCw className="h-3.5 w-3.5 text-emerald-500" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium">Synchronisation</p>
                      <p className="text-[10px] text-muted-foreground">
                        Import des comptes IBM dans la bibliothèque
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className={`text-[9px] ml-auto flex-shrink-0 ${
                        isConnected
                          ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {isConnected ? "Actif" : "Inactif"}
                    </Badge>
                  </div>

                  {/* Feature: Health Check */}
                  <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-muted/30">
                    <div className="flex items-center justify-center h-7 w-7 rounded-md bg-emerald-500/10 flex-shrink-0">
                      <Activity className="h-3.5 w-3.5 text-emerald-500" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium">Vérification de santé</p>
                      <p className="text-[10px] text-muted-foreground">
                        Monitoring de latence et disponibilité
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className={`text-[9px] ml-auto flex-shrink-0 ${
                        ibmMode !== "standalone"
                          ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {ibmMode !== "standalone" ? "Actif" : "Inactif"}
                    </Badge>
                  </div>

                  {/* Feature: Token Management */}
                  <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-muted/30">
                    <div className="flex items-center justify-center h-7 w-7 rounded-md bg-emerald-500/10 flex-shrink-0">
                      <Link className="h-3.5 w-3.5 text-emerald-500" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium">Gestion des tokens</p>
                      <p className="text-[10px] text-muted-foreground">
                        Stockage sécurisé et rafraîchissement auto
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className={`text-[9px] ml-auto flex-shrink-0 ${
                        isConnected
                          ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {isConnected ? "Actif" : "Inactif"}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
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
