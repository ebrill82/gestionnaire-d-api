"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield } from "lucide-react";

interface LoadingScreenProps {
  onComplete: () => void;
}

export default function LoadingScreen({ onComplete }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<"loading" | "reveal" | "done">("loading");

  useEffect(() => {
    // Simulate loading progress
    const interval = setInterval(() => {
      setProgress((prev) => {
        const next = prev + Math.random() * 15 + 5;
        if (next >= 100) {
          clearInterval(interval);
          return 100;
        }
        return next;
      });
    }, 200);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (progress >= 100) {
      const revealTimer = setTimeout(() => setPhase("reveal"), 400);
      const doneTimer = setTimeout(() => setPhase("done"), 1200);
      const completeTimer = setTimeout(() => onComplete(), 1800);
      return () => {
        clearTimeout(revealTimer);
        clearTimeout(doneTimer);
        clearTimeout(completeTimer);
      };
    }
  }, [progress, onComplete]);

  return (
    <AnimatePresence>
      {phase !== "done" && (
        <motion.div
          className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-[#0a0a0a]"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Film grain on loading */}
          <div className="pointer-events-none fixed inset-0 opacity-[0.06] mix-blend-overlay"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E")`,
              backgroundRepeat: "repeat",
            }}
          />

          {/* Logo */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8, filter: "blur(10px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="relative mb-10"
          >
            <div className="flex size-20 items-center justify-center rounded-2xl border border-[#3ecf8e]/20 bg-[#3ecf8e]/5">
              <Shield className="size-10 text-[#3ecf8e]" />
            </div>
            {/* Glow */}
            <div className="absolute inset-0 rounded-2xl bg-[#3ecf8e]/10 blur-2xl" />
          </motion.div>

          {/* Title */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: phase === "loading" ? 1 : 0, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="text-center"
          >
            <h1
              className="text-5xl font-normal tracking-[0.15em] text-[#fafafa] sm:text-6xl"
              style={{ fontFamily: "var(--font-bebas)" }}
            >
              API VAULT
            </h1>
            <p className="mt-2 text-xs font-mono uppercase tracking-[0.3em] text-[#898989]">
              Pro Edition
            </p>
          </motion.div>

          {/* Progress bar */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: phase === "loading" ? 1 : 0 }}
            transition={{ duration: 0.3, delay: 0.6 }}
            className="mt-12 w-64 sm:w-80"
          >
            <div className="h-[2px] w-full overflow-hidden rounded-full bg-[#1a1a1a]">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-[#3ecf8e] to-[#2dd4bf]"
                initial={{ width: "0%" }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.3, ease: "easeOut" }}
              />
            </div>
            <div className="mt-3 flex justify-between text-[10px] font-mono uppercase tracking-wider text-[#4a4a4a]">
              <span>Loading</span>
              <span>{Math.round(progress)}%</span>
            </div>
          </motion.div>

          {/* Film strip decoration */}
          <div className="absolute bottom-0 left-0 right-0 overflow-hidden">
            <div className="film-strip justify-center px-4">
              {Array.from({ length: 60 }).map((_, i) => (
                <div key={i} className="hole" />
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
