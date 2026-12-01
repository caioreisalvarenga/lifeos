import { Prisma } from '@prisma/client';

export const pageSummarySelect = {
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

export const pageDetailSelect = {
  id: true,
  title: true,
  icon: true,
  content: true,
  createdAt: true,
  updatedAt: true,
  goals: true,
} satisfies Prisma.PageSelect;

export type PageSummaryRecord = Prisma.PageGetPayload<{ select: typeof pageSummarySelect }>;
export type PageDetailRecord = Prisma.PageGetPayload<{ select: typeof pageDetailSelect }>;

export interface IPageRepository {
  listByUser(userId: string): Promise<PageSummaryRecord[]>;
  findById(userId: string, id: string): Promise<PageDetailRecord | null>;
  create(userId: string, data: { title: string; icon: string; content: string }): Promise<PageDetailRecord>;
  update(id: string, data: { title?: string; icon?: string; content?: string }): Promise<PageDetailRecord>;
  delete(id: string): Promise<void>;
  exists(userId: string, id: string): Promise<boolean>;
}
