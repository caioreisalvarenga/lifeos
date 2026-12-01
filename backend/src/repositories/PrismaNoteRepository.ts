import type { PrismaClient } from '@prisma/client';
import { noteSelect, type INoteRepository, type NoteListFilters, type NoteRecord } from './INoteRepository';

export class PrismaNoteRepository implements INoteRepository {
  constructor(private readonly prisma: PrismaClient) {}

  listByUser(userId: string, filters: NoteListFilters): Promise<NoteRecord[]> {
    const where: any = { userId };
    if (filters.pageId) where.pageId = filters.pageId;
    else if (filters.standalone) where.pageId = null;
    return this.prisma.note.findMany({
      where,
      select: noteSelect,
      orderBy: [{ pinned: 'desc' }, { updatedAt: 'desc' }],
    });
  }

  findById(userId: string, id: string): Promise<NoteRecord | null> {
    return this.prisma.note.findFirst({ where: { id, userId }, select: noteSelect });
  }

  create(userId: string, data: { title: string; content: string; color: string; pinned: boolean; pageId: string | null }): Promise<NoteRecord> {
    return this.prisma.note.create({ data: { ...data, userId }, select: noteSelect });
  }

  update(id: string, data: Record<string, unknown>): Promise<NoteRecord> {
    return this.prisma.note.update({ where: { id }, data: data as any, select: noteSelect });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.note.delete({ where: { id } });
  }

  async exists(userId: string, id: string): Promise<boolean> {
    const note = await this.prisma.note.findFirst({ where: { id, userId }, select: { id: true } });
    return Boolean(note);
  }
}
