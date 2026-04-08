"use client";

import { useEffect, useState, lazy, Suspense, Component, type ReactNode, type ErrorInfo } from "react";
import { useSession } from "next-auth/react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { useUiStore } from "@/stores/index";
import LoginModal from "@/components/auth/login-modal";
import { Loader2, Shield, AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

// ─── Direct imports for critical components ─────────────────────────
import LandingPage from "@/components/landing/landing-page";
import Header from "@/components/layout/header";
import Footer from "@/components/layout/footer";

// ─── Lazy imports for secondary routes only ──────────────────────────
const VodiChat = lazy(() => import("@/components/vodi/vodi-chat").then(m => ({ default: m.default })));
const DashboardStats = lazy(() => import("@/components/dashboard/dashboard-stats").then(m => ({ default: m.default })));
const ApiLibraryGrid = lazy(() => import("@/components/library/api-library-grid").then(m => ({ default: m.default })));
const ApiDetail = lazy(() => import("@/components/library/api-detail").then(m => ({ default: m.default })));
const ApiSubmitForm = lazy(() => import("@/components/submit/api-submit-form").then(m => ({ default: m.default })));
const DiscoveryPanel = lazy(() => import("@/components/discover/discovery-panel").then(m => ({ default: m.default })));
const AdminDashboard = lazy(() => import("@/components/dashboard/admin-dashboard").then(m => ({ default: m.default })));
const IbmCloudPanel = lazy(() => import("@/components/ibm/ibm-cloud-panel").then(m => ({ default: m.default })));

// ─── Error Boundary ──────────────────────────────────────────────────

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("[ErrorBoundary]", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-center px-4">
          <div className="flex size-14 items-center justify-center rounded-xl bg-[#ef4444]/10 border border-[#ef4444]/20">
            <AlertTriangle className="size-6 text-[#ef4444]" />
          </div>
          <h2 className="text-lg font-medium text-[#fafafa]">Erreur de chargement</h2>
          <p className="text-[#898989] max-w-md text-sm">
            Un problème est survenu lors du chargement de cette section.
          </p>
          <Button
            variant="ghost"
            onClick={() => this.setState({ hasError: false, error: null })}
            className="gap-2 text-[#fafafa] border border-[#2e2e2e] rounded-full"
          >
            <RefreshCw className="size-4" />
            Réessayer
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}

// ─── Inline loader ───────────────────────────────────────────────────

function InlineLoader() {
  return (
    <div className="flex items-center justify-center py-20">
      <Loader2 className="size-5 animate-spin text-[#3ecf8e]" />
    </div>
  );
}

// ─── Page loader ─────────────────────────────────────────────────────

function PageLoader() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#0a0a0a]">
      <span className="size-2 rounded-full bg-[#3ecf8e] animate-pulse" />
      <span className="text-xs text-[#898989]">Loading...</span>
    </div>
  );
}

// ─── Animation variants ──────────────────────────────────────────────

const pageVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.25, ease: [0.25, 0.46, 0.45, 0.94] as const },
  },
  exit: { opacity: 0, y: -4, transition: { duration: 0.15 } },
};

// ═══════════════════════════════════════════════════════════════════════
// MAIN PAGE
// ═══════════════════════════════════════════════════════════════════════

