import axios from 'axios';
import clsx, { type ClassValue } from 'clsx';
import { useLocaleStore, type Locale } from '../store/locale';
import { translate } from '../i18n';
import type { BoardColor, GoalStatus, NoteColor } from '../types';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

const API_ERROR_MAP: Record<string, string> = {
  'Invalid credentials.': 'errors.invalidCredentials',
  'Email already in use.': 'errors.emailInUse',
  'User not found.': 'errors.userNotFound',
  'Page not found.': 'errors.pageNotFound',
  'Note not found.': 'errors.noteNotFound',
  'Goal not found.': 'errors.goalNotFound',
  'Board not found.': 'errors.boardNotFound',
  'Item not found.': 'errors.itemNotFound',
  'Current password is incorrect.': 'errors.currentPasswordIncorrect',
  'Password is incorrect.': 'errors.passwordIncorrect',
  'This email is already in use by another account.': 'errors.emailInUseOther',
  'The import file does not contain data to import.': 'errors.importEmpty',
};

export function getErrorMessage(error: unknown, fallback?: string) {
  const locale = useLocaleStore.getState().locale;
  const fb = fallback ?? translate(locale, 'errors.generic');
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; error?: string } | undefined;
    const msg = data?.message || data?.error;
    if (msg) {
      const key = API_ERROR_MAP[msg];
      if (key) return translate(locale, key);
      // if backend already returns localized/english message, show it
      return msg;
    }
    if (error.code === 'ECONNABORTED') return translate(locale, 'errors.timeout');
    if (!error.response) return translate(locale, 'errors.network');
  }
  if (error instanceof Error && error.message) return error.message;
  return fb;
}

export const GOAL_STATUS_META: Record<
  GoalStatus,
  { label: string; labelKey: string; badge: string; dot: string }
> = {
  PENDING: {
    label: 'Pending',
    labelKey: 'status.PENDING',
    badge: 'bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400',
    dot: 'bg-amber-500',
  },
  IN_PROGRESS: {
    label: 'In progress',
    labelKey: 'status.IN_PROGRESS',
    badge: 'bg-sky-500/10 text-sky-700 ring-sky-500/20 dark:text-sky-400',
    dot: 'bg-sky-500',
  },
  DONE: {
    label: 'Done',
    labelKey: 'status.DONE',
    badge: 'bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-400',
    dot: 'bg-emerald-500',
  },
};

export const STATUS_OPTIONS: { value: GoalStatus; label: string; labelKey: string }[] = [
  { value: 'PENDING', label: 'Pending', labelKey: 'status.PENDING' },
  { value: 'IN_PROGRESS', label: 'In progress', labelKey: 'status.IN_PROGRESS' },
  { value: 'DONE', label: 'Done', labelKey: 'status.DONE' },
];

export const NOTE_COLOR_META: Record<
  NoteColor,
  { label: string; labelKey: string; card: string; dot: string; chip: string }
> = {
  yellow: {
    label: 'Yellow',
    labelKey: 'noteColors.yellow',
    card: 'border-amber-500/30 bg-amber-500/[0.08] dark:border-amber-400/25 dark:bg-amber-400/[0.08]',
    dot: 'bg-amber-400',
    chip: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  },
  blue: {
    label: 'Blue',
    labelKey: 'noteColors.blue',
    card: 'border-sky-500/30 bg-sky-500/[0.08] dark:border-sky-400/25 dark:bg-sky-400/[0.08]',
    dot: 'bg-sky-400',
    chip: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  },
  green: {
    label: 'Green',
    labelKey: 'noteColors.green',
    card: 'border-emerald-500/30 bg-emerald-500/[0.08] dark:border-emerald-400/25 dark:bg-emerald-400/[0.08]',
    dot: 'bg-emerald-400',
    chip: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  },
  pink: {
    label: 'Pink',
    labelKey: 'noteColors.pink',
    card: 'border-rose-500/30 bg-rose-500/[0.08] dark:border-rose-400/25 dark:bg-rose-400/[0.08]',
    dot: 'bg-rose-400',
    chip: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
  },
  purple: {
    label: 'Purple',
    labelKey: 'noteColors.purple',
    card: 'border-violet-500/30 bg-violet-500/[0.08] dark:border-violet-400/25 dark:bg-violet-400/[0.08]',
    dot: 'bg-violet-400',
    chip: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
  },
  slate: {
    label: 'Gray',
    labelKey: 'noteColors.slate',
    card: 'border-slate-500/30 bg-slate-500/[0.08] dark:border-slate-400/25 dark:bg-slate-400/[0.08]',
    dot: 'bg-slate-400',
    chip: 'bg-slate-500/15 text-slate-700 dark:text-slate-300',
  },
};

