import { HttpError } from '../utils/httpError';
import type { IPageRepository, PageDetailRecord, PageSummaryRecord } from '../repositories/IPageRepository';
import type { CreatePageDTO, UpdatePageDTO } from '../validators/pageValidator';

export interface IPageService {
  list(userId: string): Promise<PageSummaryRecord[]>;
  getById(userId: string, id: string): Promise<PageDetailRecord>;
  create(userId: string, input: CreatePageDTO): Promise<PageDetailRecord>;
  update(userId: string, id: string, input: UpdatePageDTO): Promise<PageDetailRecord>;
  delete(userId: string, id: string): Promise<void>;
}

export class PageService implements IPageService {
  constructor(private readonly pageRepository: IPageRepository) {}

  list(userId: string): Promise<PageSummaryRecord[]> {
    return this.pageRepository.listByUser(userId);
  }

  async getById(userId: string, id: string): Promise<PageDetailRecord> {
    const page = await this.pageRepository.findById(userId, id);
    if (!page) throw new HttpError(404, 'Página não encontrada.');
    return page;
  }

  create(userId: string, input: CreatePageDTO): Promise<PageDetailRecord> {
    return this.pageRepository.create(userId, {
      title: input.title ?? 'Sem título',
      icon: input.icon ?? '??',
      content: '',
    });
  }

  async update(userId: string, id: string, input: UpdatePageDTO): Promise<PageDetailRecord> {
    const exists = await this.pageRepository.exists(userId, id);
    if (!exists) throw new HttpError(404, 'Página não encontrada.');
    return this.pageRepository.update(id, input);
  }

  async delete(userId: string, id: string): Promise<void> {
    const exists = await this.pageRepository.exists(userId, id);
    if (!exists) throw new HttpError(404, 'Página não encontrada.');
    await this.pageRepository.delete(id);
  }
}
