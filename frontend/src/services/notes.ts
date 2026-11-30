import { api } from '../lib/api';
import type { Note, NoteInput } from '../types';

export const notesService = {
  async list(options?: { pageId?: string; standalone?: boolean }) {
    const params: Record<string, string> = {};
    if (options?.pageId) params.pageId = options.pageId;
    if (options?.standalone) params.standalone = 'true';

    const { data } = await api.get<Note[]>('/notes', { params });
    return data;
  },

  async get(id: string) {
    const { data } = await api.get<Note>(`/notes/${id}`);
    return data;
  },

  async create(input: NoteInput = {}) {
    const { data } = await api.post<Note>('/notes', input);
    return data;
  },

  async update(id: string, input: NoteInput) {
    const { data } = await api.put<Note>(`/notes/${id}`, input);
    return data;
  },

  async remove(id: string) {
    await api.delete(`/notes/${id}`);
  },
};