export const NOTE_COLORS = Object.keys(NOTE_COLOR_META) as NoteColor[];

export const BOARD_COLOR_META: Record<
  BoardColor,
  { label: string; labelKey: string; card: string; dot: string; badge: string }
> = {
  indigo: {
    label: 'Indigo',
    labelKey: 'boardColors.indigo',
    card: 'from-indigo-500/18 to-indigo-500/5 border-indigo-500/20',
    dot: 'bg-indigo-500',
    badge: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  },
  blue: {
    label: 'Blue',
    labelKey: 'boardColors.blue',
    card: 'from-sky-500/18 to-sky-500/5 border-sky-500/20',
    dot: 'bg-sky-500',
    badge: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  },
  emerald: {
    label: 'Green',
    labelKey: 'boardColors.emerald',
    card: 'from-emerald-500/18 to-emerald-500/5 border-emerald-500/20',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  amber: {
    label: 'Amber',
    labelKey: 'boardColors.amber',
    card: 'from-amber-500/18 to-amber-500/5 border-amber-500/20',
    dot: 'bg-amber-500',
    badge: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  rose: {
    label: 'Rose',
    labelKey: 'boardColors.rose',
    card: 'from-rose-500/18 to-rose-500/5 border-rose-500/20',
    dot: 'bg-rose-500',
    badge: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
  },
  violet: {
    label: 'Violet',
    labelKey: 'boardColors.violet',
    card: 'from-violet-500/18 to-violet-500/5 border-violet-500/20',
    dot: 'bg-violet-500',
    badge: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  },
  slate: {
    label: 'Gray',
    labelKey: 'boardColors.slate',
    card: 'from-slate-500/18 to-slate-500/5 border-slate-500/20',
    dot: 'bg-slate-500',
    badge: 'bg-slate-500/10 text-slate-700 dark:text-slate-300',
  },
};

export const BOARD_COLORS = Object.keys(BOARD_COLOR_META) as BoardColor[];

function getLocale(locale?: Locale): Locale {
  return locale ?? useLocaleStore.getState().locale;
}

function toIntlLocale(locale: Locale) {
  return locale === 'pt-BR' ? 'pt-BR' : 'en-US';
}

export function formatDate(value?: string | null, locale?: Locale) {
  const loc = getLocale(locale);
  if (!value) return translate(loc, 'format.noDeadline');
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return translate(loc, 'format.noDeadline');
  return date.toLocaleDateString(toIntlLocale(loc), {
    day: '2-digit',
    month: 'short',
    year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  });
}

export function formatLongDate(date = new Date(), locale?: Locale) {
  const loc = getLocale(locale);
  const formatted = date.toLocaleDateString(toIntlLocale(loc), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function timeAgo(value?: string | null, locale?: Locale) {
  const loc = getLocale(locale);
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const formatter = new Intl.RelativeTimeFormat(toIntlLocale(loc), { numeric: 'auto' });

  if (Math.abs(seconds) < 60) return translate(loc, 'format.justNow');
  const minutes = Math.round(seconds / 60);
  if (Math.abs(minutes) < 60) return formatter.format(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return formatter.format(hours, 'hour');
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 30) return formatter.format(days, 'day');
  const months = Math.round(days / 30);
  if (Math.abs(months) < 12) return formatter.format(months, 'month');
  return formatter.format(Math.round(days / 365), 'year');
}

export function isOverdue(dueDate?: string | null, status?: GoalStatus) {
  if (!dueDate || status === 'DONE') return false;
  const date = new Date(dueDate);
  if (Number.isNaN(date.getTime())) return false;
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);
  return endOfDay.getTime() < Date.now();
}

export function toDateInputValue(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 10);
}

export function getGreeting(locale?: Locale) {
  const loc = getLocale(locale);
  const hour = new Date().getHours();
  if (hour < 12) return translate(loc, 'dashboard.greetingMorning');
  if (hour < 18) return translate(loc, 'dashboard.greetingAfternoon');
  return translate(loc, 'dashboard.greetingEvening');
}

export function averageProgress(goals: { progress: number }[]) {
  if (goals.length === 0) return 0;
  return Math.round(goals.reduce((total, goal) => total + goal.progress, 0) / goals.length);
}
