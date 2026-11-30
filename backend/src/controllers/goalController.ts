import type { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireUserId } from '../middlewares/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { HttpError } from '../utils/httpError';

const GOAL_STATUSES = ['PENDING', 'IN_PROGRESS', 'DONE'] as const;
const statusSchema = z.enum(GOAL_STATUSES);

const dateValue = z.preprocess((value) => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? value : date;
}, z.date({ error: 'Data inválida.' }).nullable().optional());

const createGoalSchema = z.object({
  title: z.string().trim().min(1, 'Informe o título da meta.').max(160),
  description: z.string().trim().max(2000).optional(),
  status: statusSchema.optional(),
  progress: z.number().int().min(0).max(100).optional(),
  dueDate: dateValue,
  pageId: z.string().min(1, 'Selecione uma página para a meta.'),
});

const updateGoalSchema = z
  .object({
    title: z.string().trim().min(1, 'Informe o título da meta.').max(160).optional(),
    description: z.string().trim().max(2000).optional(),
    status: statusSchema.optional(),
    progress: z.number().int().min(0).max(100).optional(),
    dueDate: dateValue,
    pageId: z.string().min(1, 'Selecione uma página para a meta.').optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar.',
  });

const goalPageInclude = {
  page: { select: { id: true, title: true, icon: true } },
} satisfies Prisma.GoalInclude;

export const getGoal = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);

  const goal = await prisma.goal.findFirst({
    where: { id: req.params.id, userId },
    include: goalPageInclude,
  });

  if (!goal) {
    throw new HttpError(404, 'Meta não encontrada.');
  }

  res.json(goal);
});

export const listGoals = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const { pageId, status } = req.query;

  const where: Prisma.GoalWhereInput = { userId };

  if (typeof pageId === 'string' && pageId) {
    where.pageId = pageId;
  }

  if (typeof status === 'string' && GOAL_STATUSES.includes(status as (typeof GOAL_STATUSES)[number])) {
    where.status = status;
  }

  const goals = await prisma.goal.findMany({
    where,
    include: goalPageInclude,
    orderBy: [{ status: 'asc' }, { dueDate: 'asc' }, { createdAt: 'desc' }],
  });

  res.json(goals);
});

export const createGoal = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const data = createGoalSchema.parse(req.body);

  const page = await prisma.page.findFirst({
    where: { id: data.pageId, userId },
    select: { id: true },
  });

  if (!page) {
    throw new HttpError(404, 'Página não encontrada.');
  }

  const goal = await prisma.goal.create({
    data: {
      title: data.title,
      description: data.description ?? '',
      status: data.status ?? 'PENDING',
      progress: data.progress ?? 0,
      dueDate: data.dueDate ?? null,
      pageId: data.pageId,
      userId,
    },
    include: goalPageInclude,
  });

  res.status(201).json(goal);
});

export const updateGoal = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const data = updateGoalSchema.parse(req.body);

  const existing = await prisma.goal.findFirst({
    where: { id: req.params.id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new HttpError(404, 'Meta não encontrada.');
  }

  if (data.pageId) {
    const page = await prisma.page.findFirst({
      where: { id: data.pageId, userId },
      select: { id: true },
    });

    if (!page) {
      throw new HttpError(404, 'Página não encontrada.');
    }
  }

  const goal = await prisma.goal.update({
    where: { id: existing.id },
    data: {
      ...data,
      dueDate: data.dueDate === undefined ? undefined : data.dueDate,
    },
    include: goalPageInclude,
  });

  res.json(goal);
});

export const deleteGoal = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);

  const existing = await prisma.goal.findFirst({
    where: { id: req.params.id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new HttpError(404, 'Meta não encontrada.');
  }

  await prisma.goal.delete({ where: { id: existing.id } });
  res.status(204).send();
});
