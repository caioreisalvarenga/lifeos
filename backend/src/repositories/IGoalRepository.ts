import { Prisma } from '@prisma/client';

export const goalPageInclude = {
  page: { select: { id: true, title: true, icon: true } },
} satisfies Prisma.GoalInclude;

export type GoalRecord = Prisma.GoalGetPayload<{ include: typeof goalPageInclude }>;

export interface GoalListFilters {
  pageId?: string;
  status?: string;
}

export interface IGoalRepository {
  listByUser(userId: string, filters: GoalListFilters): Promise<GoalRecord[]>;
  findById(userId: string, id: string): Promise<GoalRecord | null>;
  create(userId: string, data: { title: string; description: string; status: string; progress: number; dueDate: Date | null; pageId: string }): Promise<GoalRecord>;
  update(id: string, data: Record<string, unknown>): Promise<GoalRecord>;
  delete(id: string): Promise<void>;
  exists(userId: string, id: string): Promise<boolean>;
}
