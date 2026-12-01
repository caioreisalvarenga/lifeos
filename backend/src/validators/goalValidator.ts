import { z } from 'zod';

export const GOAL_STATUSES = ['PENDING', 'IN_PROGRESS', 'DONE'] as const;
export const goalStatusSchema = z.enum(GOAL_STATUSES);

const dateValue = z.preprocess((value) => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? value : date;
}, z.date({ error: 'Data inválida.' }).nullable().optional());

export const createGoalSchema = z.object({
  title: z.string().trim().min(1, 'Informe o título da meta.').max(160),
  description: z.string().trim().max(2000).optional(),
  status: goalStatusSchema.optional(),
  progress: z.number().int().min(0).max(100).optional(),
  dueDate: dateValue,
  pageId: z.string().min(1, 'Selecione uma página para a meta.'),
});

export const updateGoalSchema = z
  .object({
    title: z.string().trim().min(1, 'Informe o título da meta.').max(160).optional(),
    description: z.string().trim().max(2000).optional(),
    status: goalStatusSchema.optional(),
    progress: z.number().int().min(0).max(100).optional(),
    dueDate: dateValue,
    pageId: z.string().min(1, 'Selecione uma página para a meta.').optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar.',
  });

export type CreateGoalDTO = z.infer<typeof createGoalSchema>;
export type UpdateGoalDTO = z.infer<typeof updateGoalSchema>;
