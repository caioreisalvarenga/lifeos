import type { PrismaClient } from '@prisma/client';
import { HttpError } from '../utils/httpError';
import type { IBoardRepository } from './IBoardRepository';

export class PrismaBoardRepository implements IBoardRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listByUser(userId: string) {
    const boards = await this.prisma.board.findMany({
      where: { userId },
      orderBy: [{ updatedAt: 'desc' }],
      include: { lists: { select: { id: true, _count: { select: { cards: true } } } } },
    });
    return boards.map((board) => ({
      id: board.id, title: board.title, description: board.description, color: board.color,
      createdAt: board.createdAt, updatedAt: board.updatedAt,
      listsCount: board.lists.length,
      cardsCount: board.lists.reduce((total, list) => total + list._count.cards, 0),
    }));
  }

  findById(userId: string, id: string) {
    return this.prisma.board.findFirst({
      where: { id, userId },
      include: {
        lists: {
          orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
          include: { cards: { orderBy: [{ position: 'asc' }, { createdAt: 'asc' }] } },
        },
      },
    });
  }

  async create(userId: string, data: { title: string; description: string; color: string }) {
    const board = await this.prisma.board.create({ data: { ...data, userId } });
    return { ...board, listsCount: 0, cardsCount: 0 };
  }

  async update(id: string, data: any) {
    const board = await this.prisma.board.update({
      where: { id },
      data,
      include: { lists: { select: { id: true, _count: { select: { cards: true } } } } },
    });
    return {
      id: board.id, title: board.title, description: board.description, color: board.color,
      createdAt: board.createdAt, updatedAt: board.updatedAt,
      listsCount: board.lists.length,
      cardsCount: board.lists.reduce((total, list) => total + list._count.cards, 0),
    };
  }

  async delete(id: string) { await this.prisma.board.delete({ where: { id } }); }

  async assertOwner(boardId: string, userId: string) {
    const board = await this.prisma.board.findFirst({ where: { id: boardId, userId }, select: { id: true } });
    if (!board) throw new HttpError(404, 'Quadro não encontrado.');
  }

  private async reindexCards(listId: string) {
    const cards = await this.prisma.boardCard.findMany({ where: { listId }, orderBy: [{ position: 'asc' }, { createdAt: 'asc' }], select: { id: true } });
    await Promise.all(cards.map((card, index) => this.prisma.boardCard.update({ where: { id: card.id }, data: { position: index } })));
  }

  private async reindexLists(boardId: string) {
    const lists = await this.prisma.boardList.findMany({ where: { boardId }, orderBy: [{ position: 'asc' }, { createdAt: 'asc' }], select: { id: true } });
    await Promise.all(lists.map((list, index) => this.prisma.boardList.update({ where: { id: list.id }, data: { position: index } })));
  }

  private async touchBoard(boardId: string) {
    await this.prisma.board.update({ where: { id: boardId }, data: { updatedAt: new Date() } });
  }

  async createList(boardId: string, title: string) {
    const count = await this.prisma.boardList.count({ where: { boardId } });
    const list = await this.prisma.boardList.create({ data: { title, boardId, position: count }, include: { cards: true } });
    await this.touchBoard(boardId);
    return list;
  }

  async updateList(boardId: string, listId: string, data: { title?: string; position?: number }) {
    const existing = await this.prisma.boardList.findFirst({ where: { id: listId, boardId }, select: { id: true, position: true } });
    if (!existing) throw new HttpError(404, 'Lista não encontrada.');
    if (data.title !== undefined) await this.prisma.boardList.update({ where: { id: listId }, data: { title: data.title } });
    if (data.position !== undefined && data.position !== existing.position) {
      const lists = await this.prisma.boardList.findMany({ where: { boardId }, orderBy: [{ position: 'asc' }, { createdAt: 'asc' }], select: { id: true } });
      const ordered = lists.map((l) => l.id).filter((id) => id !== listId);
      const target = Math.max(0, Math.min(data.position, ordered.length));
      ordered.splice(target, 0, listId);
      await Promise.all(ordered.map((id, index) => this.prisma.boardList.update({ where: { id }, data: { position: index } })));
    }
    const list = await this.prisma.boardList.findUnique({ where: { id: listId }, include: { cards: { orderBy: [{ position: 'asc' }, { createdAt: 'asc' }] } } });
    await this.touchBoard(boardId);
    return list;
  }

  async deleteList(boardId: string, listId: string) {
    const existing = await this.prisma.boardList.findFirst({ where: { id: listId, boardId }, select: { id: true } });
    if (!existing) throw new HttpError(404, 'Lista não encontrada.');
    await this.prisma.boardList.delete({ where: { id: listId } });
    await this.reindexLists(boardId);
    await this.touchBoard(boardId);
  }

  async createCard(boardId: string, data: { title: string; description: string; dueDate: Date | null; listId: string }) {
    const list = await this.prisma.boardList.findFirst({ where: { id: data.listId, boardId }, select: { id: true } });
    if (!list) throw new HttpError(404, 'Lista não encontrada.');
    const count = await this.prisma.boardCard.count({ where: { listId: data.listId } });
    const card = await this.prisma.boardCard.create({ data: { ...data, position: count } });
    await this.touchBoard(boardId);
    return card;
  }

  async updateCard(boardId: string, cardId: string, data: any) {
    const existing = await this.prisma.boardCard.findFirst({ where: { id: cardId, list: { boardId } }, select: { id: true, listId: true, position: true } });
    if (!existing) throw new HttpError(404, 'Cartão não encontrado.');
    const targetListId = data.listId ?? existing.listId;
    if (data.listId && data.listId !== existing.listId) {
      const targetList = await this.prisma.boardList.findFirst({ where: { id: data.listId, boardId }, select: { id: true } });
      if (!targetList) throw new HttpError(404, 'Lista de destino não encontrada.');
    }
    const sameList = targetListId === existing.listId;
    if (!sameList) {
      await this.prisma.boardCard.update({ where: { id: cardId }, data: { listId: targetListId } });
      await this.reindexCards(existing.listId);
      const targetCards = await this.prisma.boardCard.findMany({ where: { listId: targetListId }, orderBy: [{ position: 'asc' }, { createdAt: 'asc' }], select: { id: true } });
      const ordered = targetCards.map((c) => c.id).filter((id) => id !== cardId);
      const targetPos = data.position ?? ordered.length;
      ordered.splice(Math.max(0, Math.min(targetPos, ordered.length)), 0, cardId);
      await Promise.all(ordered.map((id, index) => this.prisma.boardCard.update({ where: { id }, data: { position: index } })));
    } else if (data.position !== undefined && data.position !== existing.position) {
      const cards = await this.prisma.boardCard.findMany({ where: { listId: existing.listId }, orderBy: [{ position: 'asc' }, { createdAt: 'asc' }], select: { id: true } });
      const ordered = cards.map((c) => c.id).filter((id) => id !== cardId);
      ordered.splice(Math.max(0, Math.min(data.position, ordered.length)), 0, cardId);
      await Promise.all(ordered.map((id, index) => this.prisma.boardCard.update({ where: { id }, data: { position: index } })));
    }
    const card = await this.prisma.boardCard.update({
      where: { id: cardId },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.dueDate !== undefined ? { dueDate: data.dueDate } : {}),
      },
    });
    await this.touchBoard(boardId);
    return card;
  }

  async deleteCard(boardId: string, cardId: string) {
    const existing = await this.prisma.boardCard.findFirst({ where: { id: cardId, list: { boardId } }, select: { id: true, listId: true } });
    if (!existing) throw new HttpError(404, 'Cartão não encontrado.');
    await this.prisma.boardCard.delete({ where: { id: cardId } });
    await this.reindexCards(existing.listId);
    await this.touchBoard(boardId);
  }
}
