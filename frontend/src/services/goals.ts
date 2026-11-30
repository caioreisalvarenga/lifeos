import { api } from '../lib/api';
import type { Goal, GoalInput, GoalStatus } from '../types';

export const goalsService = {
  async list(params?: { pageId?: string; status?: GoalStatus }) {
    const { data } = await api.get<Goal[]>('/goals', { params });
    return data;
  },

  async get(id: string) {
    const { data } = await api.get<Goal>(`/goals/${id}`);
    return data;
  },

  async create(input: GoalInput) {
    const { data } = await api.post<Goal>('/goals', input);
    return data;
  },

  async update(id: string, input: Partial<GoalInput>) {
    const { data } = await api.put<Goal>(`/goals/${id}`, input);
    return data;
  },

  async remove(id: string) {
    await api.delete(`/goals/${id}`);
  },
};
