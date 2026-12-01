import { Prisma } from '@prisma/client';

export const noteSelect = {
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

export type NoteRecord = Prisma.NoteGetPayload<{ select: typeof noteSelect }>;

export interface NoteListFilters {
  pageId?: string;
  standalone?: boolean;
}

export interface INoteRepository {
  listByUser(userId: string, filters: NoteListFilters): Promise<NoteRecord[]>;
  findById(userId: string, id: string): Promise<NoteRecord | null>;
  create(userId: string, data: { title: string; content: string; color: string; pinned: boolean; pageId: string | null }): Promise<NoteRecord>;
  update(id: string, data: Record<string, unknown>): Promise<NoteRecord>;
  delete(id: string): Promise<void>;
  exists(userId: string, id: string): Promise<boolean>;
}
