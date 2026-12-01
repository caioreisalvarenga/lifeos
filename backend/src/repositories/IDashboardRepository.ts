import { Prisma } from '@prisma/client';

export const recentPageSelect = {
  id: true,
  title: true,
  icon: true,
  createdAt: true,
  updatedAt: true,
  goals: {
    select: { id: true, title: true, status: true, progress: true, dueDate: true },
    orderBy: { createdAt: 'asc' },
  },
} satisfies Prisma.PageSelect;

export interface DashboardStatsRecord {
  pages: number;
  notes: number;
  standaloneNotes: number;
  totalGoals: number;
  activeGoals: number;
  completedGoals: number;
  overdueGoals: number;
  averageProgress: number;
}

export interface IDashboardRepository {
  getStats(userId: string): Promise<DashboardStatsRecord>;
  getActiveGoals(userId: string): Promise<any[]>;
  getRecentPages(userId: string): Promise<any[]>;
}
