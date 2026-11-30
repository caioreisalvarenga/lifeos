import { create } from 'zustand';
import { boardsService } from '../services/boards';
import type { BoardInput, BoardSummary } from '../types';

function sortBoards(boards: BoardSummary[]) {
  return [...boards].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

interface BoardsState {
  boards: BoardSummary[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
  fetchBoards: (options?: { force?: boolean }) => Promise<void>;
  createBoard: (input: BoardInput) => Promise<BoardSummary>;
  deleteBoard: (id: string) => Promise<void>;
  upsertBoard: (board: BoardSummary) => void;
  removeBoard: (id: string) => void;
  reset: () => void;
}

export const useBoardsStore = create<BoardsState>((set, get) => ({
  boards: [],
  loading: false,
  loaded: false,
  error: null,

  fetchBoards: async (options) => {
    if (get().loading) return;
    if (get().loaded && !options?.force) return;

    set({ loading: true, error: null });
    try {
      const boards = await boardsService.list();
      set({ boards: sortBoards(boards), loading: false, loaded: true });
    } catch (error) {
      set({
        loading: false,
        error: error instanceof Error ? error.message : 'Não foi possível carregar os quadros.',
      });
    }
  },

  createBoard: async (input) => {
    const board = await boardsService.create(input);
    set((state) => ({
      boards: sortBoards([board, ...state.boards.filter((item) => item.id !== board.id)]),
      loaded: true,
    }));
    return board;
  },

  deleteBoard: async (id) => {
    await boardsService.remove(id);
    set((state) => ({ boards: state.boards.filter((board) => board.id !== id) }));
  },

  upsertBoard: (board) => {
    set((state) => ({
      boards: sortBoards([board, ...state.boards.filter((item) => item.id !== board.id)]),
      loaded: true,
    }));
  },

  removeBoard: (id) => {
    set((state) => ({ boards: state.boards.filter((board) => board.id !== id) }));
  },

  reset: () => {
    set({ boards: [], loading: false, loaded: false, error: null });
  },
}));
