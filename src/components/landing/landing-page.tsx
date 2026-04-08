"use client";

import { useRef, useState, useEffect } from "react";
import { motion, useScroll, useTransform, useInView, type Variants } from "framer-motion";
import {
  Shield, Zap, Bot, ArrowRight, Sparkles, Check, MessageSquare,
  Search, Brain, Library, Lock, Network, RefreshCw, ShieldCheck,
  Play, Monitor, Layers, Command, ChevronRight, Star, type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/* ═══════════════════════════════════════════════════════════════════════════
   Types & Variants
   ═══════════════════════════════════════════════════════════════════════════ */

interface LandingPageProps { onEnter: () => void }

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] } },
};
const stagger: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.1 } },
};
const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.92 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
};

/* ═══════════════════════════════════════════════════════════════════════════
   Reusable: Scroll-triggered section
   ═══════════════════════════════════════════════════════════════════════════ */

function Section({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const isVisible = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 50 }} animate={isVisible ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay }} className={className}>
      {children}
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Cinematic line separator
   ═══════════════════════════════════════════════════════════════════════════ */

function CinematicLine() {
  const ref = useRef<HTMLDivElement>(null);
  const lineVisible = useInView(ref, { once: true });
  return (
    <div ref={ref} className="cinematic-line w-full my-4"
      style={{ transform: lineVisible ? "scaleX(1)" : "scaleX(0)", transformOrigin: "left", transition: "transform 1s cubic-bezier(0.16,1,0.3,1)" }} />
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Floating Particles (client-only, no hydration mismatch)
   ═══════════════════════════════════════════════════════════════════════════ */

function Particles({ count = 14 }: { count?: number }) {
  const [ready, setReady] = useState(false);
  const [items, setItems] = useState<Array<{ id: number; s: number; l: string; d: string; dur: string; o: number }>>([]);
  useEffect(() => {
    setItems(Array.from({ length: count }, (_, i) => ({
      id: i, s: 2 + Math.random() * 4, l: `${Math.random() * 100}%`,
      d: `${Math.random() * 10}s`, dur: `${10 + Math.random() * 15}s`, o: 0.1 + Math.random() * 0.25,
    })));
    setReady(true);
  }, [count]);
  if (!ready) return null;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" suppressHydrationWarning>
      {items.map(p => (
        <div key={p.id} className="absolute rounded-full bg-[#3ecf8e]" suppressHydrationWarning
          style={{ width: p.s, height: p.s, left: p.l, bottom: -10, opacity: p.o, animation: `particle-rise ${p.dur} ${p.d} linear infinite` }} />
      ))}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Film strip
   ═══════════════════════════════════════════════════════════════════════════ */

function FilmStrip({ className }: { className?: string }) {
  return (
    <div className={cn("pointer-events-none overflow-hidden", className)}>
      <div className="film-strip justify-center px-2">
        {Array.from({ length: 60 }).map((_, i) => <div key={i} className="hole" />)}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Marquee
   ═══════════════════════════════════════════════════════════════════════════ */

function Marquee({ children, speed = 25 }: { children: React.ReactNode; speed?: number }) {
  return (
    <div className="relative overflow-hidden py-4">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-[#0a0a0a] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-[#0a0a0a] to-transparent" />
      <div className="ticker-scroll flex shrink-0 gap-8" style={{ "--duration": `${speed}s` } as React.CSSProperties}>
        {children}{children}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   3D Feature Card
   ═══════════════════════════════════════════════════════════════════════════ */

function FeatureCard({ icon: Icon, title, desc, i }: { icon: LucideIcon; title: string; desc: string; i: number }) {
  return (
    <motion.div variants={scaleIn} transition={{ duration: 0.5, delay: i * 0.08 }} className="group card-3d">
      <Card className="relative h-full border-[#2e2e2e] bg-[#171717]/80 backdrop-blur transition-all duration-300 hover:border-[#3ecf8e]/30 hover:shadow-[0_20px_60px_rgba(0,0,0,0.5),0_0_40px_rgba(62,207,142,0.06)]">
        <CardHeader className="pb-3">
          <div className="mb-4 flex size-12 items-center justify-center rounded-xl border border-[#2e2e2e] bg-[#0f0f0f] group-hover:border-[#3ecf8e]/20 group-hover:bg-[#3ecf8e]/5 transition-all duration-300">
            <Icon className="size-5 text-[#3ecf8e] transition-transform duration-300 group-hover:scale-110" />
          </div>
          <CardTitle className="text-base font-medium text-[#fafafa]">{title}</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <CardDescription className="text-sm leading-relaxed text-[#898989]">{desc}</CardDescription>
        </CardContent>
      </Card>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Chat Bubble
   ═══════════════════════════════════════════════════════════════════════════ */

function Chat({ role, children, delay }: { role: "user" | "assistant"; children: React.ReactNode; delay: number }) {
  const a = role === "assistant";
  return (
    <motion.div variants={fadeUp} transition={{ duration: 0.4, delay }} className={cn("flex gap-3", !a && "flex-row-reverse")}>
      <div className={cn("flex size-7 shrink-0 items-center justify-center rounded-full", a ? "bg-[#3ecf8e] text-[#0a0a0a]" : "bg-[#2e2e2e] text-[#a1a1a1]")}>
        {a ? <Bot className="size-3.5" /> : <Star className="size-3.5" />}
      </div>
      <div className={cn("max-w-[80%] rounded-2xl px-4 py-3 text-sm", a ? "border border-[#2e2e2e] bg-[#171717]" : "bg-[#0f0f0f] border border-[#2e2e2e] text-[#ededed]")}>
        {children}
      </div>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Code Block
   ═══════════════════════════════════════════════════════════════════════════ */

function CodeBlock({ code }: { code: string }) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#2e2e2e] bg-[#0c0c0c] shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
      <div className="flex items-center gap-2 border-b border-[#1e1e1e] px-4 py-3">
        <div className="flex gap-1.5"><span className="size-3 rounded-full bg-[#ff5f57]" /><span className="size-3 rounded-full bg-[#febc2e]" /><span className="size-3 rounded-full bg-[#28c840]" /></div>
        <span className="text-xs text-[#898989] font-mono">response.json</span>
      </div>
      <pre className="overflow-x-auto p-5 text-[13px] leading-relaxed"><code className="text-[#ededed] font-mono">{code}</code></pre>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN LANDING PAGE
   ═══════════════════════════════════════════════════════════════════════════ */

export default function LandingPage({ onEnter }: LandingPageProps) {
  const [loaded, setLoaded] = useState(false);
  const [navSolid, setNavSolid] = useState(false);

  useEffect(() => {
    const h = () => setNavSolid(window.scrollY > 60);
    window.addEventListener("scroll", h, { passive: true });
    const t = setTimeout(() => setLoaded(true), 2200);
    return () => { window.removeEventListener("scroll", h); clearTimeout(t); };
  }, []);

  const features = [
    { icon: Bot, title: "Agent IA Vodi", desc: "Chat intelligent propulsé par NVIDIA GPT-OSS pour analyser vos APIs et guider vos intégrations." },
    { icon: Search, title: "Découverte IA", desc: "Trouvez automatiquement des APIs pertinentes grâce à notre moteur de recherche intelligent." },
    { icon: Brain, title: "Analyse Intelligente", desc: "Scoring de maturité, qualité et performance avec recommandations personnalisées." },
    { icon: Library, title: "Bibliothèque Illimitée", desc: "Organisez toutes vos APIs au sein d'une interface unifiée avec documentation intégrée." },
    { icon: Shield, title: "Sécurité", desc: "Audit automatisé des pratiques de sécurité et détection des vulnérabilités." },
    { icon: Zap, title: "Performance", desc: "Monitoring temps réel, latence, uptime et métriques détaillées." },
  ];

  const pricing = [
    { tier: "Starter", price: "0 €", desc: "Parfait pour découvrir", features: ["10K tokens IA/mois", "Bibliothèque illimitée", "Découverte basique", "Communauté support"], cta: "Start Free" },
    { tier: "Pro", price: "9 €", desc: "Pour les développeurs sérieux", features: ["100K tokens IA/mois", "Découverte IA avancée", "Export CSV/JSON", "Analyse approfondie", "Support prioritaire", "IBM Cloud"], popular: true, cta: "Go Pro" },
    { tier: "Enterprise", price: "Custom", desc: "Solutions sur mesure", features: ["Tokens illimités", "API dédiée", "Support 24/7", "IBM Cloud Private", "SLA 99.99%", "Audit avancé"], cta: "Contact Sales" },
  ];

  const code = `{
  "cloud": "ibm-cloud-private",
  "cluster": "api-vault-prod",
  "region": "eu-de",
  "services": [
    { "name": "apiserver",  "status": "running",  "uptime": "99.97%" },
    { "name": "registry",   "status": "running",  "uptime": "99.99%" },
    { "name": "monitoring", "status": "healthy",  "uptime": "100%"   }
  ],
  "sync_status": "connected"
}`;

  const tech = ["REST APIs", "GraphQL", "gRPC", "WebSocket", "OAuth 2.0", "JWT", "Rate Limiting", "Webhooks", "API Gateway", "Load Balancer", "CDN", "API Versioning", "Documentation", "SDK", "Postman", "Swagger", "OpenAPI"];

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#0a0a0a]">
      {/* ── Cinematic overlays ── */}
      {loaded && <><div className="film-grain" /><div className="scanlines" /><div className="vignette" /></>}

      {/* ── Loading screen ── */}
      {!loaded && (
        <div className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-[#0a0a0a]">
          <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8 }} className="mb-8 flex size-16 items-center justify-center rounded-2xl border border-[#3ecf8e]/20 bg-[#3ecf8e]/5 glow-green">
            <Shield className="size-8 text-[#3ecf8e]" />
          </motion.div>
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            className="text-5xl font-normal tracking-[0.15em] text-[#fafafa]" style={{ fontFamily: "var(--font-bebas)" }}>API VAULT</motion.h1>
          <motion.div initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: 1.8, ease: "easeInOut" }}
            className="mt-8 h-[2px] w-48 rounded-full bg-gradient-to-r from-[#3ecf8e] to-[#2dd4bf]" />
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* NAV                                                          */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <motion.nav initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }}
        className={cn("fixed top-0 left-0 right-0 z-[9990] transition-all duration-500", navSolid ? "bg-[#0a0a0a]/90 backdrop-blur-xl border-b border-[#1a1a1a] shadow-[0_4px_30px_rgba(0,0,0,0.3)]" : "bg-transparent")}>
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex size-8 items-center justify-center rounded-lg bg-[#3ecf8e]/10 border border-[#3ecf8e]/20"><Shield className="size-4 text-[#3ecf8e]" /></div>
            <span className="text-lg tracking-[0.12em] text-[#fafafa]" style={{ fontFamily: "var(--font-bebas)" }}>API VAULT</span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            {["Features", "Pricing", "Docs", "Changelog"].map(item => (
              <a key={item} href="#" className="relative text-xs uppercase tracking-[0.15em] text-[#898989] transition-colors hover:text-[#fafafa] group">
                {item}<span className="absolute -bottom-1 left-0 h-[1px] w-0 bg-[#3ecf8e] transition-all duration-300 group-hover:w-full" />
              </a>
            ))}
          </div>
          <Button onClick={onEnter} size="sm" className="h-9 rounded-full bg-[#fafafa] px-5 text-xs font-semibold text-[#0a0a0a] hover:bg-[#ededed]">Launch App</Button>
        </div>
      </motion.nav>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* HERO                                                         */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-32 sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute left-1/2 top-0 h-[900px] w-[1200px] -translate-x-1/2 rounded-full opacity-[0.07]"
          style={{ background: "radial-gradient(ellipse, rgba(62,207,142,0.5) 0%, transparent 60%)" }} />
        <Particles count={14} />

        <motion.div initial="hidden" animate="visible" variants={stagger} className="relative z-10 mx-auto max-w-5xl text-center">
          <motion.div variants={fadeUp}>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#2e2e2e] bg-[#171717]/60 backdrop-blur px-5 py-2 text-xs font-mono uppercase tracking-[0.2em] text-[#898989]">
              <span className="size-1.5 rounded-full bg-[#3ecf8e] animate-pulse" /> Propulsé par Luymas AI
            </span>
          </motion.div>

          <motion.h1 variants={fadeUp} transition={{ duration: 0.8 }}
            className="mt-8 text-[clamp(4rem,14vw,11rem)] font-normal tracking-[-0.03em] leading-[0.85] text-[#fafafa]"
            style={{ fontFamily: "var(--font-bebas)" }}>
            API<br /><span className="gradient-text-cinematic">VAULT</span>
          </motion.h1>

          <motion.div variants={fadeUp} className="mx-auto mt-6 h-[3px] w-24 rounded-full bg-gradient-to-r from-transparent via-[#3ecf8e] to-transparent" />

          <motion.p variants={fadeUp} className="mt-8 text-lg sm:text-xl text-[#a1a1a1] max-w-2xl mx-auto leading-relaxed">
            The intelligent API management platform for modern developers.
          </motion.p>

          <motion.div variants={fadeUp} className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button onClick={onEnter} size="lg" className="group h-12 rounded-full bg-[#fafafa] px-10 text-sm font-semibold text-[#0a0a0a] hover:bg-[#ededed] relative overflow-hidden">
                <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
                  <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent" style={{ animation: "cinematic-shimmer 3s ease-in-out infinite", animationDelay: "1s" }} />
                </span>
                <span className="relative z-10 flex items-center gap-2">Get Started Free <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
              </Button>
            </motion.div>
            <Button size="lg" className="h-12 rounded-full border border-[#2e2e2e] bg-transparent px-10 text-sm font-medium text-[#fafafa] hover:border-[#3ecf8e]/50 hover:bg-[#3ecf8e]/5">
              <Play className="size-4 mr-2" /> Watch Demo
            </Button>
          </motion.div>

          <motion.div variants={fadeUp} className="mt-20 grid grid-cols-3 gap-8 max-w-xl mx-auto">
            {[["10K+", "APIs"], ["5K+", "Devs"], ["99.9%", "Uptime"]].map(([v, l], i) => (
              <div key={l} className="text-center">
                <div className="text-4xl sm:text-5xl font-normal tracking-tight text-[#fafafa]" style={{ fontFamily: "var(--font-bebas)" }}>{v}</div>
                <div className="mt-2 text-xs text-[#898989] uppercase tracking-[0.2em]">{l}</div>
              </div>
            ))}
          </motion.div>
        </motion.div>

        <FilmStrip className="absolute bottom-0 left-0 right-0" />
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-48 bg-gradient-to-t from-[#0a0a0a] to-transparent" />

        <motion.div className="absolute bottom-8 left-1/2 -translate-x-1/2" animate={{ y: [0, 8, 0] }} transition={{ duration: 2, repeat: Infinity }}>
          <div className="flex flex-col items-center gap-2">
            <span className="text-[10px] uppercase tracking-[0.3em] text-[#4a4a4a]">Scroll</span>
            <div className="h-8 w-[1px] bg-gradient-to-b from-[#3ecf8e]/50 to-transparent" />
          </div>
        </motion.div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* MARQUEE                                                       */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <div className="border-y border-[#1a1a1a] bg-[#070707]">
        <Marquee speed={25}>
          {tech.map(t => <span key={t} className="flex items-center gap-3 whitespace-nowrap text-sm font-mono text-[#4a4a4a]"><span className="size-1 rounded-full bg-[#3ecf8e]/30" />{t}</span>)}
        </Marquee>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* HOW IT WORKS                                                 */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative px-4 py-32 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <Section className="mb-20 text-center">
            <span className="code-label mb-5 inline-flex items-center gap-2 rounded-full border border-[#2e2e2e] bg-[#171717] px-4 py-1.5 text-[#898989]">
              <Monitor className="size-3.5 text-[#3ecf8e]" /> How It Works
            </span>
            <h2 className="text-4xl sm:text-6xl font-normal tracking-tight text-[#fafafa] leading-[1.05]" style={{ fontFamily: "var(--font-bebas)", letterSpacing: "0.02em" }}>
              THREE STEPS TO <span className="gradient-text-cinematic">MASTERY</span>
            </h2>
          </Section>
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-80px" }} variants={stagger} className="grid gap-6 md:grid-cols-3">
            {[
              { step: "01", icon: Search, title: "Discover", desc: "Find APIs automatically with our AI-powered discovery engine. Filter by category, score, and pricing." },
              { step: "02", icon: Brain, title: "Analyze", desc: "Get AI-driven maturity, quality, and performance scoring with actionable recommendations." },
              { step: "03", icon: Library, title: "Manage", desc: "Organize, monitor, and secure all your APIs in one unified developer dashboard." },
            ].map(item => (
              <motion.div key={item.step} variants={scaleIn} className="group relative">
                <Card className="relative border-[#2e2e2e] bg-[#171717]/60 backdrop-blur transition-all duration-400 hover:border-[#3ecf8e]/20 hover:shadow-[0_20px_60px_rgba(0,0,0,0.4)] overflow-hidden">
                  <span className="pointer-events-none absolute -right-2 -top-4 text-[8rem] font-normal leading-none text-[#1a1a1a] group-hover:text-[#3ecf8e]/8 transition-colors" style={{ fontFamily: "var(--font-bebas)" }}>{item.step}</span>
                  <CardHeader className="relative z-10 pb-4">
                    <div className="mt-2 flex size-10 items-center justify-center rounded-xl border border-[#2e2e2e] bg-[#0f0f0f] group-hover:border-[#3ecf8e]/20 group-hover:bg-[#3ecf8e]/5 transition-all"><item.icon className="size-5 text-[#3ecf8e]" /></div>
                    <CardTitle className="mt-4 text-xl font-semibold text-[#fafafa]">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="relative z-10 pt-0"><CardDescription className="text-sm leading-relaxed text-[#898989]">{item.desc}</CardDescription></CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <CinematicLine />

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* FEATURES                                                      */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative px-4 py-32 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <Section className="mb-20 text-center">
            <span className="code-label mb-5 inline-flex items-center gap-2 rounded-full border border-[#2e2e2e] bg-[#171717] px-4 py-1.5 text-[#898989]">
              <Layers className="size-3.5 text-[#3ecf8e]" /> Features
            </span>
            <h2 className="text-4xl sm:text-6xl font-normal tracking-tight text-[#fafafa] leading-[1.05]" style={{ fontFamily: "var(--font-bebas)", letterSpacing: "0.02em" }}>
              EVERYTHING YOU <span className="gradient-text-cinematic">NEED</span>
            </h2>
          </Section>
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-60px" }} variants={stagger} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => <FeatureCard key={f.title} icon={f.icon} title={f.title} desc={f.desc} i={i} />)}
          </motion.div>
        </div>
      </section>

      <CinematicLine />

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* BIG TEXT REVEAL                                                */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden py-24 sm:py-32">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Section className="mb-16 text-center">
            <span className="code-label mb-5 inline-flex items-center gap-2 rounded-full border border-[#2e2e2e] bg-[#171717] px-4 py-1.5 text-[#898989]"><Sparkles className="size-3.5 text-[#3ecf8e]" /> Architecture</span>
          </Section>
          <div className="space-y-4 text-center overflow-hidden">
            {[
              { text: "INTELLIGENT", ghost: true },
              { text: "API MANAGEMENT", ghost: false },
              { text: "PLATFORM", ghost: true },
            ].map((line, i) => (
              <Section key={line.text} delay={i * 0.15}>
                <h2 className={cn("text-[clamp(3rem,10vw,10rem)] font-normal leading-[0.85] tracking-tight", line.ghost ? "text-[#fafafa]/[0.04]" : "gradient-text-cinematic")}
                  style={{ fontFamily: "var(--font-bebas)" }}>{line.text}</h2>
              </Section>
            ))}
          </div>
        </div>
      </section>

      <CinematicLine />

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* VODI CHAT                                                     */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative px-4 py-32 sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-1/2 h-[600px] w-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-[0.04]"
            style={{ background: "radial-gradient(ellipse, rgba(62,207,142,0.5) 0%, transparent 60%)" }} />
        </div>
        <div className="relative mx-auto max-w-4xl">
          <Section className="mb-14 text-center">
            <span className="code-label mb-5 inline-flex items-center gap-2 rounded-full border border-[#2e2e2e] bg-[#171717] px-4 py-1.5 text-[#898989]"><Bot className="size-3.5 text-[#3ecf8e]" /> Meet Vodi</span>
            <h2 className="text-4xl sm:text-6xl font-normal tracking-tight text-[#fafafa] leading-[1.05]" style={{ fontFamily: "var(--font-bebas)", letterSpacing: "0.02em" }}>
              YOUR AI <span className="gradient-text-cinematic">API ASSISTANT</span>
            </h2>
            <p className="mt-4 mx-auto max-w-xl text-[#898989]">Powered by NVIDIA GPT-OSS 120B with chain-of-thought reasoning.</p>
          </Section>
          <Section delay={0.2}>
            <Card className="mx-auto max-w-xl overflow-hidden border-[#2e2e2e] bg-[#171717]/80 backdrop-blur shadow-[0_20px_60px_rgba(0,0,0,0.5)] border-glow-pulse">
              <FilmStrip className="absolute top-0 left-0 right-0 opacity-[0.03]" />
              <div className="flex items-center gap-3 border-b border-[#2e2e2e] px-5 py-3.5">
                <div className="relative">
                  <div className="flex size-9 items-center justify-center rounded-full bg-[#3ecf8e]"><Bot className="size-4 text-[#0a0a0a]" /></div>
                  <span className="absolute -right-0.5 -bottom-0.5 flex size-3">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#3ecf8e] opacity-75" />
                    <span className="relative inline-flex size-3 rounded-full bg-[#3ecf8e] ring-2 ring-[#171717]" />
                  </span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2"><span className="text-sm font-medium text-[#fafafa]">Vodi</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#3ecf8e]/10 px-2 py-0.5 text-[10px] font-medium text-[#3ecf8e]"><span className="size-1.5 rounded-full bg-[#3ecf8e]" /> Online</span>
                  </div>
                  <span className="text-xs text-[#898989]">API Vault Pro — AI Agent</span>
                </div>
              </div>
              <motion.div initial="hidden" animate="visible" variants={stagger} className="space-y-4 p-5">
                <Chat role="user" delay={0}>Analyse l&apos;API Stripe pour les paiements récurrents.</Chat>
                <Chat role="assistant" delay={0.15}>
                  <div className="space-y-2">
                    <p className="text-[#ededed]">J&apos;analyse l&apos;API Stripe en profondeur...</p>
                    <div className="space-y-1.5">{["Maturité: 100/100", "Qualité: 98/100", "Performance: 95/100"].map(s => (
                      <div key={s} className="flex items-center gap-2 text-xs text-[#898989]"><Check className="size-3.5 text-[#3ecf8e]" /><span>{s}</span></div>
                    ))}</div>
                    <p className="pt-1 text-xs text-[#3ecf8e]">Je recommande <code className="rounded bg-[#0f0f0f] px-1.5 py-0.5 text-xs font-mono text-[#ededed] border border-[#2e2e2e]">/v1/subscriptions</code> et <code className="rounded bg-[#0f0f0f] px-1.5 py-0.5 text-xs font-mono text-[#ededed] border border-[#2e2e2e]">/v1/invoices</code>.</p>
                  </div>
                </Chat>
              </motion.div>
            </Card>
          </Section>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* IBM CLOUD                                                     */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative px-4 py-32 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <Section>
              <span className="code-label mb-5 inline-flex items-center gap-2 rounded-full border border-[#2e2e2e] bg-[#171717] px-4 py-1.5 text-[#898989]"><ShieldCheck className="size-3.5 text-[#3ecf8e]" /> IBM Cloud</span>
              <h2 className="text-4xl sm:text-5xl font-normal tracking-tight text-[#fafafa] leading-[1.05]" style={{ fontFamily: "var(--font-bebas)", letterSpacing: "0.02em" }}>
                ENTERPRISE <span className="gradient-text-cinematic">READY</span>
              </h2>
              <p className="mt-4 text-[#898989] max-w-md leading-relaxed">Native integration with IBM Cloud Private for unified enterprise API management.</p>
              <div className="mt-8 space-y-4">
                {[{ icon: RefreshCw, t: "Auto Sync", d: "Import IBM Cloud accounts automatically." }, { icon: Lock, t: "Secure Auth", d: "OAuth2 + IAM with encrypted tokens." }, { icon: Network, t: "Hybrid Mode", d: "Standalone or connected to your cluster." }].map(item => (
                  <div key={item.t} className="flex items-start gap-3 group">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[#2e2e2e] bg-[#0f0f0f] group-hover:border-[#3ecf8e]/20 group-hover:bg-[#3ecf8e]/5 transition-all"><item.icon className="size-4 text-[#3ecf8e]" /></div>
                    <div><div className="text-sm font-medium text-[#fafafa]">{item.t}</div><div className="text-xs text-[#898989] mt-0.5">{item.d}</div></div>
                  </div>
                ))}
              </div>
            </Section>
            <Section delay={0.2}><CodeBlock code={code} /></Section>
          </div>
        </div>
      </section>

      <CinematicLine />

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* PRICING                                                       */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative px-4 py-32 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <Section className="mb-20 text-center">
            <span className="code-label mb-5 inline-flex items-center gap-2 rounded-full border border-[#2e2e2e] bg-[#171717] px-4 py-1.5 text-[#898989]"><Command className="size-3.5 text-[#3ecf8e]" /> Pricing</span>
            <h2 className="text-4xl sm:text-6xl font-normal tracking-tight text-[#fafafa] leading-[1.05]" style={{ fontFamily: "var(--font-bebas)", letterSpacing: "0.02em" }}>
              SIMPLE, <span className="gradient-text-cinematic">TRANSPARENT</span> PRICING
            </h2>
          </Section>
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-60px" }} variants={stagger} className="grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {pricing.map((tier, i) => (
              <motion.div key={tier.tier} variants={scaleIn} transition={{ duration: 0.5, delay: i * 0.12 }} className="relative card-3d">
                {"popular" in tier && (
                  <div className="absolute -top-3 left-1/2 z-10 -translate-x-1/2">
                    <Badge className="bg-[#3ecf8e] text-[#0a0a0a] border-0 px-3 py-1 text-[11px] font-bold uppercase tracking-wider" style={{ fontFamily: "var(--font-bebas)" }}>Most Popular</Badge>
                  </div>
                )}
                <Card className={cn("relative h-full border-[#2e2e2e] bg-[#171717]/80 backdrop-blur", tier.popular && "border-[#3ecf8e]/30 glow-green-intense")}>
                  <CardHeader className="text-center">
                    <CardTitle className="text-lg font-semibold text-[#fafafa]">{tier.tier}</CardTitle>
                    <CardDescription className="text-sm text-[#898989]">{tier.desc}</CardDescription>
                    <div className="mt-6 flex items-baseline justify-center gap-1">
                      <span className="text-5xl font-normal tracking-tight text-[#fafafa]" style={{ fontFamily: "var(--font-bebas)" }}>{tier.price}</span>
                      {tier.price !== "Custom" && <span className="text-sm text-[#898989]">/month</span>}
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 pt-4">
                    <ul className="space-y-3">{tier.features.map(f => (
                      <li key={f} className="flex items-start gap-2.5 text-sm"><Check className="mt-0.5 size-4 shrink-0 text-[#3ecf8e]" /><span className="text-[#a1a1a1]">{f}</span></li>
                    ))}</ul>
                  </CardContent>
                  <CardFooter>
                    <Button onClick={onEnter} className={cn("w-full rounded-full font-medium transition-all", tier.popular ? "bg-[#3ecf8e] text-[#0a0a0a] hover:bg-[#2eb87a] shadow-lg shadow-[#3ecf8e]/20" : "bg-[#fafafa] text-[#0a0a0a] hover:bg-[#ededed]")}>
                      {tier.cta} <ArrowRight className="size-4" />
                    </Button>
                  </CardFooter>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* FINAL CTA                                                     */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative px-4 py-32 sm:px-6 lg:px-8">
        <Section>
          <div className="relative mx-auto max-w-3xl overflow-hidden rounded-3xl border border-[#2e2e2e] bg-[#111111] p-12 text-center sm:p-20">
            <div className="pointer-events-none absolute inset-0 opacity-[0.06]" style={{ background: "radial-gradient(ellipse at center, rgba(62,207,142,0.6) 0%, transparent 60%)" }} />
            <FilmStrip className="absolute top-0 left-0 right-0 opacity-[0.03]" />
            <div className="relative z-10">
              <motion.div whileHover={{ scale: 1.08, rotate: 3 }} transition={{ type: "spring", stiffness: 300 }}
                className="mx-auto mb-6 flex size-16 items-center justify-center rounded-2xl bg-[#3ecf8e] shadow-xl shadow-[#3ecf8e]/20"><Zap className="size-8 text-[#0a0a0a]" /></motion.div>
              <h2 className="text-3xl sm:text-5xl font-normal tracking-tight text-[#fafafa] leading-[1.1]" style={{ fontFamily: "var(--font-bebas)", letterSpacing: "0.03em" }}>
                READY TO <span className="gradient-text-cinematic">START</span>?
              </h2>
              <p className="mt-4 text-[#898989] max-w-md mx-auto">Join thousands of developers who already manage their APIs with API Vault Pro.</p>
              <Button onClick={onEnter} size="lg" className="group mt-8 h-12 rounded-full bg-[#3ecf8e] px-10 text-sm font-semibold text-[#0a0a0a] hover:bg-[#2eb87a] shadow-xl shadow-[#3ecf8e]/20">
                Get Started Now <ArrowRight className="size-4 ml-1 transition-transform group-hover:translate-x-1" />
              </Button>
            </div>
          </div>
        </Section>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* FOOTER                                                        */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <footer className="border-t border-[#1a1a1a]">
        <FilmStrip className="mt-0 mb-0" />
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-sm text-[#898989]">
            <span className="size-2 rounded-full bg-[#3ecf8e]" />
            <span>© {new Date().getFullYear()} <span className="text-[#fafafa] font-medium" style={{ fontFamily: "var(--font-bebas)" }}>API VAULT</span></span>
          </div>
          <div className="flex items-center gap-6 text-xs text-[#898989] uppercase tracking-wider">
            {["Docs", "Support", "Changelog", "Status"].map(l => <a key={l} href="#" className="hover:text-[#3ecf8e] transition-colors">{l}</a>)}
          </div>
        </div>
      </footer>
    </div>
  );
}
