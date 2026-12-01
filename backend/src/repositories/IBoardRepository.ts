export interface IBoardRepository {
  listByUser(userId: string): Promise<any[]>;
  findById(userId: string, id: string): Promise<any | null>;
  create(userId: string, data: { title: string; description: string; color: string }): Promise<any>;
  update(id: string, data: any): Promise<any>;
  delete(id: string): Promise<void>;
  assertOwner(boardId: string, userId: string): Promise<void>;
  createList(boardId: string, title: string): Promise<any>;
  updateList(boardId: string, listId: string, data: { title?: string; position?: number }): Promise<any>;
  deleteList(boardId: string, listId: string): Promise<void>;
  createCard(boardId: string, data: { title: string; description: string; dueDate: Date | null; listId: string }): Promise<any>;
  updateCard(boardId: string, cardId: string, data: any): Promise<any>;
  deleteCard(boardId: string, cardId: string): Promise<void>;
}
