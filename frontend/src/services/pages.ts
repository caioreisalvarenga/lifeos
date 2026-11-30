import { api } from '../lib/api';
import type { PageDetail, PageSummary, PageUpdateInput } from '../types';

export const pagesService = {
  async list() {
    const { data } = await api.get<PageSummary[]>('/pages');
    return data;
  },

  async get(id: string) {
    const { data } = await api.get<PageDetail>(`/pages/${id}`);
    return data;
  },

  async create(input?: { title?: string; icon?: string }) {
    const { data } = await api.post<PageDetail>('/pages', input ?? {});
    return data;
  },

  async update(id: string, input: PageUpdateInput) {
    const { data } = await api.put<PageDetail>(`/pages/${id}`, input);
    return data;
  },

  async remove(id: string) {
    await api.delete(`/pages/${id}`);
  },
};
