"use client";

import { useState, useRef, useEffect, useCallback, type KeyboardEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bot,
  Send,
  Plus,
  Menu,
  X,
  MessageSquare,
  Clock,
  Sparkles,
  BookmarkPlus,
  Zap,
  Shield,
  TrendingUp,
  Brain,
  ChevronRight,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// ─── Types ──────────────────────────────────────────────────────────────────

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
  reasoning?: string;
  source?: string;
}

interface ChatConversation {
  id: string;
  title: string;
  lastMessage: string;
  timestamp: string;
  messageCount: number;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function generateId(): string {
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function timeAgo(dateInput: Date | string): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return "à l'instant";
  if (diffMin < 60) return `il y a ${diffMin} min`;
  if (diffHour < 24) return `il y a ${diffHour} h`;
  if (diffDay < 7) return `il y a ${diffDay} j`;
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

// ─── Quick Actions ───────────────────────────────────────────────────────────

const QUICK_ACTIONS = [
  { label: "Analyser Stripe API", query: "Analyse l'API Stripe en détail", icon: "💳" },
  { label: "APIs IA gratuites", query: "Quelles sont les meilleures APIs d'intelligence artificielle gratuites ?", icon: "🤖" },
  { label: "APIs de paiement", query: "Compare les meilleures APIs de paiement disponibles", icon: "💰" },
  { label: "Analyser GitHub API", query: "Analyse l'API GitHub en profondeur", icon: "🐙" },
];

// ─── Sub-components ─────────────────────────────────────────────────────────

function VodiAvatar({ size = "sm" }: { size?: "sm" | "md" | "lg" }) {
  const sizeClasses = { sm: "size-8", md: "size-12", lg: "size-20" };
  const iconSizes = { sm: "size-4", md: "size-6", lg: "size-10" };

  return (
    <Avatar className={cn(sizeClasses[size])}>
      <AvatarFallback
        className={cn(
          "bg-gradient-to-br from-emerald-500 to-teal-600 text-white",
          size === "lg" && "from-emerald-500/90 to-teal-600/90"
        )}
      >
        <Bot className={iconSizes[size]} />
      </AvatarFallback>
    </Avatar>
  );
}

function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      className="flex items-start gap-3 px-4"
    >
      <VodiAvatar size="sm" />
      <div className="bg-muted rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="size-2 rounded-full bg-emerald-500/70"
              animate={{
                y: [0, -6, 0],
                opacity: [0.5, 1, 0.5],
              }}
              transition={{
                duration: 0.8,
                repeat: Infinity,
                delay: i * 0.15,
                ease: "easeInOut",
              }}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

function ReasoningBlock({ reasoning }: { reasoning: string }) {
  if (!reasoning || reasoning.length < 5) return null;

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      className="mb-2 mx-4"
    >
      <button
        onClick={(e) => {
          const el = e.currentTarget.nextElementSibling;
          if (el) el.classList.toggle("hidden");
          const arrow = e.currentTarget.querySelector(".arrow");
          if (arrow) arrow.classList.toggle("rotate-90");
        }}
        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
      >
        <ChevronRight className="size-3 arrow transition-transform duration-200" />
        <Brain className="size-3" />
        <span>Raisonnement de Vodi</span>
      </button>
      <div className="hidden mt-1 p-3 rounded-lg bg-muted/50 border border-border/40 text-xs text-muted-foreground leading-relaxed max-h-40 overflow-y-auto whitespace-pre-wrap">
        {reasoning.slice(0, 2000)}
        {reasoning.length > 2000 && "..."}
      </div>
    </motion.div>
  );
}

function ChatMessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className={cn("flex items-start gap-3 px-4", isUser ? "flex-row-reverse" : "flex-row")}
    >
      {!isUser && <VodiAvatar size="sm" />}

      <div className={cn("max-w-[80%] sm:max-w-[70%] space-y-1")}>
        {/* Reasoning block */}
        {!isUser && message.reasoning && <ReasoningBlock reasoning={message.reasoning} />}

