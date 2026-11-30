import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import type { User } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../utils/asyncHandler';
import { HttpError } from '../utils/httpError';
import { requireUserId } from '../middlewares/auth';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome.').max(80, 'O nome é muito longo.'),
  email: z
    .string()
    .trim()
    .min(1, 'Informe seu e-mail.')
    .email('Informe um e-mail válido.')
    .transform((value) => value.toLowerCase()),
  bio: z.string().trim().max(280, 'A bio deve ter no máximo 280 caracteres.').optional(),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Informe a senha atual.'),
    newPassword: z
      .string()
      .min(6, 'A nova senha deve ter pelo menos 6 caracteres.')
      .max(100, 'A senha é muito longa.'),
    confirmPassword: z.string().min(1, 'Confirme a nova senha.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'As senhas não coincidem.',
    path: ['confirmPassword'],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'A nova senha precisa ser diferente da atual.',
    path: ['newPassword'],
  });

const preferencesSchema = z.object({
  timezone: z.string().trim().min(1, 'Escolha um fuso horário.').max(64),
  locale: z.enum(['pt-BR', 'en-US', 'es-ES']),
  weekStart: z.enum(['sunday', 'monday']),
  dateFormat: z.enum(['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']),
});

const notificationsSchema = z.object({
  emailNotifications: z.boolean(),
  goalReminders: z.boolean(),
  weeklyDigest: z.boolean(),
  productUpdates: z.boolean(),
});

const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Informe sua senha para confirmar.'),
});

const importPageSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().max(200).optional(),
  icon: z.string().trim().max(32).optional(),
  content: z.string().max(3_500_000).optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

const importGoalSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1).max(160),
  description: z.string().max(2000).optional(),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'DONE']).optional(),
  progress: z.number().int().min(0).max(100).optional(),
  dueDate: z.string().nullable().optional(),
  pageId: z.string().optional(),
  pageIndex: z.number().int().min(0).optional(),
  pageTitle: z.string().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

const importNoteSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().max(200).optional(),
  content: z.string().max(100_000).optional(),
  color: z.enum(['yellow', 'blue', 'green', 'pink', 'purple', 'slate']).optional(),
  pinned: z.boolean().optional(),
  pageId: z.string().nullable().optional(),
  pageIndex: z.number().int().min(0).nullable().optional(),
  pageTitle: z.string().nullable().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

const importFslSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1).max(200),
  type: z.enum(['FILM', 'SERIES', 'BOOK']).optional(),
  status: z.enum(['PLANNED', 'IN_PROGRESS', 'DONE']).optional(),
  review: z.string().max(20_000).optional(),
  rating: z.number().int().min(0).max(10).nullable().optional(),
  coverUrl: z.string().max(2000).optional(),
  goalId: z.string().nullable().optional(),
  noteId: z.string().nullable().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

const importDataSchema = z.object({
  mode: z.enum(['merge', 'replace']).default('merge'),
  pages: z.array(importPageSchema).max(500).default([]),
  goals: z.array(importGoalSchema).max(2000).default([]),
  notes: z.array(importNoteSchema).max(2000).default([]),
  fslItems: z.array(importFslSchema).max(2000).default([]),
});

function publicSettings(user: User) {
  return {
    profile: {
      id: user.id,
      name: user.name,
      email: user.email,
      bio: user.bio,
      createdAt: user.createdAt,
    },
    preferences: {
      timezone: user.timezone,
      locale: user.locale,
      weekStart: user.weekStart,
      dateFormat: user.dateFormat,
    },
    notifications: {
      emailNotifications: user.emailNotifications,
      goalReminders: user.goalReminders,
      weeklyDigest: user.weeklyDigest,
      productUpdates: user.productUpdates,
    },
  };
}

async function findUser(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) {
    throw new HttpError(404, 'Usuário não encontrado.');
  }

  return user;
}

