import { create } from 'zustand';
import { notesService } from '../services/notes';
import type { Note, NoteInput } from '../types';

function sortNotes(notes: Note[]) {
  return [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

interface NotesState {
  notes: Note[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
  fetchNotes: (options?: { force?: boolean }) => Promise<void>;
  createNote: (input?: NoteInput) => Promise<Note>;
  deleteNote: (id: string) => Promise<void>;
  upsertNote: (note: Note) => void;
  removeNote: (id: string) => void;
  reset: () => void;
}

export const useNotesStore = create<NotesState>((set, get) => ({
  notes: [],
  loading: false,
  loaded: false,
  error: null,

  fetchNotes: async (options) => {
    if (get().loading) return;
    if (get().loaded && !options?.force) return;

    set({ loading: true, error: null });
    try {
      const notes = await notesService.list();
      set({ notes: sortNotes(notes), loading: false, loaded: true });
    } catch (error) {
      set({
        loading: false,
        error: error instanceof Error ? error.message : 'Não foi possível carregar as anotações.',
      });
    }
  },

  createNote: async (input) => {
    const note = await notesService.create(input);
    set((state) => ({
      notes: sortNotes([note, ...state.notes.filter((item) => item.id !== note.id)]),
      loaded: true,
    }));
    return note;
  },

  deleteNote: async (id) => {
    await notesService.remove(id);
    set((state) => ({ notes: state.notes.filter((note) => note.id !== id) }));
  },

  upsertNote: (note) => {
    set((state) => ({
      notes: sortNotes([note, ...state.notes.filter((item) => item.id !== note.id)]),
      loaded: true,
    }));
  },

  removeNote: (id) => {
    set((state) => ({ notes: state.notes.filter((note) => note.id !== id) }));
  },

  reset: () => {
    set({ notes: [], loading: false, loaded: false, error: null });
  },
}));
