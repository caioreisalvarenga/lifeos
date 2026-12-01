import { HttpError } from '../utils/httpError';
import type { IBoardRepository } from '../repositories/IBoardRepository';

export interface IBoardService {
  list(userId: string): Promise<any[]>;
  getById(userId: string, id: string): Promise<any>;
  create(userId: string, data: { title: string; description?: string; color?: string }): Promise<any>;
  update(userId: string, id: string, data: any): Promise<any>;
  delete(userId: string, id: string): Promise<void>;
  createList(userId: string, boardId: string, title: string): Promise<any>;
  updateList(userId: string, boardId: string, listId: string, data: any): Promise<any>;
  deleteList(userId: string, boardId: string, listId: string): Promise<void>;
  createCard(userId: string, boardId: string, data: any): Promise<any>;
  updateCard(userId: string, boardId: string, cardId: string, data: any): Promise<any>;
  deleteCard(userId: string, boardId: string, cardId: string): Promise<void>;
}

export class BoardService implements IBoardService {
  constructor(private readonly boardRepository: IBoardRepository) {}

  list(userId: string) { return this.boardRepository.listByUser(userId); }

  async getById(userId: string, id: string) {
    const board = await this.boardRepository.findById(userId, id);
    if (!board) throw new HttpError(404, 'Quadro não encontrado.');
    return board;
  }

  create(userId: string, data: { title: string; description?: string; color?: string }) {
    return this.boardRepository.create(userId, { title: data.title, description: data.description ?? '', color: data.color ?? 'indigo' });
  }

  async update(userId: string, id: string, data: any) {
    await this.boardRepository.assertOwner(id, userId);
    return this.boardRepository.update(id, data);
  }

  async delete(userId: string, id: string) {
    await this.boardRepository.assertOwner(id, userId);
    await this.boardRepository.delete(id);
  }

  async createList(userId: string, boardId: string, title: string) {
    await this.boardRepository.assertOwner(boardId, userId);
    return this.boardRepository.createList(boardId, title);
  }

  async updateList(userId: string, boardId: string, listId: string, data: any) {
    await this.boardRepository.assertOwner(boardId, userId);
    return this.boardRepository.updateList(boardId, listId, data);
  }

  async deleteList(userId: string, boardId: string, listId: string) {
    await this.boardRepository.assertOwner(boardId, userId);
    await this.boardRepository.deleteList(boardId, listId);
  }

  async createCard(userId: string, boardId: string, data: any) {
    await this.boardRepository.assertOwner(boardId, userId);
    return this.boardRepository.createCard(boardId, { title: data.title, description: data.description ?? '', dueDate: data.dueDate ?? null, listId: data.listId });
  }

  async updateCard(userId: string, boardId: string, cardId: string, data: any) {
    await this.boardRepository.assertOwner(boardId, userId);
    return this.boardRepository.updateCard(boardId, cardId, data);
  }

  async deleteCard(userId: string, boardId: string, cardId: string) {
    await this.boardRepository.assertOwner(boardId, userId);
    await this.boardRepository.deleteCard(boardId, cardId);
  }
}
