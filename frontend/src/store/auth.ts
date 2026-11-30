import { create } from 'zustand';
import { TOKEN_KEY } from '../lib/api';
import { authService } from '../services/auth';
import { useBoardsStore } from './boards';
import { useGoalsStore } from './goals';
import { useNotesStore } from './notes';
import { usePagesStore } from './pages';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  token: string | null;
  initializing: boolean;
  submitting: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  initialize: () => Promise<void>;
  setUser: (user: User) => void;
  logout: () => void;
}

let initPromise: Promise<void> | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: localStorage.getItem(TOKEN_KEY),
  initializing: true,
  submitting: false,

  login: async (email, password) => {
    set({ submitting: true });
    try {
      const data = await authService.login(email, password);
      localStorage.setItem(TOKEN_KEY, data.token);
      set({ user: data.user, token: data.token, submitting: false });
    } catch (error) {
      set({ submitting: false });
      throw error;
    }
  },

  register: async (name, email, password) => {
    set({ submitting: true });
    try {
      const data = await authService.register(name, email, password);
      localStorage.setItem(TOKEN_KEY, data.token);
      set({ user: data.user, token: data.token, submitting: false });
    } catch (error) {
      set({ submitting: false });
      throw error;
    }
  },

  initialize: async () => {
    if (initPromise) return initPromise;

    initPromise = (async () => {
      const token = get().token;
      if (!token) {
        set({ initializing: false, user: null });
        return;
      }

      try {
        const user = await authService.me();
        set({ user, initializing: false });
      } catch {
        localStorage.removeItem(TOKEN_KEY);
        usePagesStore.getState().reset();
        useNotesStore.getState().reset();
        useGoalsStore.getState().reset();
        useBoardsStore.getState().reset();
        set({ user: null, token: null, initializing: false });
      }
    })();

    try {
      await initPromise;
    } finally {
      initPromise = null;
    }
  },

  logout: () => {
    localStorage.removeItem(TOKEN_KEY);
    usePagesStore.getState().reset();
    useNotesStore.getState().reset();
    useGoalsStore.getState().reset();
    useBoardsStore.getState().reset();
    set({ user: null, token: null });
  },

  setUser: (user) => {
    set({ user });
  },
}));
