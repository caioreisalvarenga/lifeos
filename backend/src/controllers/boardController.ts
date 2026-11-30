import type { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireUserId } from '../middlewares/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { HttpError } from '../utils/httpError';

const BOARD_COLORS = ['indigo', 'blue', 'emerald', 'amber', 'rose', 'violet', 'slate'] as const;

const createBoardSchema = z.object({
  title: z.string().trim().min(1, 'Informe o título do quadro.').max(120),
  description: z.string().trim().max(500).optional(),
  color: z.enum(BOARD_COLORS).optional(),
});

const updateBoardSchema = z
  .object({
    title: z.string().trim().min(1, 'Informe o título do quadro.').max(120).optional(),
    description: z.string().trim().max(500).optional(),
    color: z.enum(BOARD_COLORS).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar.',
  });

const createListSchema = z.object({
  title: z.string().trim().min(1, 'Informe o título da lista.').max(120),
});

const updateListSchema = z
  .object({
    title: z.string().trim().min(1, 'Informe o título da lista.').max(120).optional(),
    position: z.number().int().min(0).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar.',
  });

const dateValue = z.preprocess((value) => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? value : date;
}, z.date({ error: 'Data inválida.' }).nullable().optional());

const createCardSchema = z.object({
  title: z.string().trim().min(1, 'Informe o título do cartão.').max(160),
  description: z.string().trim().max(4000).optional(),
  listId: z.string().min(1, 'Informe a lista do cartão.'),
  dueDate: dateValue,
});

const updateCardSchema = z
  .object({
    title: z.string().trim().min(1, 'Informe o título do cartão.').max(160).optional(),
    description: z.string().trim().max(4000).optional(),
    dueDate: dateValue,
    listId: z.string().min(1).optional(),
    position: z.number().int().min(0).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar.',
  });

async function assertBoardOwner(boardId: string, userId: string) {
  const board = await prisma.board.findFirst({
    where: { id: boardId, userId },
    select: { id: true },
  });
  if (!board) throw new HttpError(404, 'Quadro não encontrado.');
  return board;
}

async function reindexCards(listId: string) {
  const cards = await prisma.boardCard.findMany({
    where: { listId },
    orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    select: { id: true },
  });
  await Promise.all(
    cards.map((card, index) =>
      prisma.boardCard.update({ where: { id: card.id }, data: { position: index } }),
    ),
  );
}

async function reindexLists(boardId: string) {
  const lists = await prisma.boardList.findMany({
    where: { boardId },
    orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    select: { id: true },
  });
  await Promise.all(
    lists.map((list, index) =>
      prisma.boardList.update({ where: { id: list.id }, data: { position: index } }),
    ),
  );
}

export const listBoards = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const boards = await prisma.board.findMany({
    where: { userId },
    orderBy: [{ updatedAt: 'desc' }],
    include: {
      lists: {
        select: {
          id: true,
          _count: { select: { cards: true } },
        },
      },
    },
  });

  res.json(
    boards.map((board) => ({
      id: board.id,
      title: board.title,
      description: board.description,
      color: board.color,
      createdAt: board.createdAt,
      updatedAt: board.updatedAt,
      listsCount: board.lists.length,
      cardsCount: board.lists.reduce((total, list) => total + list._count.cards, 0),
    })),
  );
});

export const getBoard = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const board = await prisma.board.findFirst({
    where: { id: req.params.id, userId },
    include: {
      lists: {
        orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
        include: {
          cards: {
            orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
          },
        },
      },
    },
  });

  if (!board) throw new HttpError(404, 'Quadro não encontrado.');
  res.json(board);
});

export const createBoard = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const data = createBoardSchema.parse(req.body);

  const board = await prisma.board.create({
    data: {
      title: data.title,
      description: data.description ?? '',
      color: data.color ?? 'indigo',
      userId,
    },
  });

  res.status(201).json({ ...board, listsCount: 0, cardsCount: 0 });
});

export const updateBoard = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const data = updateBoardSchema.parse(req.body);
  await assertBoardOwner(req.params.id, userId);

  const board = await prisma.board.update({
    where: { id: req.params.id },
    data,
    include: {
      lists: { select: { id: true, _count: { select: { cards: true } } } },
    },
  });

  res.json({
    id: board.id,
    title: board.title,
    description: board.description,
    color: board.color,
    createdAt: board.createdAt,
    updatedAt: board.updatedAt,
    listsCount: board.lists.length,
    cardsCount: board.lists.reduce((total, list) => total + list._count.cards, 0),
  });
});

export const deleteBoard = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  await assertBoardOwner(req.params.id, userId);
  await prisma.board.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

export const createList = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const { boardId } = req.params;
  await assertBoardOwner(boardId, userId);
  const data = createListSchema.parse(req.body);

  const count = await prisma.boardList.count({ where: { boardId } });
  const list = await prisma.boardList.create({
    data: { title: data.title, boardId, position: count },
    include: { cards: true },
  });

  await prisma.board.update({ where: { id: boardId }, data: { updatedAt: new Date() } });
  res.status(201).json(list);
});