export default function HomePage() {
  const { data: session, status } = useSession();
  const { appMode, setAppMode, activeTab, selectedApiId, setSelectedApiId } =
    useUiStore();
  const [loginOpen, setLoginOpen] = useState(false);

  const userRole = (session?.user as { role?: string })?.role;
  const isAdmin = userRole === "ADMIN" || userRole === "SUPERADMIN";

  const handleEnterApp = () => {
    if (session) {
      setAppMode("app");
    } else {
      setLoginOpen(true);
    }
  };

  const handleLoginSuccess = () => {
    setAppMode("app");
  };

  // ─── Landing Page ──────────────────────────────
  if (appMode === "landing") {
    return (
      <ErrorBoundary>
        <LandingPage onEnter={handleEnterApp} />
        <LoginModal open={loginOpen} onOpenChange={setLoginOpen} onSuccess={handleLoginSuccess} />
      </ErrorBoundary>
    );
  }

  // ─── Loading ──────────────────────────────────
  if (status === "loading") {
    return <PageLoader />;
  }

  // ─── Not Authenticated ────────────────────────
  if (!session) {
    return (
      <div className="min-h-screen flex flex-col bg-[#0a0a0a]">
        <ErrorBoundary>
          <Header />
        </ErrorBoundary>
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center">
            <div className="flex size-14 items-center justify-center rounded-xl border border-[#2e2e2e] bg-[#171717]">
              <Shield className="size-6 text-[#3ecf8e]" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-medium text-[#fafafa]">
                Sign in required
              </h1>
              <p className="text-[#898989] max-w-md text-sm">
                Connectez-vous pour accéder à votre espace API Vault et gérer vos APIs.
              </p>
            </div>
            <Button
              onClick={() => setLoginOpen(true)}
              className="h-10 rounded-full bg-[#fafafa] text-[#0a0a0a] font-medium hover:bg-[#ededed] border border-[#fafafa] px-6"
            >
              Sign in
            </Button>
          </div>
        </main>
        <Footer />
        <LoginModal open={loginOpen} onOpenChange={setLoginOpen} onSuccess={handleLoginSuccess} />
      </div>
    );
  }

  // ─── Admin Guard ──────────────────────────────
  if ((activeTab === "admin" || activeTab === "ibm") && !isAdmin) {
    return (
      <div className="min-h-screen flex flex-col bg-[#0a0a0a]">
        <ErrorBoundary>
          <Header />
        </ErrorBoundary>
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center">
            <div className="flex size-14 items-center justify-center rounded-xl bg-[#ef4444]/10 border border-[#ef4444]/20">
              <Shield className="size-6 text-[#ef4444]" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-medium text-[#fafafa]">Access restricted</h1>
              <p className="text-[#898989] max-w-md text-sm">
                Cette section est réservée aux administrateurs.
              </p>
            </div>
            <Button
              variant="ghost"
              onClick={() => useUiStore.getState().setActiveTab("dashboard")}
              className="border border-[#2e2e2e] text-[#fafafa] rounded-full hover:bg-[#1c1c1c]"
            >
              Retour au dashboard
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // ─── Main App ─────────────────────────────────
  return (
    <div className="min-h-screen flex flex-col bg-[#0a0a0a]">
      <ErrorBoundary>
        <Header />
      </ErrorBoundary>
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <ErrorBoundary>
          <AnimatePresence mode="wait">
            {selectedApiId ? (
              <motion.div
                key={`detail-${selectedApiId}`}
                variants={pageVariants}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                <Suspense fallback={<InlineLoader />}>
                  <ApiDetail
                    apiId={selectedApiId}
                    onBack={() => setSelectedApiId(null)}
                  />
                </Suspense>
              </motion.div>
            ) : activeTab === "dashboard" ? (
              <motion.div key="dashboard" variants={pageVariants} initial="initial" animate="animate" exit="exit">
                <Suspense fallback={<InlineLoader />}>
                  <DashboardStats />
                </Suspense>
              </motion.div>
            ) : activeTab === "vodi" ? (
              <motion.div key="vodi" variants={pageVariants} initial="initial" animate="animate" exit="exit" className="-mx-4 sm:-mx-6 lg:-mx-8">
                <Suspense fallback={<InlineLoader />}>
                  <VodiChat />
                </Suspense>
              </motion.div>
            ) : activeTab === "ibm" ? (
              <motion.div key="ibm" variants={pageVariants} initial="initial" animate="animate" exit="exit">
                <Suspense fallback={<InlineLoader />}>
                  <IbmCloudPanel />
                </Suspense>
              </motion.div>
            ) : activeTab === "admin" ? (
              <motion.div key="admin" variants={pageVariants} initial="initial" animate="animate" exit="exit">
                <Suspense fallback={<InlineLoader />}>
                  <AdminDashboard />
                </Suspense>
              </motion.div>
            ) : activeTab === "library" ? (
              <motion.div key="library" variants={pageVariants} initial="initial" animate="animate" exit="exit">
                <Suspense fallback={<InlineLoader />}>
                  <ApiLibraryGrid />
                </Suspense>
              </motion.div>
            ) : activeTab === "discover" ? (
              <motion.div key="discover" variants={pageVariants} initial="initial" animate="animate" exit="exit">
                <Suspense fallback={<InlineLoader />}>
                  <DiscoveryPanel />
                </Suspense>
              </motion.div>
            ) : activeTab === "submit" ? (
              <motion.div key="submit" variants={pageVariants} initial="initial" animate="animate" exit="exit">
                <Suspense fallback={<InlineLoader />}>
                  <ApiSubmitForm />
                </Suspense>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  );
}
