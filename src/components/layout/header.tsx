"use client";

import { useState } from "react";
import { useTheme } from "next-themes";
import { useSession, signOut } from "next-auth/react";
import { motion } from "framer-motion";
import {
  Menu,
  Radar,
  Plus,
  BarChart3,
  Library,
  Sparkles,
  Moon,
  Sun,
  Github,
  Shield,
  Bot,
  LogIn,
  LogOut,
  User as UserIcon,
  ChevronDown,
  Cloud,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/index";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetClose,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import LoginModal from "@/components/auth/login-modal";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type TabKey =
  | "dashboard"
  | "vodi"
  | "library"
  | "discover"
  | "submit"
  | "ibm"
  | "admin";

interface NavItem {
  key: TabKey;
  label: string;
  icon: React.ReactNode;
  adminOnly?: boolean;
}

// ---------------------------------------------------------------------------
// Navigation configuration
// ---------------------------------------------------------------------------

const navItems: NavItem[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    icon: <BarChart3 className="size-4" />,
  },
  {
    key: "vodi",
    label: "Vodi AI",
    icon: <Bot className="size-4" />,
  },
  {
    key: "library",
    label: "Library",
    icon: <Library className="size-4" />,
  },
  {
    key: "discover",
    label: "Discover",
    icon: <Radar className="size-4" />,
  },
  {
    key: "submit",
    label: "Submit",
    icon: <Plus className="size-4" />,
  },
  {
    key: "ibm",
    label: "IBM Cloud",
    icon: <Cloud className="size-4" />,
    adminOnly: true,
  },
  {
    key: "admin",
    label: "Admin",
    icon: <Shield className="size-4" />,
    adminOnly: true,
  },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getInitials(name?: string | null, email?: string | null): string {
  if (name) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }
  if (email) {
    return email.slice(0, 2).toUpperCase();
  }
  return "??";
}

function getRoleBadgeColor(role?: string): string {
  switch (role) {
    case "SUPERADMIN":
      return "bg-[#3ecf8e]/15 text-[#3ecf8e] border-[#3ecf8e]/30";
    case "ADMIN":
      return "bg-[#3ecf8e]/10 text-[#3ecf8e] border-[#3ecf8e]/20";
    default:
      return "bg-[#1c1c1c] text-[#a1a1a1] border-[#2e2e2e]";
  }
}

function getRoleLabel(role?: string): string {
  switch (role) {
    case "SUPERADMIN":
      return "Super Admin";
    case "ADMIN":
      return "Admin";
    default:
      return "User";
  }
}

// ---------------------------------------------------------------------------
// ThemeToggle
// ---------------------------------------------------------------------------

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useState(() => {
    setMounted(true);
  });

  if (!mounted) {
    return (
      <Button variant="ghost" size="icon" className="size-8" disabled>
        <Sun className="size-4" />
      </Button>
    );
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-[#a1a1a1] hover:text-[#fafafa]"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? (
              <Sun className="size-4" />
            ) : (
              <Moon className="size-4" />
            )}
            <span className="sr-only">Toggle theme</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>{theme === "dark" ? "Light mode" : "Dark mode"}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

// ---------------------------------------------------------------------------
// UserMenu
// ---------------------------------------------------------------------------

