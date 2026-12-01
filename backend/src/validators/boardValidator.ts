import { z } from 'zod';

export const BOARD_COLORS = ['indigo', 'blue', 'emerald', 'amber', 'rose', 'violet', 'slate'] as const;
const dateValue = z.preprocess((value) => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? value : date;
}, z.date({ error: 'Data inválida.' }).nullable().optional());

export const createBoardSchema = z.object({
  title: z.string().trim().min(1, 'Informe o título do quadro.').max(120),
  description: z.string().trim().max(500).optional(),
  color: z.enum(BOARD_COLORS).optional(),
});
export const updateBoardSchema = z.object({
  title: z.string().trim().min(1, 'Informe o título do quadro.').max(120).optional(),
  description: z.string().trim().max(500).optional(),
  color: z.enum(BOARD_COLORS).optional(),
}).refine((d) => Object.keys(d).length > 0, { message: 'Informe ao menos um campo para atualizar.' });
export const createListSchema = z.object({ title: z.string().trim().min(1, 'Informe o título da lista.').max(120) });
export const updateListSchema = z.object({ title: z.string().trim().min(1, 'Informe o título da lista.').max(120).optional(), position: z.number().int().min(0).optional() }).refine((d) => Object.keys(d).length > 0, { message: 'Informe ao menos um campo para atualizar.' });
export const createCardSchema = z.object({ title: z.string().trim().min(1, 'Informe o título do cartão.').max(160), description: z.string().trim().max(4000).optional(), listId: z.string().min(1, 'Informe a lista do cartão.'), dueDate: dateValue });
export const updateCardSchema = z.object({ title: z.string().trim().min(1, 'Informe o título do cartão.').max(160).optional(), description: z.string().trim().max(4000).optional(), dueDate: dateValue, listId: z.string().min(1).optional(), position: z.number().int().min(0).optional() }).refine((d) => Object.keys(d).length > 0, { message: 'Informe ao menos um campo para atualizar.' });
