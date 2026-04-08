"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { signIn } from "next-auth/react";
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Loader2,
  ArrowRight,
  Shield,
  Vault,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface LoginModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

type AuthMode = "login" | "register";

/* ── Floating particle component ── */
function FloatingParticles() {
  const [particles] = useState(() =>
    Array.from({ length: 20 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      delay: `${Math.random() * 6}s`,
      duration: `${4 + Math.random() * 6}s`,
      size: 1 + Math.random() * 2,
      opacity: 0.2 + Math.random() * 0.4,
    }))
  );

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute rounded-full bg-[#3ecf8e]"
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            opacity: p.opacity,
            animation: `float-particle ${p.duration} ${p.delay} ease-in-out infinite`,
          }}
        />
      ))}
    </div>
  );
}

export default function LoginModal({ open, onOpenChange, onSuccess }: LoginModalProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [mounted, setMounted] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Prevent body scroll when modal is open
  useEffect(() => {
    setMounted(true);
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const resetForm = () => {
    setName("");
    setEmail("");
    setPassword("");
    setError("");
    setShowPassword(false);
  };

  const switchMode = (newMode: AuthMode) => {
    setMode(newMode);
    resetForm();
  };

  const handleClose = () => {
    resetForm();
    onOpenChange(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      if (mode === "register") {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password }),
        });

        const data = await res.json();

        if (!res.ok) {
          setError(data.error || "Erreur lors de l'inscription");
          setIsLoading(false);
          return;
        }

        const loginResult = await signIn("credentials", {
          email,
          password,
          redirect: false,
        });

        if (loginResult?.error) {
          setError("Inscription réussie mais erreur de connexion.");
          setIsLoading(false);
          return;
        }

        handleClose();
        onSuccess?.();
      } else {
        const result = await signIn("credentials", {
          email,
          password,
          redirect: false,
        });

        if (result?.error) {
          setError("Email ou mot de passe incorrect");
          setIsLoading(false);
          return;
        }

        handleClose();
        onSuccess?.();
      }
    } catch {
      setError("Erreur de connexion au serveur");
    } finally {
      setIsLoading(false);
    }
  };

  if (!mounted) return null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
        >
          {/* ── Dark backdrop ── */}
          <motion.div
            className="absolute inset-0"
            style={{
              background: "radial-gradient(ellipse at center, #0d1117 0%, #050508 100%)",
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />

          {/* ── Animated gradient orbs (Pinterest-inspired fluid shapes) ── */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {/* Primary orb — top right */}
            <div
              className="orb-1 absolute -top-48 -right-32 w-[550px] h-[550px] rounded-full pulse-glow"
              style={{
                background:
                  "radial-gradient(circle at 40% 40%, rgba(62,207,142,0.18) 0%, rgba(45,212,191,0.08) 35%, rgba(16,185,129,0.03) 60%, transparent 70%)",
                filter: "blur(60px)",
              }}
            />
            {/* Secondary orb — bottom left */}
            <div
              className="orb-2 absolute -bottom-56 -left-40 w-[600px] h-[600px] rounded-full"
              style={{
                background:
                  "radial-gradient(circle at 60% 60%, rgba(62,207,142,0.12) 0%, rgba(45,212,191,0.06) 30%, transparent 65%)",
                filter: "blur(70px)",
                animation: "pulse-glow 6s ease-in-out infinite 1s",
              }}
            />
            {/* Accent orb — center-left */}
            <div
              className="drift-slow absolute top-1/4 left-1/4 w-[280px] h-[280px] rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(45,212,191,0.1) 0%, transparent 55%)",
                filter: "blur(50px)",
              }}
            />
            {/* Small teal accent — top left */}
            <div
              className="drift-slow absolute top-1/3 right-1/4 w-[200px] h-[200px] rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(16,185,129,0.08) 0%, transparent 50%)",
                filter: "blur(40px)",
                animationDelay: "3s",
              }}
            />
          </div>

          {/* ── Floating particles ── */}
          <FloatingParticles />

          {/* ── Subtle grid pattern ── */}
          <div
            className="absolute inset-0 pointer-events-none opacity-[0.025]"
            style={{
              backgroundImage: `radial-gradient(circle, rgba(62,207,142,0.4) 1px, transparent 1px)`,
              backgroundSize: "40px 40px",
            }}
          />

          {/* ── Glassmorphism Card ── */}
          <motion.div
            className="relative z-10 w-full max-w-[440px]"
            initial={{ opacity: 0, scale: 0.9, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 30 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="glass-card-futuristic">
              {/* ── Close button ── */}
              <button
                onClick={handleClose}
                className="absolute top-4 right-4 z-20 p-1.5 rounded-lg text-white/30 hover:text-white/70 hover:bg-white/5 transition-all cursor-pointer"
              >
                <X className="size-4" />
              </button>

              {/* ── Inner glow at top ── */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[60%] h-32 pointer-events-none"
                style={{
                  background: "radial-gradient(ellipse at center top, rgba(62,207,142,0.08) 0%, transparent 70%)",
                }}
              />

              {/* Content */}
              <div className="relative z-10 px-8 pt-10 pb-2">
                {/* ── Logo with glow ── */}
                <div className="flex items-center justify-center mb-7">
                  <div className="relative">
                    <div
                      className="flex items-center justify-center size-14 rounded-2xl"
                      style={{
                        background: "linear-gradient(135deg, rgba(62,207,142,0.15) 0%, rgba(45,212,191,0.08) 100%)",
                        border: "1px solid rgba(62,207,142,0.2)",
                        boxShadow: "0 0 30px rgba(62,207,142,0.1), inset 0 1px 0 rgba(255,255,255,0.05)",
                      }}
                    >
                      <Vault className="size-7 text-[#3ecf8e]" strokeWidth={1.8} />
                    </div>
                    {/* Pulsing glow behind logo */}
                    <div
                      className="absolute inset-0 -m-3 rounded-3xl pulse-glow"
                      style={{
                        background: "radial-gradient(circle, rgba(62,207,142,0.15) 0%, transparent 70%)",
                        filter: "blur(10px)",
                      }}
                    />
                  </div>
                </div>

                {/* ── Title ── */}
                <div className="text-center mb-8">
                  <motion.h2
                    key={mode}
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="text-2xl font-semibold text-white tracking-tight"
                  >
                    {mode === "login" ? "Welcome back" : "Create account"}
                  </motion.h2>
                  <motion.p
                    key={`desc-${mode}`}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.06 }}
                    className="mt-2 text-sm text-white/40"
                  >
                    {mode === "login"
                      ? "Sign in to access your API Vault workspace"
                      : "Join the API Vault community"}
                  </motion.p>
                </div>
              </div>

              {/* ── Form ── */}
              <form onSubmit={handleSubmit} className="relative z-10 px-8 pb-6 space-y-5">
                {/* Error message */}
                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -8, height: 0 }}
                      animate={{ opacity: 1, y: 0, height: "auto" }}
                      exit={{ opacity: 0, y: -8, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div
                        className="flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm"
                        style={{
                          background: "rgba(239,68,68,0.08)",
                          border: "1px solid rgba(239,68,68,0.15)",
                          color: "#f87171",
                        }}
                      >
                        <Shield className="size-4 shrink-0" />
                        <span>{error}</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Name (register only) */}
                <AnimatePresence>
                  {mode === "register" && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden space-y-2"
                    >
                      <label
                        htmlFor="auth-name"
                        className="block text-xs font-medium text-white/35 tracking-wide uppercase"
                      >
                        Nom complet
                      </label>
                      <div className="relative group">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 size-[18px] text-white/20 group-focus-within:text-[#3ecf8e]/60 transition-colors" />
                        <input
                          id="auth-name"
                          type="text"
                          placeholder="John Doe"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="glass-input-futuristic w-full h-12 pl-12 pr-4 rounded-xl text-[15px] text-white placeholder:text-white/20 outline-none"
                          required={mode === "register"}
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Email */}
                <div className="space-y-2">
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-medium text-white/35 tracking-wide uppercase"
                  >
                    Adresse email
                  </label>
                  <div className="relative group">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 size-[18px] text-white/20 group-focus-within:text-[#3ecf8e]/60 transition-colors" />
                    <input
                      id="auth-email"
                      type="email"
                      placeholder="vous@exemple.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="glass-input-futuristic w-full h-12 pl-12 pr-4 rounded-xl text-[15px] text-white placeholder:text-white/20 outline-none"
                      required
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-2">
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-medium text-white/35 tracking-wide uppercase"
                  >
                    Mot de passe
                  </label>
                  <div className="relative group">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 size-[18px] text-white/20 group-focus-within:text-[#3ecf8e]/60 transition-colors" />
                    <input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      placeholder={mode === "login" ? "••••••••" : "Minimum 6 caractères"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="glass-input-futuristic w-full h-12 pl-12 pr-12 rounded-xl text-[15px] text-white placeholder:text-white/20 outline-none"
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20 hover:text-white/50 transition-colors cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="size-[18px]" />
                      ) : (
                        <Eye className="size-[18px]" />
                      )}
                    </button>
                  </div>
                </div>

                {/* ── Submit button with shimmer ── */}
                <div className="pt-1">
                  <motion.button
                    type="submit"
                    disabled={isLoading}
                    className={cn(
                      "btn-shimmer w-full h-[52px] rounded-xl font-semibold text-[15px] text-[#0a0a0a] flex items-center justify-center gap-2.5 cursor-pointer",
                      "disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                    )}
                    whileTap={{ scale: 0.97 }}
                  >
                    {isLoading ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="size-[18px] animate-spin" />
                        {mode === "login"
                          ? "Signing in..."
                          : "Creating account..."}
                      </span>
                    ) : (
                      <span className="relative z-10 flex items-center gap-2.5">
                        {mode === "login" ? "Sign in" : "Create account"}
                        <ArrowRight className="size-[16px]" />
                      </span>
                    )}
                  </motion.button>
                </div>

                {/* ── Divider ── */}
                <div className="relative flex items-center gap-4 py-0.5">
                  <div
                    className="flex-1 h-px"
                    style={{
                      background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent)",
                    }}
                  />
                  <span className="text-[10px] text-white/20 uppercase tracking-[0.2em] font-medium">
                    ou
                  </span>
                  <div
                    className="flex-1 h-px"
                    style={{
                      background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent)",
                    }}
                  />
                </div>

                {/* ── Switch mode ── */}
                <motion.button
                  type="button"
                  className="w-full h-11 text-sm text-white/35 hover:text-white/60 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  onClick={() => switchMode(mode === "login" ? "register" : "login")}
                  whileTap={{ scale: 0.98 }}
                >
                  {mode === "login" ? (
                    <>
                      <span>Pas encore de compte ?</span>
                      <span className="font-medium text-[#3ecf8e]">
                        Créer un compte
                      </span>
                    </>
                  ) : (
                    <>
                      <span>Déjà un compte ?</span>
                      <span className="font-medium text-[#3ecf8e]">
                        Se connecter
                      </span>
                    </>
                  )}
                </motion.button>
              </form>

              {/* ── Footer ── */}
              <div
                className="relative z-10 px-8 py-4"
                style={{
                  borderTop: "1px solid rgba(255,255,255,0.04)",
                  background: "rgba(255,255,255,0.01)",
                }}
              >
                <div className="flex items-center justify-center gap-2">
                  <Sparkles className="size-3 text-[#3ecf8e]/40" />
                  <span className="text-[11px] text-white/20 tracking-wide">
                    Propulsé par Luymas AI
                  </span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* ── Click outside to close ── */}
          <motion.div
            className="absolute inset-0 z-0"
            onClick={handleClose}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
