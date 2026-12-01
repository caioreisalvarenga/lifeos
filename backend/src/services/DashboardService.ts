import type { IDashboardRepository } from '../repositories/IDashboardRepository';

export interface IDashboardService {
  getDashboard(userId: string): Promise<{ stats: any; activeGoals: any[]; recentPages: any[] }>;
}

export class DashboardService implements IDashboardService {
  constructor(private readonly dashboardRepository: IDashboardRepository) {}

  async getDashboard(userId: string) {
    const [stats, activeGoals, recentPages] = await Promise.all([
      this.dashboardRepository.getStats(userId),
      this.dashboardRepository.getActiveGoals(userId),
      this.dashboardRepository.getRecentPages(userId),
    ]);
    return { stats, activeGoals, recentPages };
  }
}