export const getSettings = asyncHandler(async (req: Request, res: Response) => {
  const user = await findUser(requireUserId(req));
  res.json(publicSettings(user));
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const data = profileSchema.parse(req.body);

  const emailInUse = await prisma.user.findFirst({
    where: { email: data.email, NOT: { id: userId } },
    select: { id: true },
  });

  if (emailInUse) {
    throw new HttpError(409, 'Este e-mail já está em uso por outra conta.');
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      name: data.name,
      email: data.email,
      bio: data.bio ?? '',
    },
  });

  res.json(publicSettings(user));
});

export const updatePassword = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const { currentPassword, newPassword } = passwordSchema.parse(req.body);

  const user = await findUser(userId);

  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new HttpError(400, 'A senha atual está incorreta.');
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });

  res.json({ message: 'Senha atualizada com sucesso.' });
});

export const updatePreferences = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const data = preferencesSchema.parse(req.body);

  const user = await prisma.user.update({
    where: { id: userId },
    data,
  });

  res.json(publicSettings(user));
});

export const updateNotifications = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const data = notificationsSchema.parse(req.body);

  const user = await prisma.user.update({
    where: { id: userId },
    data,
  });

  res.json(publicSettings(user));
});

export const exportData = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const user = await findUser(userId);

  const [pages, goals, notes, fslItems] = await Promise.all([
    prisma.page.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        title: true,
        icon: true,
        content: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.goal.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        title: true,
        description: true,
        status: true,
        progress: true,
        dueDate: true,
        pageId: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.note.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        title: true,
        content: true,
        color: true,
        pinned: true,
        pageId: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.fslItem.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      select: {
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
      },
    }),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    account: {
      id: user.id,
      name: user.name,
      email: user.email,
      bio: user.bio,
      createdAt: user.createdAt,
    },
    counts: { pages: pages.length, goals: goals.length, notes: notes.length, fslItems: fslItems.length },
    pages,
    goals,
    notes,
    fslItems,
  };

  const stamp = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="lifeos-export-${stamp}.json"`);
  res.send(JSON.stringify(payload, null, 2));
});

function safeDate(value?: string | null): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export const importData = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const data = importDataSchema.parse(req.body);
  const hasContent =
    data.pages.length > 0 || data.goals.length > 0 || data.notes.length > 0 || data.fslItems.length > 0;

  if (!hasContent) {
    throw new HttpError(400, 'O arquivo de importação não contém dados para importar.');
  }

  const summary = await prisma.$transaction(async (tx) => {
    if (data.mode === 'replace') {
      await tx.fslItem.deleteMany({ where: { userId } });
      await tx.goal.deleteMany({ where: { userId } });
      await tx.note.deleteMany({ where: { userId } });
      await tx.page.deleteMany({ where: { userId } });
    }

    const existingPages = await tx.page.findMany({
      where: { userId },
      select: { id: true, title: true },
    });
    const pageIdByTitle = new Map(existingPages.map((p) => [p.title.trim().toLowerCase(), p.id]));
    const pageIdByOldId = new Map<string, string>();
    const createdPageIds: string[] = [];
    const goalIdByOldId = new Map<string, string>();
    const noteIdByOldId = new Map<string, string>();

    for (const [index, page] of data.pages.entries()) {
      const title = page.title?.trim() || 'Sem título';
      const created = await tx.page.create({
        data: {
          title,
          icon: page.icon?.trim() || '📄',
          content: page.content ?? '',
          userId,
          ...(safeDate(page.createdAt) ? { createdAt: safeDate(page.createdAt) } : {}),
          ...(safeDate(page.updatedAt) ? { updatedAt: safeDate(page.updatedAt) } : {}),
        },
        select: { id: true, title: true },
      });
      createdPageIds[index] = created.id;
      pageIdByTitle.set(created.title.trim().toLowerCase(), created.id);
      const oldId = (page as { id?: string }).id;
      if (typeof oldId === 'string' && oldId) pageIdByOldId.set(oldId, created.id);
    }

    function resolvePageId(input: {
      pageId?: string | null;
      pageIndex?: number | null;
      pageTitle?: string | null;
    }): string | null {
      if (input.pageIndex !== undefined && input.pageIndex !== null) {
        return createdPageIds[input.pageIndex] ?? null;
      }
      if (input.pageId) {
        const remapped = pageIdByOldId.get(input.pageId);
        if (remapped) return remapped;
        if (existingPages.some((p) => p.id === input.pageId)) return input.pageId;
      }
      if (input.pageTitle) {
        const byTitle = pageIdByTitle.get(input.pageTitle.trim().toLowerCase());
        if (byTitle) return byTitle;
      }
      return null;
    }

    let importedGoals = 0;
    let skippedGoals = 0;
    for (const goal of data.goals) {
      const pageId = resolvePageId(goal);
      if (!pageId) {
        skippedGoals++;
        continue;
      }

      const created = await tx.goal.create({
        data: {
          title: goal.title.trim(),
          description: goal.description ?? '',
          status: goal.status ?? 'PENDING',
          progress: goal.progress ?? 0,
          dueDate: safeDate(goal.dueDate) ?? null,
          userId,
          pageId,
          ...(safeDate(goal.createdAt) ? { createdAt: safeDate(goal.createdAt) } : {}),
          ...(safeDate(goal.updatedAt) ? { updatedAt: safeDate(goal.updatedAt) } : {}),
        },
        select: { id: true },
      });
      if (typeof goal.id === 'string' && goal.id) goalIdByOldId.set(goal.id, created.id);
      importedGoals++;
    }

    let importedNotes = 0;
    for (const note of data.notes) {
      const pageId = resolvePageId(note);
      const created = await tx.note.create({
        data: {
          title: note.title?.trim() || 'Nova anotação',
          content: note.content ?? '',
          color: note.color ?? 'yellow',
          pinned: note.pinned ?? false,
          userId,
          pageId: pageId ?? null,
          ...(safeDate(note.createdAt) ? { createdAt: safeDate(note.createdAt) } : {}),
          ...(safeDate(note.updatedAt) ? { updatedAt: safeDate(note.updatedAt) } : {}),
        },
        select: { id: true },
      });
      if (typeof note.id === 'string' && note.id) noteIdByOldId.set(note.id, created.id);
      importedNotes++;
    }

    let importedFsl = 0;
    for (const item of data.fslItems) {
      const resolvedGoalId =
        item.goalId ? goalIdByOldId.get(item.goalId) ?? (data.mode === 'merge' ? item.goalId : null) : null;
      const resolvedNoteId =
        item.noteId ? noteIdByOldId.get(item.noteId) ?? (data.mode === 'merge' ? item.noteId : null) : null;

      await tx.fslItem.create({
        data: {
          title: item.title.trim(),
          type: item.type ?? 'FILM',
          status: item.status ?? 'PLANNED',
          review: item.review ?? '',
          rating: item.rating ?? null,
          coverUrl: item.coverUrl ?? '',
          userId,
          goalId: resolvedGoalId,
          noteId: resolvedNoteId,
          ...(safeDate(item.createdAt) ? { createdAt: safeDate(item.createdAt) } : {}),
          ...(safeDate(item.updatedAt) ? { updatedAt: safeDate(item.updatedAt) } : {}),
        },
      });
      importedFsl++;
    }

    return {
      mode: data.mode,
      imported: {
        pages: data.pages.length,
        goals: importedGoals,
        notes: importedNotes,
        fslItems: importedFsl,
      },
      skipped: {
        goals: skippedGoals,
      },
    };
  });

  res.status(201).json({
    message: 'Importação concluída com sucesso.',
    ...summary,
  });
});

export const resetWorkspace = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);

  await prisma.$transaction([
    prisma.fslItem.deleteMany({ where: { userId } }),
    prisma.goal.deleteMany({ where: { userId } }),
    prisma.note.deleteMany({ where: { userId } }),
    prisma.page.deleteMany({ where: { userId } }),
  ]);

  res.json({ message: 'Workspace limpo. Páginas, metas, anotações e FSL foram removidos.' });
});

export const deleteAccount = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);
  const { password } = deleteAccountSchema.parse(req.body);

  const user = await findUser(userId);

  if (!(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(400, 'A senha está incorreta.');
  }

  await prisma.user.delete({ where: { id: userId } });

  res.json({ message: 'Conta excluída com sucesso.' });
});
