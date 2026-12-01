import type { PrismaClient } from '@prisma/client';
import { recentPageSelect, type DashboardStatsRecord, type IDashboardRepository } from './IDashboardRepository';

export class PrismaDashboardRepository implements IDashboardRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getStats(userId: string): Promise<DashboardStatsRecord> {
    const [pages, notes, standaloneNotes, goals] = await Promise.all([
      this.prisma.page.count({ where: { userId } }),
      this.prisma.note.count({ where: { userId } }),
      this.prisma.note.count({ where: { userId, pageId: null } }),
      this.prisma.goal.findMany({ where: { userId }, select: { status: true, progress: true, dueDate: true } }),
    ]);
    const now = new Date();
    const totalGoals = goals.length;
    const completedGoals = goals.filter((g) => g.status === 'DONE').length;
    const activeGoals = totalGoals - completedGoals;
    const overdueGoals = goals.filter((g) => g.status !== 'DONE' && g.dueDate !== null && g.dueDate < now).length;
    const averageProgress = totalGoals === 0 ? 0 : Math.round(goals.reduce((t, g) => t + g.progress, 0) / totalGoals);
    return { pages, notes, standaloneNotes, totalGoals, activeGoals, completedGoals, overdueGoals, averageProgress };
  }

  getActiveGoals(userId: string) {
    return this.prisma.goal.findMany({
      where: { userId, status: { not: 'DONE' } },
      include: { page: { select: { id: true, title: true, icon: true } } },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'asc' }],
      take: 6,
    });
  }

  getRecentPages(userId: string) {
    return this.prisma.page.findMany({
      where: { userId },
      select: recentPageSelect,
      orderBy: { updatedAt: 'desc' },
      take: 5,
    });
  }
}
