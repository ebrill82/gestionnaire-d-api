"use client";

import React from "react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import {
  Shield,
  Globe,
  Zap,
  Star,
  ExternalLink,
  Clock,
  GitBranch,
  ChevronDown,
  ChevronUp,
  Heart,
  Trash2,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import type { ApiEntryWithAnalysis, ApiCategory } from "@/types/api";
import { CATEGORY_LABELS, CATEGORY_COLORS } from "@/types/api";

/* ------------------------------------------------------------------ */
/*  Props                                                              */
/* ------------------------------------------------------------------ */

interface ApiCardProps {
  api: ApiEntryWithAnalysis;
  onSelect: (id: string) => void;
  onDelete?: (id: string) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (id: string) => void;
  index?: number;
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

const STATUS_CONFIG: Record<
  string,
  { label: string; className: string }
> = {
  pending: {
    label: "En attente",
    className:
      "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-950 dark:text-yellow-300 dark:border-yellow-800",
  },
  analyzing: {
    label: "Analyse en cours",
    className:
      "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800",
  },
  completed: {
    label: "Terminé",
    className:
      "bg-green-100 text-green-800 border-green-200 dark:bg-green-950 dark:text-green-300 dark:border-green-800",
  },
  failed: {
    label: "Échoué",
    className:
      "bg-red-100 text-red-800 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800",
  },
};

function getMaturityColor(score: number): string {
  if (score <= 25) return "text-red-500";
  if (score <= 50) return "text-orange-500";
  if (score <= 75) return "text-yellow-600";
  return "text-green-600";
}

function getMaturityBg(score: number): string {
  if (score <= 25) return "bg-red-100 dark:bg-red-950";
  if (score <= 50) return "bg-orange-100 dark:bg-orange-950";
  if (score <= 75) return "bg-yellow-100 dark:bg-yellow-950";
  return "bg-green-100 dark:bg-green-950";
}

/* ------------------------------------------------------------------ */
/*  Feature Indicator                                                  */
/* ------------------------------------------------------------------ */

function FeatureIndicator({
  icon: Icon,
  label,
  active,
}: {
  icon: React.ElementType;
  label: string;
  active: boolean;
}) {
  return (
    <div className="flex items-center gap-1" title={label}>
      <Icon
        className={`h-3.5 w-3.5 transition-colors ${
          active ? "text-primary" : "text-muted-foreground/40"
        }`}
      />
      {active && (
        <span className="text-[11px] leading-none text-muted-foreground hidden sm:inline">
          {label}
        </span>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Score Bar                                                          */
/* ------------------------------------------------------------------ */

function ScoreBar({ score, label }: { score: number; label: string }) {
  const color = getMaturityColor(score);
  const bg = getMaturityBg(score);

  return (
    <div className="flex flex-col items-center gap-0.5">
      <div
        className={`flex h-8 w-8 items-center justify-center rounded-md ${bg} text-xs font-bold ${color}`}
      >
        {score}
      </div>
      <span className="text-[10px] text-muted-foreground leading-tight text-center">
        {label}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function ApiCard({
  api,
  onSelect,
  onDelete,
  isFavorite = false,
  onToggleFavorite,
  index = 0,
}: ApiCardProps) {
  const statusConfig = STATUS_CONFIG[api.status] ?? STATUS_CONFIG.pending;
  const categoryColor = CATEGORY_COLORS[api.category] ?? "#9ca3af";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10, transition: { duration: 0.2 } }}
      transition={{
        duration: 0.35,
        ease: "easeOut",
        delay: index * 0.05,
      }}
      whileHover={{
        y: -2,
        transition: { duration: 0.2 },
      }}
      className="group"
    >
      <Card
        className="relative overflow-hidden rounded-xl border transition-shadow duration-300 hover:shadow-lg hover:shadow-black/5 dark:hover:shadow-black/20 cursor-pointer bg-card"
        style={{ borderLeftWidth: 4, borderLeftColor: categoryColor }}
        onClick={() => onSelect(api.id)}
      >
        <CardContent className="flex flex-col gap-3 p-4">
          {/* ---- Header ---- */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <h3 className="font-semibold text-sm leading-tight truncate">
                {api.name}
              </h3>
              <Badge
                variant="outline"
                className={`text-[10px] px-1.5 py-0 h-5 whitespace-nowrap ${statusConfig.className}`}
              >
                {statusConfig.label}
              </Badge>
            </div>

            {onToggleFavorite && (
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0 hover:bg-transparent"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(api.id);
                }}
              >
                <Heart
                  className={`h-4 w-4 transition-all ${
                    isFavorite
                      ? "fill-red-500 text-red-500 scale-110"
                      : "text-muted-foreground/40 hover:text-red-400"
                  }`}
                />
              </Button>
            )}
          </div>

          {/* ---- Category label ---- */}
          <Badge
            variant="secondary"
            className="w-fit text-[10px] px-1.5 py-0 h-5"
            style={{
              backgroundColor: `${categoryColor}18`,
              color: categoryColor,
              borderColor: `${categoryColor}30`,
            }}
          >
            {CATEGORY_LABELS[api.category]}
          </Badge>

          {/* ---- Description ---- */}
          {api.description && (
            <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
              {api.description}
            </p>
          )}

          {/* ---- Tags ---- */}
          {api.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {api.tags.slice(0, 4).map((tag) => (
                <Badge
                  key={tag.id}
                  variant="outline"
                  className="text-[10px] px-1.5 py-0 h-5 font-normal"
                  style={{
                    borderColor: tag.color ? `${tag.color}50` : undefined,
                    color: tag.color || undefined,
                  }}
                >
                  {tag.name}
                </Badge>
              ))}
              {api.tags.length > 4 && (
                <span className="text-[10px] text-muted-foreground self-center">
                  +{api.tags.length - 4}
                </span>
              )}
            </div>
          )}

          {/* ---- Feature indicators ---- */}
          <div className="flex items-center gap-3 text-muted-foreground">
            <FeatureIndicator
              icon={Shield}
              label="Auth"
              active={api.hasAuth}
            />
            <FeatureIndicator
              icon={Clock}
              label="Rate limit"
              active={api.hasRateLimit}
            />
            <FeatureIndicator
              icon={api.hasPagination ? ChevronUp : ChevronDown}
              label="Pagination"
              active={api.hasPagination}
            />
            <FeatureIndicator
              icon={Zap}
              label="Webhooks"
              active={api.hasWebhooks}
            />
            <FeatureIndicator
              icon={Globe}
              label={`${api.endpointCount} endpoints`}
              active={api.endpointCount > 0}
            />
          </div>

          {/* ---- Footer: scores + date + actions ---- */}
          <div className="flex items-center justify-between pt-1 border-t border-border/50">
            <div className="flex items-center gap-3">
              <ScoreBar score={api.maturityScore} label="Maturité" />
              <ScoreBar score={api.qualityScore} label="Qualité" />
            </div>

            <div className="flex flex-col items-end gap-1">
              <span className="text-[10px] text-muted-foreground">
                {format(new Date(api.createdAt), "d MMM yyyy", {
                  locale: fr,
                })}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-[11px] text-primary hover:text-primary hover:bg-primary/10"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect(api.id);
                  }}
                >
                  Voir détails
                  <ExternalLink className="ml-1 h-3 w-3" />
                </Button>
                {onDelete && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-muted-foreground/50 hover:text-destructive hover:bg-destructive/10"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(api.id);
                    }}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
