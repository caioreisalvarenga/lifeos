import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Upload, Wand2 } from 'lucide-react';
import { goalsService } from '../services/goals';
import { useGoalsStore } from '../store/goals';
import { usePagesStore } from '../store/pages';
import type { Goal, GoalStatus } from '../types';
import { getErrorMessage, STATUS_OPTIONS, toDateInputValue } from '../lib/utils';
import { Button } from './Button';
import { Modal } from './Modal';
import {
  parseGoalsCsv,
  parseSingleGoalFromText,
  readImportFile,
} from '../lib/exportImport';
import { formatGoalFields } from '../lib/format';

interface GoalModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: (goal: Goal) => void;
  goal?: Goal | null;
  defaultPageId?: string;
  lockPage?: boolean;
}

interface FormState {
  title: string;
  description: string;
  status: GoalStatus;
  progress: number;
  dueDate: string;
  pageId: string;
}

const EMPTY_FORM: FormState = {
  title: '',
  description: '',
  status: 'PENDING',
  progress: 0,
  dueDate: '',
  pageId: '',
};

export function GoalModal({
  open,
  onClose,
  onSaved,
  goal,
  defaultPageId,
  lockPage = false,
}: GoalModalProps) {
  const pages = usePagesStore((state) => state.pages);
  const fetchPages = usePagesStore((state) => state.fetchPages);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;

    void fetchPages();

    setError(null);
    setForm(
      goal
        ? {
            title: goal.title,
            description: goal.description ?? '',
            status: goal.status,
            progress: goal.progress,
            dueDate: toDateInputValue(goal.dueDate),
            pageId: goal.pageId,
          }
        : {
            ...EMPTY_FORM,
            pageId: defaultPageId ?? '',
          },
    );
  }, [open, goal, defaultPageId, fetchPages]);

  useEffect(() => {
    if (!open) return;
    if (form.pageId) return;
    const fallback = defaultPageId ?? pages[0]?.id;
    if (fallback) {
      setForm((current) => ({ ...current, pageId: fallback }));
    }
  }, [open, pages, defaultPageId, form.pageId]);

  function patch(values: Partial<FormState>) {
    setForm((current) => ({ ...current, ...values }));
  }

  function handleStatusChange(status: GoalStatus) {
    setForm((current) => ({
      ...current,
      status,
      progress: status === 'DONE' ? 100 : current.progress,
    }));
  }

  function handleProgressChange(progress: number) {
    const value = Math.min(100, Math.max(0, progress));
    setForm((current) => ({
      ...current,
      progress: value,
      status: value === 100 ? 'DONE' : current.status === 'DONE' ? 'IN_PROGRESS' : current.status,
    }));
  }

  async function handleImportFile(file: File) {
    setImporting(true);
    setError(null);
    try {
      const { kind, text } = await readImportFile(file);
      const imported = kind === 'pdf' ? parseSingleGoalFromText(text, file.name) : (parseGoalsCsv(text)[0] ?? null);
      if (!imported) {
        setError('Nenhuma meta válida encontrada no arquivo.');
        return;
      }

      const byTitle = new Map(pages.map((p) => [p.title.toLowerCase(), p.id]));
      const matchedPageId = imported.pageTitle ? byTitle.get(imported.pageTitle.toLowerCase()) : undefined;
      const dueDate = imported.dueDate ? imported.dueDate.slice(0, 10) : '';

      setForm((current) => ({
        ...current,
        title: imported.title || current.title,
        description: imported.description ?? current.description,
        status: imported.status ?? current.status,
        progress: imported.progress ?? current.progress,
        dueDate: dueDate || current.dueDate,
        pageId: matchedPageId || current.pageId,
      }));
    } catch (e) {
      setError(getErrorMessage(e, 'Não foi possível importar o arquivo.'));
    } finally {
      setImporting(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!form.title.trim()) {
      setError('Dê um título para a sua meta.');
      return;
    }

    if (!form.pageId) {
      setError('Crie uma página e selecione onde a meta será guardada.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        status: form.status,
        progress: form.progress,
        dueDate: form.dueDate ? new Date(`${form.dueDate}T12:00:00`).toISOString() : null,
        pageId: form.pageId,
      };

      const saved = goal
        ? await goalsService.update(goal.id, payload)
        : await goalsService.create(payload);

      useGoalsStore.getState().upsertGoal(saved);
      onSaved(saved);
      onClose();
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Não foi possível salvar a meta.'));
    } finally {
      setSaving(false);
    }
  }

  const noPages = pages.length === 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={goal ? 'Editar meta' : 'Nova meta'}
      description={
        goal
          ? 'Atualize status, prazo e progresso.'
          : 'Transforme uma intenção em algo mensurável e conecte à sua página.'
      }
      size="lg"
      footer={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="goal-form" loading={saving} disabled={noPages}>
            {goal ? 'Salvar alterações' : 'Criar meta'}
          </Button>
        </>
      }
    >
      <form id="goal-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-line bg-canvas/40 px-3 py-2.5">
          <p className="text-[11px] leading-relaxed text-faint">
            {goal ? 'Importar ou formatar os dados desta meta.' : 'Criar a partir de um arquivo ou formatar os campos.'}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                const formatted = formatGoalFields({ title: form.title, description: form.description });
                patch({ title: formatted.title, description: formatted.description });
              }}
            >
              <Wand2 className="h-3.5 w-3.5" />
              Formatar
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv,.pdf,application/pdf"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) await handleImportFile(file);
              }}
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => fileRef.current?.click()}
              loading={importing}
            >
              {!importing ? <Upload className="h-3.5 w-3.5" /> : null}
              Importar CSV/PDF
            </Button>
          </div>
        </div>
        <div>
          <label htmlFor="goal-title" className="field-label">
            Título da meta
          </label>
          <input
            id="goal-title"
            autoFocus
            value={form.title}
            onChange={(event) => patch({ title: event.target.value })}
            className="field"
            placeholder="Ex.: Correr 10 km sem parar"
            maxLength={160}
          />
        </div>

        <div>
          <label htmlFor="goal-description" className="field-label">
            Descrição <span className="font-normal text-faint">(opcional)</span>
          </label>
          <textarea
            id="goal-description"
            value={form.description}
            onChange={(event) => patch({ description: event.target.value })}
            className="field min-h-[76px] resize-y"
            placeholder="Como você vai medir o sucesso? Qual o próximo passo?"
            maxLength={2000}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="goal-page" className="field-label">
              Página
            </label>
            <select
              id="goal-page"
              value={form.pageId}
              onChange={(event) => patch({ pageId: event.target.value })}
              className="field appearance-none"
              disabled={lockPage || noPages}
            >
              {noPages ? <option value="">Nenhuma página criada</option> : null}
              {pages.map((page) => (
                <option key={page.id} value={page.id}>
                  {page.icon} {page.title}
                </option>
              ))}
            </select>
            {noPages ? (
              <p className="mt-1.5 text-[11px] text-amber-600 dark:text-amber-400">
                Crie uma página antes de adicionar metas.
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="goal-due" className="field-label">
              Data limite
            </label>
            <input
              id="goal-due"
              type="date"
              value={form.dueDate}
              onChange={(event) => patch({ dueDate: event.target.value })}
              className="field"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="goal-status" className="field-label">
              Status
            </label>
            <select
              id="goal-status"
              value={form.status}
              onChange={(event) => handleStatusChange(event.target.value as GoalStatus)}
              className="field appearance-none"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="goal-progress" className="text-xs font-medium text-muted">
                Progresso
              </label>
              <span className="text-xs font-semibold tabular-nums text-ink">{form.progress}%</span>
            </div>
            <div className="flex h-10 items-center gap-3 rounded-lg border border-line bg-canvas px-3">
              <input
                id="goal-progress"
                type="range"
                min={0}
                max={100}
                step={5}
                value={form.progress}
                onChange={(event) => handleProgressChange(Number(event.target.value))}
                className="w-full cursor-pointer"
              />
            </div>
          </div>
        </div>

        {error ? (
          <p className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
