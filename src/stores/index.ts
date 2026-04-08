import { create } from "zustand";
import type {
  FilterState,
  ApiEntryWithAnalysis,
  AnalysisStatus,
  ApiCategory,
} from "@/types/api";

interface UiStore {
  appMode: "landing" | "app";
  activeTab: "dashboard" | "vodi" | "library" | "discover" | "submit" | "ibm" | "admin";
  selectedApiId: string | null;
  isAnalyzing: boolean;
  sidebarOpen: boolean;
  setAppMode: (mode: UiStore["appMode"]) => void;
  setActiveTab: (tab: UiStore["activeTab"]) => void;
  setSelectedApiId: (id: string | null) => void;
  setIsAnalyzing: (val: boolean) => void;
  setSidebarOpen: (val: boolean) => void;
}

export const useUiStore = create<UiStore>((set) => ({
  appMode: "landing",
  activeTab: "dashboard",
  selectedApiId: null,
  isAnalyzing: false,
  sidebarOpen: false,
  setAppMode: (mode) => set({ appMode: mode }),
  setActiveTab: (tab) => set({ activeTab: tab, selectedApiId: null }),
  setSelectedApiId: (id) => set({ selectedApiId: id }),
  setIsAnalyzing: (val) => set({ isAnalyzing: val }),
  setSidebarOpen: (val) => set({ sidebarOpen: val }),
}));

interface FilterStore extends FilterState {
  setSearch: (s: string) => void;
  toggleCategory: (c: ApiCategory) => void;
  toggleStatus: (s: AnalysisStatus) => void;
  setSortBy: (s: FilterState["sortBy"]) => void;
  setSortOrder: (o: FilterState["sortOrder"]) => void;
  setMinScore: (s: number) => void;
  setViewMode: (m: FilterState["viewMode"]) => void;
  resetFilters: () => void;
}

const defaultFilters: FilterState = {
  search: "",
  categories: [],
  status: [],
  sortBy: "recent",
  sortOrder: "desc",
  minScore: 0,
  viewMode: "grid",
};

export const useFilterStore = create<FilterStore>((set) => ({
  ...defaultFilters,
  setSearch: (s) => set({ search: s }),
  toggleCategory: (c) =>
    set((state) => ({
      categories: state.categories.includes(c)
        ? state.categories.filter((x) => x !== c)
        : [...state.categories, c],
    })),
  toggleStatus: (s) =>
    set((state) => ({
      status: state.status.includes(s)
        ? state.status.filter((x) => x !== s)
        : [...state.status, s],
    })),
  setSortBy: (s) => set({ sortBy: s }),
  setSortOrder: (o) => set({ sortOrder: o }),
  setMinScore: (s) => set({ minScore: s }),
  setViewMode: (m) => set({ viewMode: m }),
  resetFilters: () => set(defaultFilters),
}));

interface ApiStore {
  apis: ApiEntryWithAnalysis[];
  totalCount: number;
  isLoading: boolean;
  error: string | null;
  setApis: (apis: ApiEntryWithAnalysis[], totalCount: number) => void;
  addApi: (api: ApiEntryWithAnalysis) => void;
  addApis: (apis: ApiEntryWithAnalysis[]) => void;
  updateApi: (id: string, updates: Partial<ApiEntryWithAnalysis>) => void;
  removeApi: (id: string) => void;
  setLoading: (val: boolean) => void;
  setError: (err: string | null) => void;
  refreshApis: () => Promise<void>;
}

export const useApiStore = create<ApiStore>((set) => ({
  apis: [],
  totalCount: 0,
  isLoading: false,
  error: null,
  setApis: (apis, totalCount) => set({ apis, totalCount }),
  addApi: (api) =>
    set((state) => ({ apis: [api, ...state.apis], totalCount: state.totalCount + 1 })),
  updateApi: (id, updates) =>
    set((state) => ({
      apis: state.apis.map((a) => (a.id === id ? { ...a, ...updates } : a)),
    })),
  removeApi: (id) =>
    set((state) => ({
      apis: state.apis.filter((a) => a.id !== id),
      totalCount: state.totalCount - 1,
    })),
  addApis: (newApis) =>
    set((state) => ({
      apis: [...newApis, ...state.apis],
      totalCount: state.totalCount + newApis.length,
    })),
  setLoading: (val) => set({ isLoading: val }),
  setError: (err) => set({ error: err }),
  refreshApis: async () => {
    try {
      const res = await fetch("/api/api-entries");
      if (res.ok) {
        const data = await res.json();
        set({ apis: data.data || [], totalCount: data.total || 0 });
      }
    } catch {
      // Silent refresh
    }
  },
}));
