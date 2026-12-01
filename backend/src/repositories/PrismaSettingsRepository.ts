import type { PrismaClient, User } from '@prisma/client';
import type { ISettingsRepository } from './ISettingsRepository';
import type { ImportDataDTO } from '../validators/settingsValidator';

function safeDate(value?: string | null): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export class PrismaSettingsRepository implements ISettingsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findUser(userId: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id: userId } });
  }

  async findEmailInUse(email: string, userId: string): Promise<boolean> {
    const existing = await this.prisma.user.findFirst({ where: { email, NOT: { id: userId } }, select: { id: true } });
    return Boolean(existing);
  }

  updateUser(userId: string, data: any): Promise<User> {
    return this.prisma.user.update({ where: { id: userId }, data });
  }

  async exportWorkspace(userId: string) {
    const [pages, goals, notes, fslItems] = await Promise.all([
      this.prisma.page.findMany({ where: { userId }, orderBy: { createdAt: 'asc' }, select: { id: true, title: true, icon: true, content: true, createdAt: true, updatedAt: true } }),
      this.prisma.goal.findMany({ where: { userId }, orderBy: { createdAt: 'asc' }, select: { id: true, title: true, description: true, status: true, progress: true, dueDate: true, pageId: true, createdAt: true, updatedAt: true } }),
      this.prisma.note.findMany({ where: { userId }, orderBy: { createdAt: 'asc' }, select: { id: true, title: true, content: true, color: true, pinned: true, pageId: true, createdAt: true, updatedAt: true } }),
      this.prisma.fslItem.findMany({ where: { userId }, orderBy: { createdAt: 'asc' }, select: { id: true, title: true, type: true, status: true, review: true, rating: true, coverUrl: true, goalId: true, noteId: true, createdAt: true, updatedAt: true } }),
    ]);
    return { pages, goals, notes, fslItems };
  }

  async importWorkspace(userId: string, data: ImportDataDTO) {
    return this.prisma.$transaction(async (tx) => {
      if (data.mode === 'replace') {
        await tx.fslItem.deleteMany({ where: { userId } });
        await tx.goal.deleteMany({ where: { userId } });
        await tx.note.deleteMany({ where: { userId } });
        await tx.page.deleteMany({ where: { userId } });
      }

      const existingPages = await tx.page.findMany({ where: { userId }, select: { id: true, title: true } });
      const pageIdByTitle = new Map(existingPages.map((p) => [p.title.trim().toLowerCase(), p.id]));
      const pageIdByOldId = new Map<string, string>();
      const createdPageIds: string[] = [];
      const goalIdByOldId = new Map<string, string>();
      const noteIdByOldId = new Map<string, string>();

      for (const [index, page] of data.pages.entries()) {
        const title = page.title?.trim() || 'Sem título';
        const created = await tx.page.create({
          data: {
            title, icon: page.icon?.trim() || '📄', content: page.content ?? '', userId,
            ...(safeDate(page.createdAt) ? { createdAt: safeDate(page.createdAt) } : {}),
            ...(safeDate(page.updatedAt) ? { updatedAt: safeDate(page.updatedAt) } : {}),
          },
          select: { id: true, title: true },
        });
        createdPageIds[index] = created.id;
        pageIdByTitle.set(created.title.trim().toLowerCase(), created.id);
        if (typeof page.id === 'string' && page.id) pageIdByOldId.set(page.id, created.id);
      }

      function resolvePageId(input: { pageId?: string | null; pageIndex?: number | null; pageTitle?: string | null }): string | null {
        if (input.pageIndex !== undefined && input.pageIndex !== null) return createdPageIds[input.pageIndex] ?? null;
        if (input.pageId) {
          const remapped = pageIdByOldId.get(input.pageId);
          if (remapped) return remapped;
          if (existingPages.some((p) => p.id === input.pageId)) return input.pageId;
        }
        if (input.pageTitle) return pageIdByTitle.get(input.pageTitle.trim().toLowerCase()) ?? null;
        return null;
      }

      let importedGoals = 0; let skippedGoals = 0;
      for (const goal of data.goals) {
        const pageId = resolvePageId(goal);
        if (!pageId) { skippedGoals++; continue; }
        const created = await tx.goal.create({
          data: {
            title: goal.title.trim(), description: goal.description ?? '', status: goal.status ?? 'PENDING',
            progress: goal.progress ?? 0, dueDate: safeDate(goal.dueDate) ?? null, userId, pageId,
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
            title: note.title?.trim() || 'Nova anotação', content: note.content ?? '', color: note.color ?? 'yellow',
            pinned: note.pinned ?? false, userId, pageId: pageId ?? null,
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
        const resolvedGoalId = item.goalId ? goalIdByOldId.get(item.goalId) ?? (data.mode === 'merge' ? item.goalId : null) : null;
        const resolvedNoteId = item.noteId ? noteIdByOldId.get(item.noteId) ?? (data.mode === 'merge' ? item.noteId : null) : null;
        await tx.fslItem.create({
          data: {
            title: item.title.trim(), type: item.type ?? 'FILM', status: item.status ?? 'PLANNED', review: item.review ?? '',
            rating: item.rating ?? null, coverUrl: item.coverUrl ?? '', userId, goalId: resolvedGoalId, noteId: resolvedNoteId,
            ...(safeDate(item.createdAt) ? { createdAt: safeDate(item.createdAt) } : {}),
            ...(safeDate(item.updatedAt) ? { updatedAt: safeDate(item.updatedAt) } : {}),
          },
        });
        importedFsl++;
      }

      return { mode: data.mode, imported: { pages: data.pages.length, goals: importedGoals, notes: importedNotes, fslItems: importedFsl }, skipped: { goals: skippedGoals } };
    });
  }

  async resetWorkspace(userId: string): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.fslItem.deleteMany({ where: { userId } }),
      this.prisma.goal.deleteMany({ where: { userId } }),
      this.prisma.note.deleteMany({ where: { userId } }),
      this.prisma.page.deleteMany({ where: { userId } }),
    ]);
  }

  async deleteAccount(userId: string): Promise<void> {
    await this.prisma.user.delete({ where: { id: userId } });
  }
}
