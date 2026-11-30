import type { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireUserId } from '../middlewares/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { HttpError } from '../utils/httpError';
import { fetchFslCover } from '../utils/fetchCover';

export const FSL_TYPES = ['FILM', 'SERIES', 'BOOK'] as const;
export const FSL_STATUSES = ['PLANNED', 'IN_PROGRESS', 'DONE'] as const;

const typeSchema = z.enum(FSL_TYPES);
const statusSchema = z.enum(FSL_STATUSES);

const createFslSchema = z.object({
  title: z.string().trim().min(1, 'O título é obrigatório.').max(200),
  type: typeSchema.optional(),
  status: statusSchema.optional(),
  review: z.string().max(20_000).optional(),
  rating: z.number().int().min(0).max(10).nullable().optional(),
  coverUrl: z.string().url().max(2000).or(z.literal('')).optional(),
  goalId: z.string().min(1).nullable().optional(),
  noteId: z.string().min(1).nullable().optional(),
});

const updateFslSchema = z
  .object({
    title: z.string().trim().min(1, 'O título não pode ficar vazio.').max(200).optional(),
    type: typeSchema.optional(),
    status: statusSchema.optional(),
    review: z.string().max(20_000).optional(),
    rating: z.number().int().min(0).max(10).nullable().optional(),
    coverUrl: z.string().url().max(2000).or(z.literal('')).optional(),
    goalId: z.string().min(1).nullable().optional(),
    noteId: z.string().min(1).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar.',
  });

const fslSelect = {
  id: true,
  title: true,
  type: true,
  status: true,
  review: true,
  rating: true,
  coverUrl: true,
  goalId: true,
  noteId: true,
  createdAt: true,
  updatedAt: true,
  goal: { select: { id: true, title: true, status: true } },
  note: { select: { id: true, title: true, color: true } },
} satisfies Prisma.FslItemSelect;

async function assertGoalOwnership(userId: string, goalId: string | null | undefined) {
  if (!goalId) return;
  const goal = await prisma.goal.findFirst({ where: { id: goalId, userId }, select: { id: true } });
  if (!goal) throw new HttpError(404, 'Meta não encontrada.');
}

async function assertNoteOwnership(userId: string, noteId: string | null | undefined) {
  if (!noteId) return;
  const note = await prisma.note.findFirst({ where: { id: noteId, userId }, select: { id: true } });
  if (!note) throw new HttpError(404, 'Anotação não encontrada.');
}

export const listFslItems = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const { type, status, goalId, noteId, standalone } = req.query;

  const where: Prisma.FslItemWhereInput = { userId };
  if (typeof type === 'string' && FSL_TYPES.includes(type as any)) where.type = type;
  if (typeof status === 'string' && FSL_STATUSES.includes(status as any)) where.status = status;
  if (typeof goalId === 'string' && goalId) where.goalId = goalId;
  if (typeof noteId === 'string' && noteId) where.noteId = noteId;
  if (standalone === 'true') {
    where.goalId = null;
    where.noteId = null;
  }

  const items = await prisma.fslItem.findMany({
    where,
    select: fslSelect,
    orderBy: [{ updatedAt: 'desc' }],
  });

  res.json(items);
});

export const getFslItem = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const item = await prisma.fslItem.findFirst({
    where: { id: req.params.id, userId },
    select: fslSelect,
  });
  if (!item) throw new HttpError(404, 'Item não encontrado.');
  res.json(item);
});

export const createFslItem = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const data = createFslSchema.parse(req.body ?? {});
  const goalId = data.goalId ?? null;
  const noteId = data.noteId ?? null;

  await Promise.all([assertGoalOwnership(userId, goalId), assertNoteOwnership(userId, noteId)]);

  const title = data.title.trim();
  const type = data.type ?? 'FILM';
  const coverUrl = data.coverUrl?.trim() ? data.coverUrl.trim() : await fetchFslCover(title, type);

  const item = await prisma.fslItem.create({
    data: {
      title,
      type,
      status: data.status ?? 'PLANNED',
      review: data.review ?? '',
      rating: data.rating ?? null,
      coverUrl,
      goalId,
      noteId,
      userId,
    },
    select: fslSelect,
  });

  res.status(201).json(item);
});

export const updateFslItem = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const data = updateFslSchema.parse(req.body);

  const existing = await prisma.fslItem.findFirst({
    where: { id: req.params.id, userId },
    select: { id: true, title: true, type: true, coverUrl: true },
  });
  if (!existing) throw new HttpError(404, 'Item não encontrado.');

  const checks: Promise<void>[] = [];
  if (data.goalId !== undefined) checks.push(assertGoalOwnership(userId, data.goalId));
  if (data.noteId !== undefined) checks.push(assertNoteOwnership(userId, data.noteId));
  await Promise.all(checks);

  const nextTitle = data.title === undefined ? existing.title : data.title.trim();
  const nextType = data.type ?? existing.type;
  const titleOrTypeChanged = nextTitle !== existing.title || nextType !== existing.type;

  let coverUrl = data.coverUrl !== undefined ? data.coverUrl.trim() : undefined;
  if (coverUrl === undefined && (titleOrTypeChanged || !existing.coverUrl)) {
    coverUrl = await fetchFslCover(nextTitle, nextType);
  }

  const item = await prisma.fslItem.update({
    where: { id: existing.id },
    data: {
      ...data,
      title: data.title === undefined ? undefined : nextTitle,
      ...(coverUrl !== undefined ? { coverUrl } : {}),
    },
    select: fslSelect,
  });

  res.json(item);
});

export const deleteFslItem = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const existing = await prisma.fslItem.findFirst({
    where: { id: req.params.id, userId },
    select: { id: true },
  });
  if (!existing) throw new HttpError(404, 'Item não encontrado.');

  await prisma.fslItem.delete({ where: { id: existing.id } });
  res.status(204).send();
});
