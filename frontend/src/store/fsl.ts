import { create } from 'zustand';
import { fslService } from '../services/fsl';
import type { FslInput, FslItem } from '../types';

function sortItems(items: FslItem[]) {
  return [...items].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

interface FslState {
  items: FslItem[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
  fetchItems: (options?: { force?: boolean }) => Promise<void>;
  createItem: (input: FslInput) => Promise<FslItem>;
  deleteItem: (id: string) => Promise<void>;
  upsertItem: (item: FslItem) => void;
  removeItem: (id: string) => void;
  reset: () => void;
}

export const useFslStore = create<FslState>((set, get) => ({
  items: [],
  loading: false,
  loaded: false,
  error: null,

  fetchItems: async (options) => {
    if (get().loading) return;
    if (get().loaded && !options?.force) return;
    set({ loading: true, error: null });
    try {
      const items = await fslService.list();
      set({ items: sortItems(items), loading: false, loaded: true });
    } catch (error) {
      set({
        loading: false,
        error: error instanceof Error ? error.message : 'Não foi possível carregar os itens.',
      });
    }
  },

  createItem: async (input) => {
    const item = await fslService.create(input);
    set((state) => ({ items: sortItems([item, ...state.items.filter((i) => i.id !== item.id)]), loaded: true }));
    return item;
  },

  deleteItem: async (id) => {
    await fslService.remove(id);
    set((state) => ({ items: state.items.filter((i) => i.id !== id) }));
  },

  upsertItem: (item) => {
    set((state) => ({ items: sortItems([item, ...state.items.filter((i) => i.id !== item.id)]), loaded: true }));
  },

  removeItem: (id) => {
    set((state) => ({ items: state.items.filter((i) => i.id !== id) }));
  },

  reset: () => set({ items: [], loading: false, loaded: false, error: null }),
}));
