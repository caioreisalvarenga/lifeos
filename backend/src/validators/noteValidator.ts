import { z } from 'zod';

export const NOTE_COLORS = ['yellow', 'blue', 'green', 'pink', 'purple', 'slate'] as const;
export const noteColorSchema = z.enum(NOTE_COLORS);

export const createNoteSchema = z.object({
  title: z.string().trim().max(200).optional(),
  content: z.string().max(100_000, 'A anotação é muito grande.').optional(),
  color: noteColorSchema.optional(),
  pinned: z.boolean().optional(),
  pageId: z.string().min(1).nullable().optional(),
});

export const updateNoteSchema = z
  .object({
    title: z.string().trim().min(1, 'O título não pode ficar vazio.').max(200).optional(),
    content: z.string().max(100_000, 'A anotação é muito grande.').optional(),
    color: noteColorSchema.optional(),
    pinned: z.boolean().optional(),
    pageId: z.string().min(1).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar.',
  });

export type CreateNoteDTO = z.infer<typeof createNoteSchema>;
export type UpdateNoteDTO = z.infer<typeof updateNoteSchema>;