export const updateList = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const { boardId, listId } = req.params;
  await assertBoardOwner(boardId, userId);
  const data = updateListSchema.parse(req.body);

  const existing = await prisma.boardList.findFirst({ where: { id: listId, boardId }, select: { id: true, position: true } });
  if (!existing) throw new HttpError(404, 'Lista não encontrada.');

  if (data.title !== undefined) {
    await prisma.boardList.update({ where: { id: listId }, data: { title: data.title } });
  }

  if (data.position !== undefined && data.position !== existing.position) {
    const lists = await prisma.boardList.findMany({
      where: { boardId },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
      select: { id: true },
    });
    const ordered = lists.map((l) => l.id).filter((id) => id !== listId);
    const target = Math.max(0, Math.min(data.position, ordered.length));
    ordered.splice(target, 0, listId);
    await Promise.all(ordered.map((id, index) => prisma.boardList.update({ where: { id }, data: { position: index } })));
  }

  const list = await prisma.boardList.findUnique({
    where: { id: listId },
    include: { cards: { orderBy: [{ position: 'asc' }, { createdAt: 'asc' }] } },
  });

  await prisma.board.update({ where: { id: boardId }, data: { updatedAt: new Date() } });
  res.json(list);
});

export const deleteList = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const { boardId, listId } = req.params;
  await assertBoardOwner(boardId, userId);

  const existing = await prisma.boardList.findFirst({ where: { id: listId, boardId }, select: { id: true } });
  if (!existing) throw new HttpError(404, 'Lista não encontrada.');

  await prisma.boardList.delete({ where: { id: listId } });
  await reindexLists(boardId);
  await prisma.board.update({ where: { id: boardId }, data: { updatedAt: new Date() } });
  res.status(204).send();
});

export const createCard = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const { boardId } = req.params;
  await assertBoardOwner(boardId, userId);
  const data = createCardSchema.parse(req.body);

  const list = await prisma.boardList.findFirst({ where: { id: data.listId, boardId }, select: { id: true } });
  if (!list) throw new HttpError(404, 'Lista não encontrada.');

  const count = await prisma.boardCard.count({ where: { listId: data.listId } });
  const card = await prisma.boardCard.create({
    data: {
      title: data.title,
      description: data.description ?? '',
      dueDate: data.dueDate ?? null,
      listId: data.listId,
      position: count,
    },
  });

  await prisma.board.update({ where: { id: boardId }, data: { updatedAt: new Date() } });
  res.status(201).json(card);
});

export const updateCard = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const { boardId, cardId } = req.params;
  await assertBoardOwner(boardId, userId);
  const data = updateCardSchema.parse(req.body);

  const existing = await prisma.boardCard.findFirst({
    where: { id: cardId, list: { boardId } },
    select: { id: true, listId: true, position: true },
  });
  if (!existing) throw new HttpError(404, 'Cartão não encontrado.');

  const targetListId = data.listId ?? existing.listId;
  if (data.listId && data.listId !== existing.listId) {
    const targetList = await prisma.boardList.findFirst({ where: { id: data.listId, boardId }, select: { id: true } });
    if (!targetList) throw new HttpError(404, 'Lista de destino não encontrada.');
  }

  const sameList = targetListId === existing.listId;

  if (!sameList) {
    // remove from old list: shift down others
    await prisma.boardCard.update({ where: { id: cardId }, data: { listId: targetListId } });
    await reindexCards(existing.listId);
    // place in target list
    const targetCards = await prisma.boardCard.findMany({
      where: { listId: targetListId },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
      select: { id: true },
    });
    const ordered = targetCards.map((c) => c.id).filter((id) => id !== cardId);
    const targetPos = data.position ?? ordered.length;
    const clamped = Math.max(0, Math.min(targetPos, ordered.length));
    ordered.splice(clamped, 0, cardId);
    await Promise.all(ordered.map((id, index) => prisma.boardCard.update({ where: { id }, data: { position: index } })));
  } else if (data.position !== undefined && data.position !== existing.position) {
    const cards = await prisma.boardCard.findMany({
      where: { listId: existing.listId },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
      select: { id: true },
    });
    const ordered = cards.map((c) => c.id).filter((id) => id !== cardId);
    const clamped = Math.max(0, Math.min(data.position, ordered.length));
    ordered.splice(clamped, 0, cardId);
    await Promise.all(ordered.map((id, index) => prisma.boardCard.update({ where: { id }, data: { position: index } })));
  }

  const card = await prisma.boardCard.update({
    where: { id: cardId },
    data: {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.dueDate !== undefined ? { dueDate: data.dueDate } : {}),
    },
  });

  await prisma.board.update({ where: { id: boardId }, data: { updatedAt: new Date() } });
  res.json(card);
});

export const deleteCard = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const { boardId, cardId } = req.params;
  await assertBoardOwner(boardId, userId);

  const existing = await prisma.boardCard.findFirst({
    where: { id: cardId, list: { boardId } },
    select: { id: true, listId: true },
  });
  if (!existing) throw new HttpError(404, 'Cartão não encontrado.');

  await prisma.boardCard.delete({ where: { id: cardId } });
  await reindexCards(existing.listId);
  await prisma.board.update({ where: { id: boardId }, data: { updatedAt: new Date() } });
  res.status(204).send();
});
