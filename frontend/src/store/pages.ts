import { create } from 'zustand';
import { pagesService } from '../services/pages';
import type { PageDetail, PageSummary } from '../types';

function toSummary(page: PageDetail | PageSummary): PageSummary {
  return {
    id: page.id,
    title: page.title,
    icon: page.icon,
    createdAt: page.createdAt,
    updatedAt: page.updatedAt,
    goals: page.goals.map((goal) => ({
      id: goal.id,
      title: goal.title,
      status: goal.status,
      progress: goal.progress,
      dueDate: goal.dueDate,
    })),
  };
}

interface PagesState {
  pages: PageSummary[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
  fetchPages: (options?: { force?: boolean }) => Promise<void>;
  createPage: (input?: { title?: string; icon?: string }) => Promise<PageDetail>;
  deletePage: (id: string) => Promise<void>;
  upsertPage: (page: PageSummary | PageDetail) => void;
  removePage: (id: string) => void;
  reset: () => void;
}

export const usePagesStore = create<PagesState>((set, get) => ({
  pages: [],
  loading: false,
  loaded: false,
  error: null,

  fetchPages: async (options) => {
    if (get().loading) return;
    if (get().loaded && !options?.force) return;

    set({ loading: true, error: null });
    try {
      const pages = await pagesService.list();
      set({ pages, loading: false, loaded: true });
    } catch (error) {
      set({
        loading: false,
        error: error instanceof Error ? error.message : 'Não foi possível carregar as páginas.',
      });
    }
  },

  createPage: async (input) => {
    const page = await pagesService.create(input);
    set((state) => ({
      pages: [toSummary(page), ...state.pages.filter((item) => item.id !== page.id)],
      loaded: true,
    }));
    return page;
  },

  deletePage: async (id) => {
    await pagesService.remove(id);
    set((state) => ({ pages: state.pages.filter((page) => page.id !== id) }));
  },

  upsertPage: (page) => {
    const summary = toSummary(page);
    set((state) => ({
      pages: [summary, ...state.pages.filter((item) => item.id !== summary.id)],
    }));
  },

  removePage: (id) => {
    set((state) => ({ pages: state.pages.filter((page) => page.id !== id) }));
  },

  reset: () => {
    set({ pages: [], loading: false, loaded: false, error: null });
  },
}));
