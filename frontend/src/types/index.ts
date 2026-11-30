export type Theme = 'dark' | 'light';

export type GoalStatus = 'PENDING' | 'IN_PROGRESS' | 'DONE';

export type NoteColor = 'yellow' | 'blue' | 'green' | 'pink' | 'purple' | 'slate';

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface GoalPageRef {
  id: string;
  title: string;
  icon: string;
}

export interface GoalPreview {
  id: string;
  title: string;
  status: GoalStatus;
  progress: number;
  dueDate: string | null;
}

export interface Goal extends GoalPreview {
  description: string;
  userId: string;
  pageId: string;
  page?: GoalPageRef;
  createdAt: string;
  updatedAt: string;
}

export interface PageSummary {
  id: string;
  title: string;
  icon: string;
  createdAt: string;
  updatedAt: string;
  goals: GoalPreview[];
}

export interface PageDetail {
  id: string;
  title: string;
  icon: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  goals: Goal[];
}

export interface DashboardStats {
  pages: number;
  notes: number;
  standaloneNotes: number;
  totalGoals: number;
  activeGoals: number;
  completedGoals: number;
  overdueGoals: number;
  averageProgress: number;
}

export interface DashboardData {
  stats: DashboardStats;
  activeGoals: Goal[];
  recentPages: PageSummary[];
}

export interface GoalInput {
  title: string;
  description?: string;
  status?: GoalStatus;
  progress?: number;
  dueDate?: string | null;
  pageId: string;
}

export interface PageUpdateInput {
  title?: string;
  icon?: string;
  content?: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  color: NoteColor;
  pinned: boolean;
  pageId: string | null;
  page?: GoalPageRef | null;
  createdAt: string;
  updatedAt: string;
}

export interface NoteInput {
  title?: string;
  content?: string;
  color?: NoteColor;
  pinned?: boolean;
  pageId?: string | null;
}

export type Locale = 'pt-BR' | 'en-US' | 'es-ES';
export type WeekStart = 'sunday' | 'monday';
export type DateFormat = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';

export interface SettingsProfile {
  id: string;
  name: string;
  email: string;
  bio: string;
  createdAt: string;
}

export interface SettingsPreferences {
  timezone: string;
  locale: Locale;
  weekStart: WeekStart;
  dateFormat: DateFormat;
}

export interface SettingsNotifications {
  emailNotifications: boolean;
  goalReminders: boolean;
  weeklyDigest: boolean;
  productUpdates: boolean;
}

export interface AppSettings {
  profile: SettingsProfile;
  preferences: SettingsPreferences;
  notifications: SettingsNotifications;
}

export type FslType = 'FILM' | 'SERIES' | 'BOOK';
export type FslStatus = 'PLANNED' | 'IN_PROGRESS' | 'DONE';

export interface FslItem {
  id: string;
  title: string;
  type: FslType;
  status: FslStatus;
  review: string;
  rating: number | null;
  coverUrl: string;
  goalId: string | null;
  noteId: string | null;
  goal?: { id: string; title: string; status: GoalStatus } | null;
  note?: { id: string; title: string; color: NoteColor } | null;
  createdAt: string;
  updatedAt: string;
}

export interface FslInput {
  title?: string;
  type?: FslType;
  status?: FslStatus;
  review?: string;
  rating?: number | null;
  coverUrl?: string;
  goalId?: string | null;
  noteId?: string | null;
}

export type BoardColor = 'indigo' | 'blue' | 'emerald' | 'amber' | 'rose' | 'violet' | 'slate';

export interface BoardSummary {
  id: string;
  title: string;
  description: string;
  color: BoardColor;
  createdAt: string;
  updatedAt: string;
  listsCount: number;
  cardsCount: number;
}

export interface BoardCard {
  id: string;
  title: string;
  description: string;
  position: number;
  dueDate: string | null;
  listId: string;
  createdAt: string;
  updatedAt: string;
}

export interface BoardList {
  id: string;
  title: string;
  position: number;
  boardId: string;
  createdAt: string;
  updatedAt: string;
  cards: BoardCard[];
}

export interface BoardDetail {
  id: string;
  title: string;
  description: string;
  color: BoardColor;
  createdAt: string;
  updatedAt: string;
  lists: BoardList[];
}

export interface BoardInput {
  title: string;
  description?: string;
  color?: BoardColor;
}

export interface BoardListInput {
  title: string;
}

export interface BoardCardInput {
  title: string;
  description?: string;
  listId: string;
  dueDate?: string | null;
}
