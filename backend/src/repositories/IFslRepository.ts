import { Prisma } from '@prisma/client';

export const fslSelect = {
  id: true, title: true, type: true, status: true, review: true, rating: true, coverUrl: true,
  goalId: true, noteId: true, createdAt: true, updatedAt: true,
  goal: { select: { id: true, title: true, status: true } },
  note: { select: { id: true, title: true, color: true } },
} satisfies Prisma.FslItemSelect;

export type FslRecord = Prisma.FslItemGetPayload<{ select: typeof fslSelect }>;

export interface FslListFilters {
  type?: string; status?: string; goalId?: string; noteId?: string; standalone?: boolean;
}

export interface IFslRepository {
  listByUser(userId: string, filters: FslListFilters): Promise<FslRecord[]>;
  findById(userId: string, id: string): Promise<FslRecord | null>;
  findRawById(userId: string, id: string): Promise<{ id: string; title: string; type: string; coverUrl: string } | null>;
  create(userId: string, data: any): Promise<FslRecord>;
  update(id: string, data: any): Promise<FslRecord>;
  delete(id: string): Promise<void>;
}
