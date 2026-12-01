import { z } from 'zod';

export const createPageSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  icon: z.string().trim().min(1).max(16).optional(),
});

export const updatePageSchema = z
  .object({
    title: z.string().trim().min(1, 'O título não pode ficar vazio.').max(200).optional(),
    icon: z.string().trim().min(1).max(16).optional(),
    content: z.string().max(3_500_000, 'O conteúdo da página é muito grande.').optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar.',
  });

export type CreatePageDTO = z.infer<typeof createPageSchema>;
export type UpdatePageDTO = z.infer<typeof updatePageSchema>;
