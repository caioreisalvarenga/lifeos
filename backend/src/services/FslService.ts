import { HttpError } from '../utils/httpError';
import type { IFslRepository, FslListFilters, FslRecord } from '../repositories/IFslRepository';
import type { IGoalRepository } from '../repositories/IGoalRepository';
import type { INoteRepository } from '../repositories/INoteRepository';
import type { CreateFslDTO, UpdateFslDTO } from '../validators/fslValidator';
import { fetchFslCover } from '../utils/fetchCover';

export interface IFslService {
  list(userId: string, filters: FslListFilters): Promise<FslRecord[]>;
  getById(userId: string, id: string): Promise<FslRecord>;
  create(userId: string, input: CreateFslDTO): Promise<FslRecord>;
  update(userId: string, id: string, input: UpdateFslDTO): Promise<FslRecord>;
  delete(userId: string, id: string): Promise<void>;
}

export class FslService implements IFslService {
  constructor(
    private readonly fslRepository: IFslRepository,
    private readonly goalRepository: IGoalRepository,
    private readonly noteRepository: INoteRepository,
  ) {}

  private async assertGoalOwnership(userId: string, goalId: string | null | undefined) {
    if (!goalId) return;
    const exists = await this.goalRepository.exists(userId, goalId);
    if (!exists) throw new HttpError(404, 'Meta não encontrada.');
  }

  private async assertNoteOwnership(userId: string, noteId: string | null | undefined) {
    if (!noteId) return;
    const exists = await this.noteRepository.exists(userId, noteId);
    if (!exists) throw new HttpError(404, 'Anotação não encontrada.');
  }

  list(userId: string, filters: FslListFilters) {
    return this.fslRepository.listByUser(userId, filters);
  }

  async getById(userId: string, id: string) {
    const item = await this.fslRepository.findById(userId, id);
    if (!item) throw new HttpError(404, 'Item não encontrado.');
    return item;
  }

  async create(userId: string, input: CreateFslDTO) {
    const goalId = input.goalId ?? null;
    const noteId = input.noteId ?? null;
    await Promise.all([this.assertGoalOwnership(userId, goalId), this.assertNoteOwnership(userId, noteId)]);
    const title = input.title.trim();
    const type = input.type ?? 'FILM';
    const coverUrl = input.coverUrl?.trim() ? input.coverUrl.trim() : await fetchFslCover(title, type);
    return this.fslRepository.create(userId, {
      title, type, status: input.status ?? 'PLANNED', review: input.review ?? '',
      rating: input.rating ?? null, coverUrl, goalId, noteId,
    });
  }

  async update(userId: string, id: string, input: UpdateFslDTO) {
    const existing = await this.fslRepository.findRawById(userId, id);
    if (!existing) throw new HttpError(404, 'Item não encontrado.');
    const checks: Promise<void>[] = [];
    if (input.goalId !== undefined) checks.push(this.assertGoalOwnership(userId, input.goalId));
    if (input.noteId !== undefined) checks.push(this.assertNoteOwnership(userId, input.noteId));
    await Promise.all(checks);
    const nextTitle = input.title === undefined ? existing.title : input.title.trim();
    const nextType = input.type ?? existing.type;
    const titleOrTypeChanged = nextTitle !== existing.title || nextType !== existing.type;
    let coverUrl = input.coverUrl !== undefined ? input.coverUrl.trim() : undefined;
    if (coverUrl === undefined && (titleOrTypeChanged || !existing.coverUrl)) {
      coverUrl = await fetchFslCover(nextTitle, nextType);
    }
    const data: any = { ...input, title: input.title === undefined ? undefined : nextTitle };
    if (coverUrl !== undefined) data.coverUrl = coverUrl;
    return this.fslRepository.update(id, data);
  }

  async delete(userId: string, id: string) {
    const existing = await this.fslRepository.findRawById(userId, id);
    if (!existing) throw new HttpError(404, 'Item não encontrado.');
    await this.fslRepository.delete(id);
  }
}