function UserMenu({ onLoginClick }: { onLoginClick: () => void }) {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return (
      <div className="flex size-8 items-center justify-center">
        <div className="size-4 animate-pulse rounded-full bg-[#2e2e2e]" />
      </div>
    );
  }

  if (!session?.user) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="h-8 rounded-full border border-[#2e2e2e] bg-[#0f0f0f] px-4 text-xs font-medium text-[#fafafa] hover:border-[#fafafa] hover:bg-[#0f0f0f]"
        onClick={onLoginClick}
      >
        <LogIn className="mr-1.5 size-3.5" />
        Sign in
      </Button>
    );
  }

  const userName = session.user.name || session.user.email || "User";
  const userRole = (session.user as { role?: string }).role;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-8 gap-2 px-2 rounded-full">
          <Avatar className="size-6 border border-[#3ecf8e]/30">
            <AvatarFallback className="bg-[#3ecf8e]/10 text-[#3ecf8e] text-[10px] font-medium">
              {getInitials(session.user.name, session.user.email)}
            </AvatarFallback>
          </Avatar>
          <span className="hidden md:inline text-xs font-medium text-[#fafafa] max-w-[100px] truncate">
            {userName}
          </span>
          <ChevronDown className="size-3 text-[#898989] hidden md:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52 border-[#2e2e2e] bg-[#171717]">
        <DropdownMenuLabel className="flex items-center gap-3 py-2.5">
          <Avatar className="size-8 border border-[#3ecf8e]/30">
            <AvatarFallback className="bg-[#3ecf8e]/10 text-[#3ecf8e] text-xs font-medium">
              {getInitials(session.user.name, session.user.email)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate text-[#fafafa]">{userName}</p>
            <p className="text-xs text-[#898989] truncate">
              {session.user.email}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-[#2e2e2e]" />
        <div className="px-2 py-1.5">
          <Badge
            variant="outline"
            className={cn(
              "text-[10px] w-full justify-center",
              getRoleBadgeColor(userRole)
            )}
          >
            {getRoleLabel(userRole)}
          </Badge>
        </div>
        <DropdownMenuSeparator className="bg-[#2e2e2e]" />
        <DropdownMenuItem className="gap-2 text-sm text-[#fafafa] focus:bg-[#1c1c1c] cursor-pointer">
          <UserIcon className="size-4" />
          Mon profil
        </DropdownMenuItem>
        <DropdownMenuSeparator className="bg-[#2e2e2e]" />
        <DropdownMenuItem
          className="gap-2 text-sm text-[#ef4444] focus:text-[#ef4444] focus:bg-[#ef4444]/10 cursor-pointer"
          onClick={() => signOut({ callbackUrl: "/" })}
        >
          <LogOut className="size-4" />
          Se déconnecter
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ---------------------------------------------------------------------------
// DesktopNav
// ---------------------------------------------------------------------------

function DesktopNav() {
  const activeTab = useUiStore((s) => s.activeTab);
  const setActiveTab = useUiStore((s) => s.setActiveTab);
  const { data: session } = useSession();
  const userRole = (session?.user as { role?: string })?.role;

  const visibleNavItems = navItems.filter((item) => {
    if (item.adminOnly) {
      return userRole === "ADMIN" || userRole === "SUPERADMIN";
    }
    return true;
  });

  return (
    <nav className="hidden lg:flex items-center gap-1">
      {visibleNavItems.map((item) => {
        const isActive = activeTab === item.key;
        return (
          <TooltipProvider key={item.key}>
            <Tooltip>
              <TooltipTrigger asChild>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setActiveTab(item.key)}
                  className={cn(
                    "relative flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-lg transition-colors",
                    isActive
                      ? "text-[#fafafa] bg-[#1c1c1c] border border-[#2e2e2e]"
                      : "text-[#898989] hover:text-[#fafafa] hover:bg-[#1c1c1c]"
                  )}
                >
                  {item.icon}
                  <span className="hidden xl:inline">{item.label}</span>
                </motion.button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{item.label}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        );
      })}
    </nav>
  );
}

// ---------------------------------------------------------------------------
// MobileNav
// ---------------------------------------------------------------------------

function MobileNav({ onLoginClick }: { onLoginClick: () => void }) {
  const [open, setOpen] = useState(false);
  const activeTab = useUiStore((s) => s.activeTab);
  const setActiveTab = useUiStore((s) => s.setActiveTab);
  const { data: session } = useSession();
  const userRole = (session?.user as { role?: string })?.role;

  const visibleNavItems = navItems.filter((item) => {
    if (item.adminOnly) {
      return userRole === "ADMIN" || userRole === "SUPERADMIN";
    }
    return true;
  });

  const handleTabChange = (tab: TabKey) => {
    setActiveTab(tab);
    setOpen(false);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden size-8 text-[#a1a1a1] hover:text-[#fafafa]">
          <Menu className="size-4" />
          <span className="sr-only">Menu</span>
        </Button>
      </SheetTrigger>

      <SheetContent side="left" className="w-64 border-[#2e2e2e] bg-[#111111]">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-[#3ecf8e]" />
            <span className="text-sm font-medium text-[#fafafa]">
              API Vault
            </span>
          </SheetTitle>
          <SheetDescription className="text-xs text-[#898989]">
            API management platform
          </SheetDescription>
        </SheetHeader>

        {/* User info */}
        {session?.user && (
          <div className="px-4 pt-4 pb-1">
            <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-[#1c1c1c] border border-[#2e2e2e]">
              <Avatar className="size-8 border border-[#3ecf8e]/30">
                <AvatarFallback className="bg-[#3ecf8e]/10 text-[#3ecf8e] text-xs font-medium">
                  {getInitials(session.user.name, session.user.email)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate text-[#fafafa]">
                  {session.user.name || session.user.email}
                </p>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[9px] mt-0.5",
                    getRoleBadgeColor(userRole)
                  )}
                >
                  {getRoleLabel(userRole)}
                </Badge>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex flex-col gap-0.5 px-3 mt-4">
          {visibleNavItems.map((item) => {
            const isActive = activeTab === item.key;
            return (
              <SheetClose asChild key={item.key}>
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleTabChange(item.key)}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors",
                    isActive
                      ? "text-[#fafafa] bg-[#1c1c1c] border border-[#2e2e2e]"
                      : "text-[#898989] hover:text-[#fafafa] hover:bg-[#1c1c1c]"
                  )}
                >
                  {item.icon}
                  {item.label}
                </motion.button>
              </SheetClose>
            );
          })}
        </nav>

        {!session?.user && (
          <div className="px-3 mt-4">
            <SheetClose asChild>
              <Button
                variant="ghost"
                className="w-full h-9 text-sm text-[#fafafa] border border-[#2e2e2e] bg-[#0f0f0f] hover:bg-[#1c1c1c] rounded-full"
                onClick={onLoginClick}
              >
                <LogIn className="size-4 mr-2" />
                Sign in
              </Button>
            </SheetClose>
          </div>
        )}

        <div className="mt-auto px-4 pb-4">
          <div className="flex items-center gap-2 text-xs text-[#898989]">
            <Sparkles className="size-3" />
            <span>Propulsé par Luymas AI</span>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// Header (main export)
// ---------------------------------------------------------------------------

export default function Header() {
  const [loginOpen, setLoginOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-[#1e1e1e] bg-[#0a0a0a]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-12 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Left — Logo + Mobile trigger */}
          <div className="flex items-center gap-3">
            <MobileNav onLoginClick={() => setLoginOpen(true)} />
            <button
              onClick={() => useUiStore.getState().setAppMode("landing")}
              className="flex items-center gap-2"
            >
              <span className="size-2 rounded-full bg-[#3ecf8e]" />
              <span className="text-sm font-medium text-[#fafafa] tracking-tight">
                API Vault
              </span>
            </button>
          </div>

          {/* Center — Desktop Navigation */}
          <DesktopNav />

          {/* Right — Actions */}
          <div className="flex items-center gap-1.5">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-[#898989] hover:text-[#fafafa]"
                  >
                    <Github className="size-4" />
                    <span className="sr-only">GitHub</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Source code</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <ThemeToggle />
            <UserMenu onLoginClick={() => setLoginOpen(true)} />
          </div>
        </div>
      </header>

      <LoginModal
        open={loginOpen}
        onOpenChange={setLoginOpen}
        onSuccess={() => {
          // Session will update automatically
        }}
      />
    </>
  );
}
