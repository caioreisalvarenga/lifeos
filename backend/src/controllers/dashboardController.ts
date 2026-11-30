import type { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { requireUserId } from '../middlewares/auth';
import { asyncHandler } from '../utils/asyncHandler';

const recentPageSelect = {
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

export const getDashboard = asyncHandler(async (req: Request, res: Response) => {
  const userId = requireUserId(req);

  const [pagesCount, notesCount, standaloneNotesCount, goals, activeGoals, recentPages] =
    await Promise.all([
      prisma.page.count({ where: { userId } }),
      prisma.note.count({ where: { userId } }),
      prisma.note.count({ where: { userId, pageId: null } }),
      prisma.goal.findMany({
        where: { userId },
        select: { status: true, progress: true, dueDate: true },
      }),
      prisma.goal.findMany({
        where: { userId, status: { not: 'DONE' } },
        include: { page: { select: { id: true, title: true, icon: true } } },
        orderBy: [{ dueDate: 'asc' }, { createdAt: 'asc' }],
        take: 6,
      }),
      prisma.page.findMany({
        where: { userId },
        select: recentPageSelect,
        orderBy: { updatedAt: 'desc' },
        take: 5,
      }),
    ]);

  const now = new Date();
  const totalGoals = goals.length;
  const completedGoals = goals.filter((goal) => goal.status === 'DONE').length;
  const activeGoalsCount = totalGoals - completedGoals;
  const overdueGoals = goals.filter(
    (goal) => goal.status !== 'DONE' && goal.dueDate !== null && goal.dueDate < now,
  ).length;
  const averageProgress =
    totalGoals === 0
      ? 0
      : Math.round(goals.reduce((total, goal) => total + goal.progress, 0) / totalGoals);

  res.json({
    stats: {
      pages: pagesCount,
      notes: notesCount,
      standaloneNotes: standaloneNotesCount,
      totalGoals,
      activeGoals: activeGoalsCount,
      completedGoals,
      overdueGoals,
      averageProgress,
    },
    activeGoals,
    recentPages,
  });
});
