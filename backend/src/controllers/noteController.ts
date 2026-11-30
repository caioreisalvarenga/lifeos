import type { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireUserId } from '../middlewares/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { HttpError } from '../utils/httpError';

export const NOTE_COLORS = ['yellow', 'blue', 'green', 'pink', 'purple', 'slate'] as const;
const colorSchema = z.enum(NOTE_COLORS);

const createNoteSchema = z.object({
  title: z.string().trim().max(200).optional(),
  content: z.string().max(100_000, 'A anotação é muito grande.').optional(),
  color: colorSchema.optional(),
  pinned: z.boolean().optional(),
  pageId: z.string().min(1).nullable().optional(),
});

const updateNoteSchema = z
  .object({
    title: z.string().trim().min(1, 'O título não pode ficar vazio.').max(200).optional(),
    content: z.string().max(100_000, 'A anotação é muito grande.').optional(),
    color: colorSchema.optional(),
    pinned: z.boolean().optional(),
    pageId: z.string().min(1).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar.',
  });

const noteSelect = {
  id: true,
  title: true,
  content: true,
  color: true,
  pinned: true,
  pageId: true,
  createdAt: true,
  updatedAt: true,
  page: { select: { id: true, title: true, icon: true } },
} satisfies Prisma.NoteSelect;

async function assertPageOwnership(userId: string, pageId: string | null | undefined) {
  if (!pageId) return;

  const page = await prisma.page.findFirst({
    where: { id: pageId, userId },
    select: { id: true },
  });

  if (!page) {
    throw new HttpError(404, 'Página não encontrada.');
  }
}

export const listNotes = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const { pageId, standalone } = req.query;

  const where: Prisma.NoteWhereInput = { userId };

  if (typeof pageId === 'string' && pageId) {
    where.pageId = pageId;
  } else if (standalone === 'true') {
    where.pageId = null;
  }

  const notes = await prisma.note.findMany({
    where,
    select: noteSelect,
    orderBy: [{ pinned: 'desc' }, { updatedAt: 'desc' }],
  });

  res.json(notes);
});

export const getNote = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);

  const note = await prisma.note.findFirst({
    where: { id: req.params.id, userId },
    select: noteSelect,
  });

  if (!note) {
    throw new HttpError(404, 'Anotação não encontrada.');
  }

  res.json(note);
});

export const createNote = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const data = createNoteSchema.parse(req.body ?? {});

  const pageId = data.pageId ?? null;
  await assertPageOwnership(userId, pageId);

  const note = await prisma.note.create({
    data: {
      title: data.title?.trim() || 'Nova anotação',
      content: data.content ?? '',
      color: data.color ?? 'yellow',
      pinned: data.pinned ?? false,
      pageId,
      userId,
    },
    select: noteSelect,
  });

  res.status(201).json(note);
});

export const updateNote = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const data = updateNoteSchema.parse(req.body);

  const existing = await prisma.note.findFirst({
    where: { id: req.params.id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new HttpError(404, 'Anotação não encontrada.');
  }

  if (data.pageId !== undefined && data.pageId !== null) {
    await assertPageOwnership(userId, data.pageId);
  }

  const note = await prisma.note.update({
    where: { id: existing.id },
    data: {
      ...data,
      title: data.title === undefined ? undefined : data.title.trim() || 'Nova anotação',
    },
    select: noteSelect,
  });

  res.json(note);
});

export const deleteNote = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);

  const existing = await prisma.note.findFirst({
    where: { id: req.params.id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new HttpError(404, 'Anotação não encontrada.');
  }

  await prisma.note.delete({ where: { id: existing.id } });
  res.status(204).send();
});
