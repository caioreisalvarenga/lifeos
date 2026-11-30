import { create } from 'zustand';
import { goalsService } from '../services/goals';
import type { Goal, GoalInput } from '../types';

function sortGoals(goals: Goal[]) {
  return [...goals].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

interface GoalsState {
  goals: Goal[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
  fetchGoals: (options?: { force?: boolean }) => Promise<void>;
  createGoal: (input: GoalInput) => Promise<Goal>;
  deleteGoal: (id: string) => Promise<void>;
  upsertGoal: (goal: Goal) => void;
  removeGoal: (id: string) => void;
  reset: () => void;
}

export const useGoalsStore = create<GoalsState>((set, get) => ({
  goals: [],
  loading: false,
  loaded: false,
  error: null,

  fetchGoals: async (options) => {
    if (get().loading) return;
    if (get().loaded && !options?.force) return;

    set({ loading: true, error: null });
    try {
      const goals = await goalsService.list();
      set({ goals: sortGoals(goals), loading: false, loaded: true });
    } catch (error) {
      set({
        loading: false,
        error: error instanceof Error ? error.message : 'Não foi possível carregar as metas.',
      });
    }
  },

  createGoal: async (input) => {
    const goal = await goalsService.create(input);
    set((state) => ({
      goals: sortGoals([goal, ...state.goals.filter((item) => item.id !== goal.id)]),
      loaded: true,
    }));
    return goal;
  },

  deleteGoal: async (id) => {
    await goalsService.remove(id);
    set((state) => ({ goals: state.goals.filter((goal) => goal.id !== id) }));
  },

  upsertGoal: (goal) => {
    set((state) => ({
      goals: sortGoals([goal, ...state.goals.filter((item) => item.id !== goal.id)]),
      loaded: true,
    }));
  },

  removeGoal: (id) => {
    set((state) => ({ goals: state.goals.filter((goal) => goal.id !== id) }));
  },

  reset: () => {
    set({ goals: [], loading: false, loaded: false, error: null });
  },
}));
