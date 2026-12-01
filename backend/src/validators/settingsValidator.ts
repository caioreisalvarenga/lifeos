import { z } from 'zod';

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome.').max(80, 'O nome é muito longo.'),
  email: z.string().trim().min(1, 'Informe seu e-mail.').email('Informe um e-mail válido.').transform((v) => v.toLowerCase()),
  bio: z.string().trim().max(280, 'A bio deve ter no máximo 280 caracteres.').optional(),
});

export const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Informe a senha atual.'),
  newPassword: z.string().min(6, 'A nova senha deve ter pelo menos 6 caracteres.').max(100, 'A senha é muito longa.'),
  confirmPassword: z.string().min(1, 'Confirme a nova senha.'),
}).refine((d) => d.newPassword === d.confirmPassword, { message: 'As senhas não coincidem.', path: ['confirmPassword'] })
  .refine((d) => d.newPassword !== d.currentPassword, { message: 'A nova senha precisa ser diferente da atual.', path: ['newPassword'] });

export const preferencesSchema = z.object({
  timezone: z.string().trim().min(1, 'Escolha um fuso horário.').max(64),
  locale: z.enum(['pt-BR', 'en-US', 'es-ES']),
  weekStart: z.enum(['sunday', 'monday']),
  dateFormat: z.enum(['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']),
});

export const notificationsSchema = z.object({
  emailNotifications: z.boolean(),
  goalReminders: z.boolean(),
  weeklyDigest: z.boolean(),
  productUpdates: z.boolean(),
});

export const deleteAccountSchema = z.object({ password: z.string().min(1, 'Informe sua senha para confirmar.') });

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