        {/* Message bubble */}
        <div
          className={cn(
            "rounded-2xl shadow-sm",
            isUser
              ? "bg-gradient-to-br from-emerald-600 to-teal-600 text-white rounded-tr-sm px-4 py-2.5"
              : "bg-muted rounded-tl-sm px-4 py-2.5"
          )}
        >
          <div className="text-sm leading-relaxed whitespace-pre-wrap">
            {isUser ? (
              message.content
            ) : (
              <span className={cn(message.isStreaming && "after:content-['▍'] after:ml-0.5 after:animate-pulse")}>
                {message.content || " "}
              </span>
            )}
          </div>
        </div>

        {/* Timestamp + source */}
        <div
          className={cn(
            "flex items-center gap-1.5 text-[10px] text-muted-foreground px-1",
            isUser ? "justify-end" : "justify-start"
          )}
        >
          <Clock className="size-2.5" />
          <span>{timeAgo(message.timestamp)}</span>
          {!isUser && message.source && message.source !== "mock" && (
            <>
              <span>·</span>
              <Sparkles className="size-2.5" />
              <span>Luymas AI</span>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Sidebar ────────────────────────────────────────────────────────────────

function ConversationSidebar({
  conversations,
  selectedId,
  onSelect,
  onNew,
  isOpen,
  onClose,
}: {
  conversations: ChatConversation[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/50 md:hidden"
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      <motion.aside
        className={cn(
          "fixed md:static inset-y-0 left-0 z-50 md:z-auto w-72 border-r bg-card flex flex-col shrink-0",
          "md:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
        transition={{ type: "spring", damping: 25, stiffness: 200 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2.5">
            <VodiAvatar size="sm" />
            <div>
              <h2 className="text-sm font-bold">Vodi</h2>
              <div className="flex items-center gap-1.5">
                <span className="relative flex size-2">
                  <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75" />
                  <span className="relative size-2 rounded-full bg-emerald-500" />
                </span>
                <span className="text-[11px] text-muted-foreground">En ligne</span>
              </div>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden size-7"
            onClick={onClose}
          >
            <X className="size-4" />
          </Button>
        </div>

        {/* New conversation */}
        <div className="p-3">
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Button
              onClick={() => { onNew(); onClose(); }}
              className="w-full gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-sm"
              size="sm"
            >
              <Plus className="size-4" />
              Nouvelle conversation
            </Button>
          </motion.div>
        </div>

        {/* Conversations list */}
        <ScrollArea className="flex-1 px-2">
          <div className="space-y-0.5 pb-4">
            {conversations.length === 0 && (
              <div className="px-3 py-8 text-center">
                <MessageSquare className="size-6 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">Aucune conversation</p>
              </div>
            )}
            {conversations.map((conv) => (
              <motion.button
                key={conv.id}
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => { onSelect(conv.id); onClose(); }}
                className={cn(
                  "w-full flex flex-col gap-1 p-3 rounded-xl text-left transition-colors",
                  selectedId === conv.id
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    : "hover:bg-muted text-foreground"
                )}
              >
                <div className="flex items-center gap-2">
                  <MessageSquare className={cn("size-3.5 shrink-0", selectedId === conv.id ? "text-emerald-500" : "text-muted-foreground")} />
                  <span className="text-sm font-medium truncate">{conv.title}</span>
                </div>
                <p className="text-[11px] text-muted-foreground line-clamp-1">{conv.lastMessage}</p>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-muted-foreground">{timeAgo(conv.timestamp)}</span>
                  <span className="text-[10px] text-muted-foreground">·</span>
                  <span className="text-[10px] text-muted-foreground">{conv.messageCount} msg</span>
                </div>
              </motion.button>
            ))}
          </div>
        </ScrollArea>

        {/* Footer */}
        <div className="p-3 border-t">
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <Sparkles className="size-3" />
            <span>Propulsé par Luymas AI · GPT-OSS 120B</span>
          </div>
        </div>
      </motion.aside>
    </>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────

export default function VodiChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll
  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      const scrollEl = scrollRef.current?.querySelector("[data-radix-scroll-area-viewport]");
      scrollEl?.scrollTo({ top: scrollEl.scrollHeight, behavior: "smooth" });
    }, 50);
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, isLoading, scrollToBottom]);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 112) + "px";
  }, [inputValue]);

  // Load conversations from API on mount
  useEffect(() => {
    fetch("/api/chat")
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.conversations) {
          setConversations(data.conversations);
        }
      })
      .catch(() => {});
  }, []);

  const handleSend = useCallback(async () => {
    const trimmed = inputValue.trim();
    if (!trimmed || isLoading) return;

    // Add user message
    const userMsg: ChatMessage = {
      id: generateId(),
      role: "user",
      content: trimmed,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setIsLoading(true);

    // Create placeholder for assistant
    const assistantMsgId = generateId();
    setMessages((prev) => [
      ...prev,
      {
        id: assistantMsgId,
        role: "assistant",
        content: "",
        timestamp: new Date(),
        isStreaming: true,
      },
    ]);

    abortRef.current = new AbortController();

    try {
      // Build history (exclude the placeholder)
      const history = messages
        .filter((m) => m.role !== "assistant" || m.content.length > 0)
        .map((m) => ({ role: m.role, content: m.content }))
        .concat([{ role: "user" as const, content: trimmed }]);

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          conversationId: activeConvId || undefined,
          history: history.slice(-20),
        }),
        signal: abortRef.current.signal,
      });

      // Check if response is SSE (streaming) or JSON (mock/fallback)
      const contentType = response.headers.get("content-type") || "";

      if (contentType.includes("text/event-stream")) {
        // ─── SSE Streaming ───
        const reader = response.body?.getReader();
        if (!reader) throw new Error("Stream unavailable");

        const decoder = new TextDecoder();
        let buffer = "";
        let reasoning = "";
        let content = "";
        let convId = activeConvId;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            try {
              const event = JSON.parse(line.slice(6));

              if (event.type === "meta" && event.conversationId) {
                convId = event.conversationId;
                setActiveConvId(convId);
              }

              if (event.type === "reasoning") {
                reasoning = event.text;
              }

              if (event.type === "content") {
                content = event.text;
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMsgId
                      ? { ...m, content, reasoning, isStreaming: true }
                      : m
                  )
                );
              }

              if (event.type === "done") {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMsgId
                      ? {
                          ...m,
                          content: event.content || content,
                          reasoning,
                          isStreaming: false,
                          source: event.source || "vodi",
                        }
                      : m
                  )
                );

                // Refresh conversations list
                if (convId) {
                  fetch("/api/chat")
                    .then((r) => r.json())
                    .then((data) => {
                      if (data.success && data.conversations) {
                        setConversations(data.conversations);
                      }
                    })
                    .catch(() => {});
                }
              }
            } catch {
              // Ignore parse errors
            }
          }
        }
      } else {
        // ─── JSON Response (fallback) ───
        const data = await response.json();
        const responseContent = data.content || data.response || "Erreur de réponse";
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  content: responseContent,
                  isStreaming: false,
                  source: data.source || "mock",
                }
              : m
          )
        );

        if (data.conversationId) {
          setActiveConvId(data.conversationId);
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? { ...m, content: "Génération annulée.", isStreaming: false, source: "cancelled" }
              : m
          )
        );
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? { ...m, content: "Désolé, une erreur est survenue. Réessayez.", isStreaming: false, source: "error" }
              : m
          )
        );
      }
    } finally {
      setIsLoading(false);
      abortRef.current = null;
    }
  }, [inputValue, isLoading, messages, activeConvId]);

  const handleStop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  const handleQuickAction = useCallback(
    (query: string) => {
      // Clear current conversation and set query
      setMessages([]);
      setActiveConvId(null);
      setInputValue(query);

      // Auto-send after a short delay to let state settle
      setTimeout(() => {
        setInputValue("");
        // Directly call send logic with the query
        const trimmed = query.trim();
        if (!trimmed) return;

        const userMsg: ChatMessage = {
          id: generateId(),
          role: "user",
          content: trimmed,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, userMsg]);
        setIsLoading(true);

        const assistantMsgId = generateId();
        setMessages((prev) => [
          ...prev,
          {
            id: assistantMsgId,
            role: "assistant",
            content: "",
            timestamp: new Date(),
            isStreaming: true,
          },
        ]);

        abortRef.current = new AbortController();

        const history = [{ role: "user" as const, content: trimmed }];

        fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: trimmed, history }),
          signal: abortRef.current.signal,
        })
          .then((response) => {
            const contentType = response.headers.get("content-type") || "";

            if (contentType.includes("text/event-stream")) {
              const reader = response.body?.getReader();
              if (!reader) throw new Error("Stream unavailable");

              const decoder = new TextDecoder();
              let buffer = "";
              let reasoning = "";
              let content = "";
              let convId: string | null = null;

              const processStream = () => {
                reader.read().then(({ done, value }) => {
                  if (done) {
                    setMessages((prev) =>
                      prev.map((m) =>
                        m.id === assistantMsgId
                          ? { ...m, content: content || "Pas de réponse.", reasoning, isStreaming: false, source: "vodi" }
                          : m
                      )
                    );
                    if (convId) setActiveConvId(convId);
                    setIsLoading(false);
                    return;
                  }

                  buffer += decoder.decode(value, { stream: true });
                  const lines = buffer.split("\n");
                  buffer = lines.pop() || "";

                  for (const line of lines) {
                    if (!line.startsWith("data: ")) continue;
                    try {
                      const event = JSON.parse(line.slice(6));
                      if (event.type === "meta" && event.conversationId) convId = event.conversationId;
                      if (event.type === "reasoning") reasoning = event.text;
                      if (event.type === "content") {
                        content = event.text;
                        setMessages((prev) =>
                          prev.map((m) =>
                            m.id === assistantMsgId
                              ? { ...m, content, reasoning, isStreaming: true }
                              : m
                          )
                        );
                      }
                      if (event.type === "done") {
                        setMessages((prev) =>
                          prev.map((m) =>
                            m.id === assistantMsgId
                              ? { ...m, content: event.content || content, reasoning, isStreaming: false, source: event.source || "vodi" }
                              : m
                          )
                        );
                        if (convId) setActiveConvId(convId);
                      }
                    } catch { /* skip */ }
                  }

                  processStream();
                }).catch((err) => {
                  if (err.name !== "AbortError") {
                    setMessages((prev) =>
                      prev.map((m) =>
                        m.id === assistantMsgId
                          ? { ...m, content: "Désolé, une erreur est survenue. Réessayez.", isStreaming: false, source: "error" }
                          : m
                      )
                    );
                  }
                  setIsLoading(false);
                });
              };

              processStream();
            } else {
              return response.json().then((data) => {
                const responseContent = data.content || data.response || "Erreur de réponse";
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMsgId
                      ? { ...m, content: responseContent, isStreaming: false, source: data.source || "mock" }
                      : m
                  )
                );
                if (data.conversationId) setActiveConvId(data.conversationId);
              });
            }
          })
          .catch((err) => {
            if (err instanceof DOMException && err.name === "AbortError") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, content: "Génération annulée.", isStreaming: false, source: "cancelled" }
                    : m
                )
              );
            } else {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, content: "Désolé, une erreur est survenue. Réessayez.", isStreaming: false, source: "error" }
                    : m
                )
              );
            }
          })
          .finally(() => {
            setIsLoading(false);
            abortRef.current = null;
          });
      }, 100);
    },
    []
  );

  const handleNewConversation = useCallback(() => {
    setMessages([]);
    setActiveConvId(null);
  }, []);

  const hasMessages = messages.length > 0;

  return (
    <div className="h-[calc(100vh-3.5rem)] flex overflow-hidden bg-background">
      {/* ─── Left Sidebar ─── */}
      <ConversationSidebar
        conversations={conversations}
        selectedId={activeConvId}
        onSelect={setActiveConvId}
        onNew={handleNewConversation}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* ─── Center: Chat Area ─── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Chat header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b bg-card/60 backdrop-blur-sm shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden size-8"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="size-4" />
          </Button>

          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <VodiAvatar size="sm" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold truncate">Vodi</h3>
                <span className="relative flex size-1.5">
                  <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75" />
                  <span className="relative size-1.5 rounded-full bg-emerald-500" />
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground truncate">
                Agent IA d&apos;analyse d&apos;APIs · GPT-OSS 120B
              </p>
            </div>
          </div>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 text-muted-foreground"
                  onClick={handleNewConversation}
                >
                  <Plus className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">Nouvelle conversation</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        {/* Chat messages / empty state */}
        <div className="flex-1 overflow-hidden">
          <AnimatePresence mode="wait">
            {!hasMessages ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col items-center justify-center px-4 py-8"
              >
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                  className="mb-6"
                >
                  <div className="relative">
                    <div className="size-20 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                      <Bot className="size-10 text-white" />
                    </div>
                    <div className="absolute -bottom-0.5 -right-0.5 flex size-6 items-center justify-center rounded-full bg-card border-2 border-emerald-500">
                      <Sparkles className="size-3 text-emerald-500" />
                    </div>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ y: 12, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.15, duration: 0.4 }}
                  className="text-center max-w-md mb-2"
                >
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                    Bonjour ! Je suis{" "}
                    <span className="bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                      Vodi
                    </span>
                  </h2>
                </motion.div>

                <motion.p
                  initial={{ y: 8, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.25, duration: 0.4 }}
                  className="text-sm text-muted-foreground text-center max-w-md mb-8 leading-relaxed"
                >
                  Je suis votre agent IA d&apos;analyse d&apos;APIs, propulsé par Luymas AI.
                  Envoyez-moi une URL d&apos;API, un nom de service, ou décrivez ce que vous cherchez.
                </motion.p>

                <motion.div
                  initial={{ y: 12, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.35, duration: 0.4 }}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg"
                >
                  {QUICK_ACTIONS.map((action) => (
                    <motion.button
                      key={action.label}
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => handleQuickAction(action.query)}
                      className="flex items-center gap-2.5 p-3 rounded-xl border border-border/60 bg-card/50 hover:bg-muted/50 hover:border-emerald-500/20 transition-colors text-left group"
                    >
                      <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 shrink-0 group-hover:bg-emerald-500/15 transition-colors text-base">
                        {action.icon}
                      </div>
                      <span className="text-xs font-medium leading-tight">{action.label}</span>
                    </motion.button>
                  ))}
                </motion.div>
              </motion.div>
            ) : (
              <motion.div
                key="messages"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full"
              >
                <ScrollArea ref={scrollRef} className="h-full">
                  <div className="py-4 space-y-4">
                    {messages.map((msg) => (
                      <ChatMessageBubble key={msg.id} message={msg} />
                    ))}
                    <AnimatePresence>
                      {isLoading && messages[messages.length - 1]?.content === "" && <TypingIndicator />}
                    </AnimatePresence>
                  </div>
                </ScrollArea>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ─── Input Area ─── */}
        <div className="shrink-0 border-t bg-card/80 backdrop-blur-xl">
          <div className="mx-auto max-w-3xl px-4 py-3">
            <div className="flex items-end gap-2">
              <div className="flex-1 relative">
                <Textarea
                  ref={textareaRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Écrivez votre message... (Entrée pour envoyer)"
                  disabled={isLoading}
                  className="min-h-[44px] max-h-[112px] resize-none rounded-xl pr-3 text-sm leading-relaxed bg-muted/50 border-border/60 focus-visible:border-emerald-500/40 focus-visible:ring-emerald-500/20"
                  rows={1}
                />
              </div>

              <AnimatePresence mode="wait">
                {isLoading ? (
                  <motion.div
                    key="stop"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                  >
                    <Button
                      onClick={handleStop}
                      size="icon"
                      className="size-11 shrink-0 rounded-xl bg-red-500 hover:bg-red-600 text-white shadow-md"
                    >
                      <X className="size-4" />
                      <span className="sr-only">Arrêter</span>
                    </Button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="send"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Button
                      onClick={handleSend}
                      disabled={!inputValue.trim()}
                      size="icon"
                      className="size-11 shrink-0 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-md shadow-emerald-500/20 disabled:opacity-40 disabled:shadow-none"
                    >
                      <Send className="size-4" />
                      <span className="sr-only">Envoyer</span>
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <p className="text-[10px] text-muted-foreground mt-2 text-center">
              Vodi · GPT-OSS 120B via NVIDIA · Appuyez sur Entrée pour envoyer, Shift+Entrée pour un saut de ligne
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
