import { z } from 'zod';

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(80, 'The name is too long.'),
  email: z.string().trim().min(1, 'Enter your email.').email('Enter a valid email.').transform((v) => v.toLowerCase()),
  bio: z.string().trim().max(280, 'Bio must be at most 280 characters.').optional(),
});

export const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password.'),
  newPassword: z.string().min(6, 'The new password must be at least 6 characters.').max(100, 'The password is too long.'),
  confirmPassword: z.string().min(1, 'Confirm the new password.'),
}).refine((d) => d.newPassword === d.confirmPassword, { message: 'Passwords do not match.', path: ['confirmPassword'] })
  .refine((d) => d.newPassword !== d.currentPassword, { message: 'The new password must be different from the current one.', path: ['newPassword'] });

export const preferencesSchema = z.object({
  timezone: z.string().trim().min(1, 'Choose a timezone.').max(64),
  locale: z.enum(['pt-BR', 'en-US', 'en']).transform((v) => (v === 'en-US' ? 'en' : v)),
  weekStart: z.enum(['sunday', 'monday']),
  dateFormat: z.enum(['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']),
});

export const notificationsSchema = z.object({
  emailNotifications: z.boolean(),
  goalReminders: z.boolean(),
  weeklyDigest: z.boolean(),
  productUpdates: z.boolean(),
});

export const deleteAccountSchema = z.object({ password: z.string().min(1, 'Enter your password to confirm.') });

const importPageSchema = z.object({ id: z.string().optional(), title: z.string().trim().max(200).optional(), icon: z.string().trim().max(32).optional(), content: z.string().max(3_500_000).optional(), createdAt: z.string().optional(), updatedAt: z.string().optional() });
const importGoalSchema = z.object({ id: z.string().optional(), title: z.string().trim().min(1).max(160), description: z.string().max(2000).optional(), status: z.enum(['PENDING', 'IN_PROGRESS', 'DONE']).optional(), progress: z.number().int().min(0).max(100).optional(), dueDate: z.string().nullable().optional(), pageId: z.string().optional(), pageIndex: z.number().int().min(0).optional(), pageTitle: z.string().optional(), createdAt: z.string().optional(), updatedAt: z.string().optional() });
const importNoteSchema = z.object({ id: z.string().optional(), title: z.string().trim().max(200).optional(), content: z.string().max(100_000).optional(), color: z.enum(['yellow', 'blue', 'green', 'pink', 'purple', 'slate']).optional(), pinned: z.boolean().optional(), pageId: z.string().nullable().optional(), pageIndex: z.number().int().min(0).nullable().optional(), pageTitle: z.string().nullable().optional(), createdAt: z.string().optional(), updatedAt: z.string().optional() });
const importFslSchema = z.object({ id: z.string().optional(), title: z.string().trim().min(1).max(200), type: z.enum(['FILM', 'SERIES', 'BOOK']).optional(), status: z.enum(['PLANNED', 'IN_PROGRESS', 'DONE']).optional(), review: z.string().max(20_000).optional(), rating: z.number().int().min(0).max(10).nullable().optional(), coverUrl: z.string().max(2000).optional(), goalId: z.string().nullable().optional(), noteId: z.string().nullable().optional(), createdAt: z.string().optional(), updatedAt: z.string().optional() });

export const importDataSchema = z.object({
  mode: z.enum(['merge', 'replace']).default('merge'),
  pages: z.array(importPageSchema).max(500).default([]),
  goals: z.array(importGoalSchema).max(2000).default([]),
  notes: z.array(importNoteSchema).max(2000).default([]),
  fslItems: z.array(importFslSchema).max(2000).default([]),
});

export type ImportDataDTO = z.infer<typeof importDataSchema>;
