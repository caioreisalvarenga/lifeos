import { HttpError } from '../utils/httpError';
import type { INoteRepository, NoteListFilters, NoteRecord } from '../repositories/INoteRepository';
import type { IPageRepository } from '../repositories/IPageRepository';
import type { CreateNoteDTO, UpdateNoteDTO } from '../validators/noteValidator';

export interface INoteService {
  list(userId: string, filters: NoteListFilters): Promise<NoteRecord[]>;
  getById(userId: string, id: string): Promise<NoteRecord>;
  create(userId: string, input: CreateNoteDTO): Promise<NoteRecord>;
  update(userId: string, id: string, input: UpdateNoteDTO): Promise<NoteRecord>;
  delete(userId: string, id: string): Promise<void>;
}

export class NoteService implements INoteService {
  constructor(
    private readonly noteRepository: INoteRepository,
    private readonly pageRepository: IPageRepository,
  ) {}

  private async assertPageOwnership(userId: string, pageId: string | null | undefined) {
    if (!pageId) return;
    const exists = await this.pageRepository.exists(userId, pageId);
    if (!exists) throw new HttpError(404, 'Página não encontrada.');
  }

  list(userId: string, filters: NoteListFilters): Promise<NoteRecord[]> {
    return this.noteRepository.listByUser(userId, filters);
  }

  async getById(userId: string, id: string): Promise<NoteRecord> {
    const note = await this.noteRepository.findById(userId, id);
    if (!note) throw new HttpError(404, 'Anotação não encontrada.');
    return note;
  }

  async create(userId: string, input: CreateNoteDTO): Promise<NoteRecord> {
    const pageId = input.pageId ?? null;
    await this.assertPageOwnership(userId, pageId);
    return this.noteRepository.create(userId, {
      title: input.title?.trim() || 'Nova anotação',
      content: input.content ?? '',
      color: input.color ?? 'yellow',
      pinned: input.pinned ?? false,
      pageId,
    });
  }

  async update(userId: string, id: string, input: UpdateNoteDTO): Promise<NoteRecord> {
    const exists = await this.noteRepository.exists(userId, id);
    if (!exists) throw new HttpError(404, 'Anotação não encontrada.');
    if (input.pageId !== undefined && input.pageId !== null) {
      await this.assertPageOwnership(userId, input.pageId);
    }
    const data: Record<string, unknown> = { ...input };
    if (input.title !== undefined) data.title = input.title.trim() || 'Nova anotação';
    return this.noteRepository.update(id, data);
  }

  async delete(userId: string, id: string): Promise<void> {
    const exists = await this.noteRepository.exists(userId, id);
    if (!exists) throw new HttpError(404, 'Anotação não encontrada.');
    await this.noteRepository.delete(id);
  }
}
