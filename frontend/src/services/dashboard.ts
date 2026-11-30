import { api } from '../lib/api';
import type { DashboardData } from '../types';

export const dashboardService = {
  async get() {
    const { data } = await api.get<DashboardData>('/dashboard');
    return data;
  },
};
