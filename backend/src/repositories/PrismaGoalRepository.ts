import type { PrismaClient } from '@prisma/client';
import { goalPageInclude, type GoalListFilters, type GoalRecord, type IGoalRepository } from './IGoalRepository';

export class PrismaGoalRepository implements IGoalRepository {
  constructor(private readonly prisma: PrismaClient) {}

  listByUser(userId: string, filters: GoalListFilters): Promise<GoalRecord[]> {
    const where: any = { userId };
    if (filters.pageId) where.pageId = filters.pageId;
    if (filters.status) where.status = filters.status;
    return this.prisma.goal.findMany({
      where,
      include: goalPageInclude,
      orderBy: [{ status: 'asc' }, { dueDate: 'asc' }, { createdAt: 'desc' }],
    });
  }

  findById(userId: string, id: string): Promise<GoalRecord | null> {
    return this.prisma.goal.findFirst({ where: { id, userId }, include: goalPageInclude });
  }

  create(userId: string, data: { title: string; description: string; status: string; progress: number; dueDate: Date | null; pageId: string }): Promise<GoalRecord> {
    return this.prisma.goal.create({ data: { ...data, userId }, include: goalPageInclude });
  }

  update(id: string, data: Record<string, unknown>): Promise<GoalRecord> {
    return this.prisma.goal.update({ where: { id }, data: data as any, include: goalPageInclude });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.goal.delete({ where: { id } });
  }

  async exists(userId: string, id: string): Promise<boolean> {
    const goal = await this.prisma.goal.findFirst({ where: { id, userId }, select: { id: true } });
    return Boolean(goal);
  }
}
