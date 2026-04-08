"use client";

import { Sparkles } from "lucide-react";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-auto w-full border-t border-[#1e1e1e] bg-[#0a0a0a]">
      <div className="mx-auto flex h-12 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left — Branding */}
        <div className="flex items-center gap-2 text-xs text-[#898989]">
          <span className="size-1.5 rounded-full bg-[#3ecf8e]" />
          <span>
            © {currentYear}{" "}
            <span className="text-[#fafafa]">API Vault</span>
          </span>
        </div>

        {/* Center — Links */}
        <div className="hidden sm:flex items-center gap-4 text-xs text-[#898989]">
          <a href="#" className="hover:text-[#3ecf8e] transition-colors">
            Docs
          </a>
          <a href="#" className="hover:text-[#3ecf8e] transition-colors">
            Privacy
          </a>
          <a href="#" className="hover:text-[#3ecf8e] transition-colors">
            Terms
          </a>
        </div>

        {/* Right — AI Powered */}
        <div className="flex items-center gap-1.5 text-xs text-[#898989]">
          <Sparkles className="size-3" />
          <span>Propulsé par Luymas AI</span>
        </div>
      </div>
    </footer>
  );
}
