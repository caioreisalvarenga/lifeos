import type { PrismaClient } from '@prisma/client';
import { pageDetailSelect, pageSummarySelect, type IPageRepository, type PageDetailRecord, type PageSummaryRecord } from './IPageRepository';

export class PrismaPageRepository implements IPageRepository {
  constructor(private readonly prisma: PrismaClient) {}

  listByUser(userId: string): Promise<PageSummaryRecord[]> {
    return this.prisma.page.findMany({
      where: { userId },
      select: pageSummarySelect,
      orderBy: { updatedAt: 'desc' },
    });
  }

  findById(userId: string, id: string): Promise<PageDetailRecord | null> {
    return this.prisma.page.findFirst({
      where: { id, userId },
      select: pageDetailSelect,
    });
  }

  create(userId: string, data: { title: string; icon: string; content: string }): Promise<PageDetailRecord> {
    return this.prisma.page.create({
      data: { ...data, userId },
      select: pageDetailSelect,
    });
  }

  update(id: string, data: { title?: string; icon?: string; content?: string }): Promise<PageDetailRecord> {
    return this.prisma.page.update({
      where: { id },
      data,
      select: pageDetailSelect,
    });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.page.delete({ where: { id } });
  }

  async exists(userId: string, id: string): Promise<boolean> {
    const page = await this.prisma.page.findFirst({ where: { id, userId }, select: { id: true } });
    return Boolean(page);
  }
}
