"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  LayoutGrid,
  List,
  SlidersHorizontal,
  X,
  RefreshCw,
  Database,
  Plus,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Slider } from "@/components/ui/slider";

import { useUiStore, useFilterStore, useApiStore } from "@/stores/index";
import type { ApiEntryWithAnalysis } from "@/types/api";
import { CATEGORY_LABELS, ALL_CATEGORIES, CATEGORY_COLORS } from "@/types/api";
import ApiCard from "@/components/library/api-card";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface ApiEntriesResponse {
  success: boolean;
  data: ApiEntryWithAnalysis[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const PAGE_SIZE = 12;

const STATUS_LIST = [
  { value: "pending", label: "En attente", color: "bg-yellow-400" },
  { value: "analyzing", label: "En cours", color: "bg-blue-400" },
  { value: "completed", label: "Terminé", color: "bg-green-400" },
  { value: "failed", label: "Échoué", color: "bg-red-400" },
] as const;

/* ------------------------------------------------------------------ */
/*  Skeleton Card                                                      */
/* ------------------------------------------------------------------ */

function SkeletonCard() {
  return (
    <div className="rounded-xl border p-4 space-y-3">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-5 w-20 rounded-full" />
      </div>
      <Skeleton className="h-4 w-20 rounded-full" />
      <div className="space-y-1.5">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-3/4" />
      </div>
      <div className="flex gap-1.5">
        <Skeleton className="h-5 w-14 rounded-full" />
        <Skeleton className="h-5 w-14 rounded-full" />
        <Skeleton className="h-5 w-10 rounded-full" />
      </div>
      <div className="flex gap-3">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-16" />
      </div>
      <div className="flex items-center justify-between pt-2 border-t">
        <div className="flex gap-3">
          <Skeleton className="h-8 w-8 rounded-md" />
          <Skeleton className="h-8 w-8 rounded-md" />
        </div>
        <Skeleton className="h-6 w-20" />
      </div>
    </div>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Empty State                                                        */
/* ------------------------------------------------------------------ */

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center justify-center py-20 gap-6"
    >
      <div className="relative">
        <div className="h-32 w-32 rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center">
          <Database className="h-14 w-14 text-primary/30" />
        </div>
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-2 -right-2"
        >
          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
            <Plus className="h-4 w-4 text-primary/50" />
          </div>
        </motion.div>
      </div>

      <div className="text-center space-y-2 max-w-sm">
        <h3 className="text-lg font-semibold text-foreground">
          Aucune API trouvée
        </h3>
        <p className="text-sm text-muted-foreground">
          Commencez par ajouter votre première API pour explorer et analyser
          ses fonctionnalités.
        </p>
      </div>

      <Button onClick={onAdd} className="gap-2">
        <Plus className="h-4 w-4" />
        Ajouter votre première API
      </Button>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Component                                                     */
/* ------------------------------------------------------------------ */

export default function ApiLibraryGrid() {
  const queryClient = useQueryClient();
  const { setActiveTab } = useUiStore();
  const filterStore = useFilterStore();
  const { removeApi } = useApiStore();

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [localSearch, setLocalSearch] = useState(filterStore.search);

  /* ---- Debounced search (also resets page) ---- */
  const handleSearchChange = useCallback(
    (value: string) => {
      setLocalSearch(value);
      setPage(1);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        filterStore.setSearch(value);
      }, 300);
    },
    [filterStore]
  );

  /* ---- Wrapped filter handlers (each resets page) ---- */
  const handleToggleCategory = useCallback(
    (cat: (typeof filterStore.categories)[number]) => {
      filterStore.toggleCategory(cat);
      setPage(1);
    },
    [filterStore]
  );

  const handleToggleStatus = useCallback(
    (s: (typeof filterStore.status)[number]) => {
      filterStore.toggleStatus(s);
      setPage(1);
    },
    [filterStore]
  );

  const handleMinScoreChange = useCallback(
    (v: number) => {
      filterStore.setMinScore(v);
      setPage(1);
    },
    [filterStore]
  );

  const handleSortChange = useCallback(
    (v: string) => {
      filterStore.setSortBy(v as typeof filterStore.sortBy);
      setPage(1);
    },
    [filterStore]
  );

  /* ---- Build query params ---- */
  const queryParams = useMemo(() => {
    const params = new URLSearchParams();
    if (filterStore.search) params.set("search", filterStore.search);
    if (filterStore.categories.length > 0)
      params.set("categories", filterStore.categories.join(","));
    if (filterStore.status.length > 0)
      params.set("status", filterStore.status.join(","));
    params.set("sortBy", filterStore.sortBy);
    params.set("sortOrder", filterStore.sortOrder);
    if (filterStore.minScore > 0) params.set("minScore", String(filterStore.minScore));
    params.set("page", String(page));
    params.set("limit", String(PAGE_SIZE));
    return params.toString();
  }, [
    filterStore.search,
    filterStore.categories,
    filterStore.status,
    filterStore.sortBy,
    filterStore.sortOrder,
    filterStore.minScore,
    page,
  ]);

  /* ---- Fetch data ---- */
  const { data, isLoading, isError, isFetching, refetch } = useQuery<ApiEntriesResponse>({
    queryKey: ["api-entries", queryParams],
    queryFn: async () => {
      const res = await fetch(`/api/api-entries?${queryParams}`);
      if (!res.ok) throw new Error("Erreur de chargement");
      return res.json();
    },
    placeholderData: (prev) => prev,
  });

  const apis: ApiEntryWithAnalysis[] = data?.data ?? [];
  const totalItems = data?.pagination?.total ?? 0;
  const totalPages = data?.pagination?.totalPages ?? 1;

  /* ---- Sync to local store ---- */
  useEffect(() => {
    if (data?.data) {
      useApiStore.getState().setApis(data.data, totalItems);
    }
  }, [data, totalItems]);

  /* ---- Check if all loaded ---- */
  const allLoaded = totalPages > 0 && page >= totalPages;

  /* ---- Handlers ---- */
  const handleDelete = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/api-entries?id=${id}`, { method: "DELETE" });
        if (res.ok) {
          removeApi(id);
          queryClient.invalidateQueries({ queryKey: ["api-entries"] });
        }
      } catch {
        // silently fail
      }
    },
    [removeApi, queryClient]
  );

  const handleToggleFavorite = useCallback(
    async (id: string) => {
      try {
        await fetch(`/api/api-entries/${id}/favorite`, { method: "POST" });
        queryClient.invalidateQueries({ queryKey: ["api-entries"] });
      } catch {
        // silently fail
      }
    },
    [queryClient]
  );

  const handleSelect = useCallback(
    (id: string) => {
      useUiStore.getState().setSelectedApiId(id);
    },
    []
  );

  const handleLoadMore = useCallback(() => {
    setPage((p) => p + 1);
  }, []);

  const handleReset = useCallback(() => {
    filterStore.resetFilters();
    setLocalSearch("");
    setPage(1);
  }, [filterStore]);

  const handleAddApi = useCallback(() => {
    setActiveTab("submit");
  }, [setActiveTab]);

  /* ---- Has active filters ---- */
  const hasActiveFilters =
    filterStore.categories.length > 0 ||
    filterStore.status.length > 0 ||
    filterStore.minScore > 0 ||
    filterStore.search.length > 0;

  /* ---- Render ---- */
  return (
    <div className="flex flex-col gap-4">
      {/* ========== Top Bar ========== */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
      >
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher une API..."
            value={localSearch}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-9 h-9"
          />
          {localSearch && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6"
              onClick={() => handleSearchChange("")}
            >
              <X className="h-3 w-3" />
            </Button>
          )}
        </div>

        {/* Sort */}
        <Select
          value={filterStore.sortBy}
          onValueChange={handleSortChange}
        >
          <SelectTrigger className="w-full sm:w-[170px] h-9">
            <SelectValue placeholder="Trier par" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recent">Plus récent</SelectItem>
            <SelectItem value="name">Nom</SelectItem>
            <SelectItem value="score">Score</SelectItem>
            <SelectItem value="endpoints">Endpoints</SelectItem>
          </SelectContent>
        </Select>

        {/* View mode toggle */}
        <div className="flex items-center border rounded-md overflow-hidden">
          <Button
            variant={filterStore.viewMode === "grid" ? "default" : "ghost"}
            size="icon"
            className="h-9 w-9 rounded-none"
            onClick={() => filterStore.setViewMode("grid")}
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
          <Button
            variant={filterStore.viewMode === "list" ? "default" : "ghost"}
            size="icon"
            className="h-9 w-9 rounded-none"
            onClick={() => filterStore.setViewMode("list")}
          >
            <List className="h-4 w-4" />
          </Button>
        </div>

        {/* Filter toggle + Reset */}
        <div className="flex items-center gap-2">
          <Button
            variant={hasActiveFilters ? "default" : "outline"}
            size="sm"
            className="h-9 gap-1.5"
            onClick={() => setFiltersOpen((o) => !o)}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline">Filtres</span>
            {hasActiveFilters && (
              <span className="ml-1 h-4 w-4 rounded-full bg-primary-foreground text-primary text-[10px] flex items-center justify-center font-bold">
                {filterStore.categories.length + filterStore.status.length + (filterStore.minScore > 0 ? 1 : 0)}
              </span>
            )}
          </Button>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              onClick={handleReset}
              title="Réinitialiser les filtres"
            >
              <X className="h-4 w-4" />
            </Button>
          )}

          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9"
            onClick={() => refetch()}
            disabled={isFetching}
            title="Actualiser"
          >
            <RefreshCw
              className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
            />
          </Button>
        </div>
      </motion.div>

      {/* ========== Filter Section (collapsible) ========== */}
      <AnimatePresence>
        {filtersOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="rounded-xl border bg-card p-4 space-y-4">
              {/* Categories */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Catégories
                </label>
                <ScrollArea className="w-full">
                  <div className="flex gap-2 pb-2">
                    {ALL_CATEGORIES.map((cat) => {
                      const isActive = filterStore.categories.includes(cat);
                      const color = CATEGORY_COLORS[cat];
                      return (
                        <motion.button
                          key={cat}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleToggleCategory(cat)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all whitespace-nowrap"
                          style={{
                            backgroundColor: isActive
                              ? `${color}18`
                              : "transparent",
                            borderColor: isActive
                              ? `${color}50`
                              : "hsl(var(--border))",
                            color: isActive ? color : "hsl(var(--muted-foreground))",
                          }}
                        >
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: color }}
                          />
                          {CATEGORY_LABELS[cat]}
                        </motion.button>
                      );
                    })}
                  </div>
                  <ScrollBar orientation="horizontal" />
                </ScrollArea>
              </div>

              {/* Status */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Statut
                </label>
                <div className="flex flex-wrap gap-2">
                  {STATUS_LIST.map((s) => {
                    const isActive = filterStore.status.includes(s.value);
                    return (
                      <motion.button
                        key={s.value}
                        whileTap={{ scale: 0.95 }}
                        onClick={() =>
                          handleToggleStatus(
                            s.value as typeof filterStore.status[number]
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all"
                        style={{
                          backgroundColor: isActive
                            ? `${s.color}18`
                            : "transparent",
                          borderColor: isActive
                            ? `${s.color}60`
                            : "hsl(var(--border))",
                          color: isActive
                            ? "hsl(var(--foreground))"
                            : "hsl(var(--muted-foreground))",
                        }}
                      >
                        <span
                          className={`h-2 w-2 rounded-full shrink-0 ${s.color}`}
                        />
                        {s.label}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Min Score Slider */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Score minimum
                  </label>
                  <span className="text-sm font-semibold tabular-nums text-primary">
                    {filterStore.minScore}
                  </span>
                </div>
                <Slider
                  value={[filterStore.minScore]}
                  onValueChange={([v]) => handleMinScoreChange(v)}
                  min={0}
                  max={100}
                  step={5}
                  className="w-full"
                />
                <div className="flex justify-between text-[10px] text-muted-foreground">
                  <span>0</span>
                  <span>25</span>
                  <span>50</span>
                  <span>75</span>
                  <span>100</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ========== Results Count ========== */}
      {!isLoading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center justify-between text-sm text-muted-foreground"
        >
          <span>
            {totalItems} API{totalItems !== 1 ? "s" : ""} trouvée
            {totalItems !== 1 ? "s" : ""}
          </span>
          {isFetching && (
            <span className="flex items-center gap-1.5 text-xs">
              <RefreshCw className="h-3 w-3 animate-spin" />
              Actualisation...
            </span>
          )}
        </motion.div>
      )}

      {/* ========== Grid / List Content ========== */}
      {isLoading && !data ? (
        <SkeletonGrid />
      ) : isError || (apis.length === 0 && !isLoading) ? (
        <EmptyState onAdd={handleAddApi} />
      ) : (
        <>
          <AnimatePresence mode="popLayout">
            <motion.div
              key={filterStore.viewMode}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className={
                filterStore.viewMode === "grid"
                  ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
                  : "grid grid-cols-1 gap-3"
              }
            >
              {apis.map((api, i) => (
                <ApiCard
                  key={api.id}
                  api={api}
                  index={i}
                  onSelect={handleSelect}
                  onDelete={handleDelete}
                  isFavorite={api.isFavorite}
                  onToggleFavorite={handleToggleFavorite}
                />
              ))}
            </motion.div>
          </AnimatePresence>

          {/* ========== Load More ========== */}
          {!allLoaded && apis.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex justify-center pt-4"
            >
              <Button
                variant="outline"
                size="lg"
                className="gap-2"
                onClick={handleLoadMore}
                disabled={isFetching}
              >
                {isFetching ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Chargement...
                  </>
                ) : (
                  <>
                    <Database className="h-4 w-4" />
                    Charger plus ({totalItems - apis.length} restant
                    {totalItems - apis.length > 1 ? "s" : ""})
                  </>
                )}
              </Button>
            </motion.div>
          )}
        </>
      )}
    </div>
  );
}
