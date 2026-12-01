import { HttpError } from '../utils/httpError';
import type { IGoalRepository, GoalListFilters, GoalRecord } from '../repositories/IGoalRepository';
import type { IPageRepository } from '../repositories/IPageRepository';
import { GOAL_STATUSES, type CreateGoalDTO, type UpdateGoalDTO } from '../validators/goalValidator';

export interface IGoalService {
  list(userId: string, filters: GoalListFilters): Promise<GoalRecord[]>;
  getById(userId: string, id: string): Promise<GoalRecord>;
  create(userId: string, input: CreateGoalDTO): Promise<GoalRecord>;
  update(userId: string, id: string, input: UpdateGoalDTO): Promise<GoalRecord>;
  delete(userId: string, id: string): Promise<void>;
}

export class GoalService implements IGoalService {
  constructor(
    private readonly goalRepository: IGoalRepository,
    private readonly pageRepository: IPageRepository,
  ) {}

  list(userId: string, filters: GoalListFilters): Promise<GoalRecord[]> {
    const safeFilters: GoalListFilters = {};
    if (filters.pageId) safeFilters.pageId = filters.pageId;
    if (filters.status && GOAL_STATUSES.includes(filters.status as any)) safeFilters.status = filters.status;
    return this.goalRepository.listByUser(userId, safeFilters);
  }

  async getById(userId: string, id: string): Promise<GoalRecord> {
    const goal = await this.goalRepository.findById(userId, id);
    if (!goal) throw new HttpError(404, 'Meta não encontrada.');
    return goal;
  }

  async create(userId: string, input: CreateGoalDTO): Promise<GoalRecord> {
    const pageExists = await this.pageRepository.exists(userId, input.pageId);
    if (!pageExists) throw new HttpError(404, 'Página não encontrada.');

    return this.goalRepository.create(userId, {
      title: input.title,
      description: input.description ?? '',
      status: input.status ?? 'PENDING',
      progress: input.progress ?? 0,
      dueDate: (input.dueDate as Date | null | undefined) ?? null,
      pageId: input.pageId,
    });
  }

  async update(userId: string, id: string, input: UpdateGoalDTO): Promise<GoalRecord> {
    const exists = await this.goalRepository.exists(userId, id);
    if (!exists) throw new HttpError(404, 'Meta não encontrada.');

    if (input.pageId) {
      const pageExists = await this.pageRepository.exists(userId, input.pageId);
      if (!pageExists) throw new HttpError(404, 'Página não encontrada.');
    }

    const data: Record<string, unknown> = { ...input };
    if (input.dueDate === undefined) delete data.dueDate;
    return this.goalRepository.update(id, data);
  }

  async delete(userId: string, id: string): Promise<void> {
    const exists = await this.goalRepository.exists(userId, id);
    if (!exists) throw new HttpError(404, 'Meta não encontrada.');
    await this.goalRepository.delete(id);
  }
}
