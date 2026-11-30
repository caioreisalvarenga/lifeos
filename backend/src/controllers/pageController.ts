import type { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireUserId } from '../middlewares/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { HttpError } from '../utils/httpError';

const createPageSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  icon: z.string().trim().min(1).max(16).optional(),
});

const updatePageSchema = z
  .object({
    title: z.string().trim().min(1, 'O título não pode ficar vazio.').max(200).optional(),
    icon: z.string().trim().min(1).max(16).optional(),
    content: z.string().max(3_500_000, 'O conteúdo da página é muito grande.').optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar.',
  });

const pageSummarySelect = {
  id: true,
  title: true,
  icon: true,
  createdAt: true,
  updatedAt: true,
  goals: {
    select: {
      id: true,
      title: true,
      status: true,
      progress: true,
      dueDate: true,
    },
    orderBy: { createdAt: 'asc' },
  },
} satisfies Prisma.PageSelect;

const pageDetailSelect = {
  id: true,
  title: true,
  icon: true,
  content: true,
  createdAt: true,
  updatedAt: true,
  goals: true,
} satisfies Prisma.PageSelect;

export const listPages = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const pages = await prisma.page.findMany({
    where: { userId },
    select: pageSummarySelect,
    orderBy: { updatedAt: 'desc' },
  });

  res.json(pages);
});

export const getPage = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);

  const page = await prisma.page.findFirst({
    where: { id: req.params.id, userId },
    select: pageDetailSelect,
  });

  if (!page) {
    throw new HttpError(404, 'Página não encontrada.');
  }

  res.json(page);
});

export const createPage = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const data = createPageSchema.parse(req.body ?? {});

  const page = await prisma.page.create({
    data: {
      title: data.title ?? 'Sem título',
      icon: data.icon ?? '📄',
      content: '',
      userId,
    },
    select: pageDetailSelect,
  });

  res.status(201).json(page);
});

export const updatePage = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const data = updatePageSchema.parse(req.body);

  const existing = await prisma.page.findFirst({
    where: { id: req.params.id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new HttpError(404, 'Página não encontrada.');
  }

  const page = await prisma.page.update({
    where: { id: existing.id },
    data,
    select: pageDetailSelect,
  });

  res.json(page);
});

export const deletePage = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);

  const existing = await prisma.page.findFirst({
    where: { id: req.params.id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new HttpError(404, 'Página não encontrada.');
  }

  await prisma.page.delete({ where: { id: existing.id } });
  res.status(204).send();
});
