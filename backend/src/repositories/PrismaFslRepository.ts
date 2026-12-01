import type { PrismaClient } from '@prisma/client';
import { fslSelect, type FslListFilters, type FslRecord, type IFslRepository } from './IFslRepository';

export class PrismaFslRepository implements IFslRepository {
  constructor(private readonly prisma: PrismaClient) {}

  listByUser(userId: string, filters: FslListFilters): Promise<FslRecord[]> {
    const where: any = { userId };
    if (filters.type && ['FILM', 'SERIES', 'BOOK'].includes(filters.type)) where.type = filters.type;
    if (filters.status && ['PLANNED', 'IN_PROGRESS', 'DONE'].includes(filters.status)) where.status = filters.status;
    if (filters.goalId) where.goalId = filters.goalId;
    if (filters.noteId) where.noteId = filters.noteId;
    if (filters.standalone) { where.goalId = null; where.noteId = null; }
    return this.prisma.fslItem.findMany({ where, select: fslSelect, orderBy: [{ updatedAt: 'desc' }] });
  }

  findById(userId: string, id: string): Promise<FslRecord | null> {
    return this.prisma.fslItem.findFirst({ where: { id, userId }, select: fslSelect });
  }

  findRawById(userId: string, id: string) {
    return this.prisma.fslItem.findFirst({ where: { id, userId }, select: { id: true, title: true, type: true, coverUrl: true } });
  }

  create(userId: string, data: any): Promise<FslRecord> {
    return this.prisma.fslItem.create({ data: { ...data, userId }, select: fslSelect });
  }

  update(id: string, data: any): Promise<FslRecord> {
    return this.prisma.fslItem.update({ where: { id }, data, select: fslSelect });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.fslItem.delete({ where: { id } });
  }
}
