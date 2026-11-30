import { api } from '../lib/api';
import type { FslInput, FslItem, FslStatus, FslType } from '../types';

export const fslService = {
  async list(options?: { type?: FslType; status?: FslStatus; goalId?: string; noteId?: string; standalone?: boolean }) {
    const params: Record<string, string> = {};
    if (options?.type) params.type = options.type;
    if (options?.status) params.status = options.status;
    if (options?.goalId) params.goalId = options.goalId;
    if (options?.noteId) params.noteId = options.noteId;
    if (options?.standalone) params.standalone = 'true';
    const { data } = await api.get<FslItem[]>('/fsl', { params });
    return data;
  },

  async get(id: string) {
    const { data } = await api.get<FslItem>(`/fsl/${id}`);
    return data;
  },

  async create(input: FslInput) {
    const { data } = await api.post<FslItem>('/fsl', input);
    return data;
  },

  async update(id: string, input: FslInput) {
    const { data } = await api.put<FslItem>(`/fsl/${id}`, input);
    return data;
  },

  async remove(id: string) {
    await api.delete(`/fsl/${id}`);
  },
};
