import { api } from '../lib/api';
import type { BoardCard, BoardCardInput, BoardDetail, BoardInput, BoardList, BoardListInput, BoardSummary } from '../types';

export const boardsService = {
  async list() {
    const { data } = await api.get<BoardSummary[]>('/boards');
    return data;
  },

  async get(id: string) {
    const { data } = await api.get<BoardDetail>(`/boards/${id}`);
    return data;
  },

  async create(input: BoardInput) {
    const { data } = await api.post<BoardSummary>('/boards', input);
    return data;
  },

  async update(id: string, input: Partial<BoardInput>) {
    const { data } = await api.put<BoardSummary>(`/boards/${id}`, input);
    return data;
  },

  async remove(id: string) {
    await api.delete(`/boards/${id}`);
  },

  async createList(boardId: string, input: BoardListInput) {
    const { data } = await api.post<BoardList>(`/boards/${boardId}/lists`, input);
    return data;
  },

  async updateList(boardId: string, listId: string, input: Partial<BoardListInput> & { position?: number }) {
    const { data } = await api.put<BoardList>(`/boards/${boardId}/lists/${listId}`, input);
    return data;
  },

  async removeList(boardId: string, listId: string) {
    await api.delete(`/boards/${boardId}/lists/${listId}`);
  },

  async createCard(boardId: string, input: BoardCardInput) {
    const { data } = await api.post<BoardCard>(`/boards/${boardId}/cards`, input);
    return data;
  },

  async updateCard(
    boardId: string,
    cardId: string,
    input: Partial<BoardCardInput> & { position?: number; listId?: string },
  ) {
    const { data } = await api.put<BoardCard>(`/boards/${boardId}/cards/${cardId}`, input);
    return data;
  },

  async removeCard(boardId: string, cardId: string) {
    await api.delete(`/boards/${boardId}/cards/${cardId}`);
  },
};
