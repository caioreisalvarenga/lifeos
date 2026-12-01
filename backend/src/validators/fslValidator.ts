import { z } from 'zod';

export const FSL_TYPES = ['FILM', 'SERIES', 'BOOK'] as const;
export const FSL_STATUSES = ['PLANNED', 'IN_PROGRESS', 'DONE'] as const;
export const fslTypeSchema = z.enum(FSL_TYPES);
export const fslStatusSchema = z.enum(FSL_STATUSES);

export const createFslSchema = z.object({
  title: z.string().trim().min(1, 'O título é obrigatório.').max(200),
  type: fslTypeSchema.optional(),
  status: fslStatusSchema.optional(),
  review: z.string().max(20_000).optional(),
  rating: z.number().int().min(0).max(10).nullable().optional(),
  coverUrl: z.string().url().max(2000).or(z.literal('')).optional(),
  goalId: z.string().min(1).nullable().optional(),
  noteId: z.string().min(1).nullable().optional(),
});

export const updateFslSchema = z
  .object({
    title: z.string().trim().min(1, 'O título não pode ficar vazio.').max(200).optional(),
    type: fslTypeSchema.optional(),
    status: fslStatusSchema.optional(),
    review: z.string().max(20_000).optional(),
    rating: z.number().int().min(0).max(10).nullable().optional(),
    coverUrl: z.string().url().max(2000).or(z.literal('')).optional(),
    goalId: z.string().min(1).nullable().optional(),
    noteId: z.string().min(1).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Informe ao menos um campo para atualizar.' });

export type CreateFslDTO = z.infer<typeof createFslSchema>;
export type UpdateFslDTO = z.infer<typeof updateFslSchema>;
