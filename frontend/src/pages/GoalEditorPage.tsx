import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import {
import { useI18n } from '../i18n';
  CalendarDays,
  ChevronRight,
  CircleAlert,
  Cloud,
  Loader2,
  Target,
  Trash2,
  Wand2,
} from 'lucide-react';
import { goalsService } from '../services/goals';
import { useGoalsStore } from '../store/goals';
import { usePagesStore } from '../store/pages';
import type { Goal, GoalInput, GoalStatus } from '../types';
import {
  STATUS_OPTIONS,
  cn,
  formatDate,
  getErrorMessage,
  timeAgo,
  toDateInputValue,
} from '../lib/utils';
import { Button } from '../components/Button';
import { ExportImportMenu } from '../components/ExportImportMenu';
import { ProgressBar } from '../components/ProgressBar';
import { SaveIndicator, type SaveState } from '../components/SaveIndicator';
import { StatusBadge } from '../components/StatusBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { parseGoalsCsv, parseSingleGoalFromText, readImportFile } from '../lib/exportImport';
import { formatGoalFields } from '../lib/format';

export function GoalEditorPage() {
  const { t } = useI18n();
  const { goalId } = useParams<{ goalId: string }>();
  const navigate = useNavigate();

  const upsertGoal = useGoalsStore((state) => state.upsertGoal);
  const removeGoal = useGoalsStore((state) => state.removeGoal);
  const pages = usePagesStore((state) => state.pages);
  const fetchPages = usePagesStore((state) => state.fetchPages);

  const [goal, setGoal] = useState<Goal | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<GoalStatus>('PENDING');
  const [progress, setProgress] = useState(0);
  const [dueDate, setDueDate] = useState('');
  const [pageId, setPageId] = useState('');

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [deleting, setDeleting] = useState(false);
  const [confirmState, setConfirmState] = useState<{ type: 'delete' } | { type: 'import'; file: File } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const pendingRef = useRef<Partial<GoalInput>>({});
  const timerRef = useRef<number | null>(null);

  const flush = useCallback(
    async (id: string) => {
      const patch = pendingRef.current;
      pendingRef.current = {};
      if (Object.keys(patch).length === 0) return;

      setSaveState('saving');
      try {
        const updated = await goalsService.update(id, patch);
        setGoal(updated);
        upsertGoal(updated);
        setSaveState('saved');
      } catch {
        setSaveState('error');
      }
    },
    [upsertGoal],
  );

  const scheduleSave = useCallback(
    (patch: Partial<GoalInput>) => {
      if (!goalId) return;
      pendingRef.current = { ...pendingRef.current, ...patch };
      setSaveState('saving');

      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        void flush(goalId);
      }, 750);
    },
    [goalId, flush],
  );

  const loadGoal = useCallback(
    async (id: string) => {
      setLoading(true);
      setNotFound(false);
      setLoadError(null);
      setSaveState('idle');
      try {
        const data = await goalsService.get(id);
        setGoal(data);
        setTitle(data.title);
        setDescription(data.description ?? '');
        setStatus(data.status);
        setProgress(data.progress);
        setDueDate(toDateInputValue(data.dueDate));
        setPageId(data.pageId);
        upsertGoal(data);
      } catch (loadFailure) {
        if (axios.isAxiosError(loadFailure) && loadFailure.response?.status === 404) {
          setNotFound(true);
        } else {
          setLoadError(getErrorMessage(loadFailure, 'Could not load this goal.'));
        }
      } finally {
        setLoading(false);
      }
    },
    [upsertGoal],
  );

  useEffect(() => {
    void fetchPages();
  }, [fetchPages]);

  useEffect(() => {
    if (!goalId) {
      setLoading(false);
      setNotFound(true);
      return;
    }

    pendingRef.current = {};
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    void loadGoal(goalId);
  }, [goalId, loadGoal]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (goalId && Object.keys(pendingRef.current).length > 0) {
        const patch = pendingRef.current;
        pendingRef.current = {};
        void goalsService
          .update(goalId, patch)
          .then((updated) => upsertGoal(updated))
          .catch(() => undefined);
      }
    };
  }, [goalId, upsertGoal]);

  function handleTitleChange(value: string) {
    setTitle(value);
    if (value.trim()) scheduleSave({ title: value });
  }

  function handleTitleBlur() {
    const finalTitle = title.trim() || 'New goal';
    setTitle(finalTitle);
    scheduleSave({ title: finalTitle });
  }

  function handleDescriptionChange(value: string) {
    setDescription(value);
    scheduleSave({ description: value });
  }

  function handleStatusChange(next: GoalStatus) {
    setStatus(next);
    const nextProgress = next === 'DONE' ? 100 : progress;
    if (next === 'DONE') setProgress(100);
    scheduleSave({ status: next, ...(next === 'DONE' ? { progress: 100 } : {}) });
    if (next !== 'DONE' && nextProgress === 100) {
      // keep progress as-is unless done
    }
  }

  function handleProgressChange(value: number) {
    const next = Math.min(100, Math.max(0, value));
    setProgress(next);
    const nextStatus = next === 100 ? 'DONE' : status === 'DONE' ? 'IN_PROGRESS' : status;
    if (nextStatus !== status) setStatus(nextStatus);
    scheduleSave({ progress: next, ...(nextStatus !== status ? { status: nextStatus } : {}) });
  }

  function handleDueDateChange(value: string) {
    setDueDate(value);
    scheduleSave({ dueDate: value ? new Date(`${value}T12:00:00`).toISOString() : null });
  }

  function handlePageChange(value: string) {
    if (!value) return;
    setPageId(value);
    scheduleSave({ pageId: value });
  }

  function handleAutoFormat() {
    const formatted = formatGoalFields({ title, description });
    setTitle(formatted.title);
    setDescription(formatted.description);
    scheduleSave({ title: formatted.title, description: formatted.description });
  }

  function handleDelete() {
    if (!goalId || !goal) return;
    setConfirmState({ type: 'delete' });
  }

  function handleImportIntoCurrent(file: File) {
    if (!goalId) return;
    setConfirmState({ type: 'import', file });
  }

  async function executeImport(file: File) {
    if (!goalId) return;
    setActionError(null);
    try {
      const { kind, text } = await readImportFile(file);
      const imported = kind === 'pdf' ? parseSingleGoalFromText(text, file.name) : (parseGoalsCsv(text)[0] ?? null);
      if (!imported) {
        setActionError('t('goals.noResultsTitle')');
        return;
      }

      const nextTitle = imported.title || 'New goal';
      const nextDescription = imported.description ?? '';
      const nextStatus = imported.status ?? 'PENDING';
      const nextProgress = imported.progress ?? (nextStatus === 'DONE' ? 100 : 0);
      const nextDueDate = imported.dueDate ? imported.dueDate.slice(0, 10) : '';
      const byTitle = new Map(pages.map((p) => [p.title.toLowerCase(), p.id]));
      const nextPageId = imported.pageTitle ? byTitle.get(imported.pageTitle.toLowerCase()) ?? pageId : pageId;

      setTitle(nextTitle);
      setDescription(nextDescription);
      setStatus(nextStatus);
      setProgress(nextProgress);
      setDueDate(nextDueDate);
      setPageId(nextPageId);

      scheduleSave({
        title: nextTitle,
        description: nextDescription,
        status: nextStatus,
        progress: nextProgress,
        dueDate: nextDueDate ? new Date(`${nextDueDate}T12:00:00`).toISOString() : null,
        pageId: nextPageId,
      });
    } catch (e) {
      setActionError(getErrorMessage(e, 'Could not import the file.'));
    }
  }

  async function handleConfirmAction() {
    if (!confirmState) return;
    setConfirmLoading(true);
    try {
      if (confirmState.type === 'delete') {
        if (!goalId || !goal) return;
        setDeleting(true);
        pendingRef.current = {};
        if (timerRef.current) {
          window.clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        await goalsService.remove(goalId);
        removeGoal(goalId);
        navigate('/goals', { replace: true });
        return;
      }
      await executeImport(confirmState.file);
      setConfirmState(null);
    } catch (err) {
      if (confirmState.type === 'delete') {
        setActionError(getErrorMessage(err, 'Could not delete the goal.'));
        setDeleting(false);
      } else {
        setActionError(getErrorMessage(err, 'Could not import the file.'));
      }
    } finally {
      setConfirmLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl animate-fade-in px-5 py-8 sm:px-8 lg:py-12">
        <div className="h-3 w-32 animate-pulse rounded bg-line" />
        <div className="mt-8 h-10 w-72 animate-pulse rounded-lg bg-line" />
        <div className="mt-8 space-y-4">
          <div className="h-24 animate-pulse rounded-xl border border-line bg-surface" />
          <div className="h-40 animate-pulse rounded-xl border border-line bg-surface" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex min-h-[70dvh] flex-col items-center justify-center px-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10 text-red-500">
          <CircleAlert className="h-5 w-5" />
        </div>
        <h1 className="mt-5 text-xl font-semibold tracking-tight">{t('notFound.openError')} {t('goals.title').toLowerCase()}</h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{loadError}</p>
        <Button className="mt-6" onClick={() => goalId && void loadGoal(goalId)}>
          Try again
        </Button>
      </div>
    );
  }

  if (notFound || !goal) {
    return (
      <div className="flex min-h-[70dvh] flex-col items-center justify-center px-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface text-muted">
          <Cloud className="h-5 w-5" />
        </div>
        <h1 className="mt-5 text-xl font-semibold tracking-tight">{t('notFound.goalTitle')}</h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
          t('common.tryAgain')
        </p>
        <Link to="/goals" className="mt-6">
          <Button>Voltar para Goals</Button>
        </Link>
      </div>
    );
  }

  const linkedPage = pages.find((p) => p.id === pageId) ?? goal.page ?? null;

  return (
    <div className="mx-auto max-w-4xl animate-fade-in px-5 py-6 sm:px-8 lg:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex min-w-0 items-center gap-1.5 text-[11px] text-faint" aria-label="Breadcrumb">
          <Link to="/goals" className="transition-colors hover:text-ink">
            Goals
          </Link>
          <ChevronRight className="h-3 w-3 shrink-0" />
          <span className="max-w-[240px] truncate text-muted">{title || goal.title}</span>
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAutoFormat}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-elevated px-3 text-sm font-medium text-ink transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
            title={t("editor.autoFormat")}
          >
            <Wand2 className="h-4 w-4" />
            Formatar
          </button>
          <ExportImportMenu onImportFile={handleImportIntoCurrent} label="Importar CSV/PDF" />
          <SaveIndicator state={saveState} />
          <span className="h-3 w-px bg-line" />
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[11px] font-medium text-faint transition-colors hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"
          >
            {deleting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
            Excluir
          </button>
        </div>
      </div>

      {actionError ? (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-xs text-red-600 dark:text-red-400">
          <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p className="flex-1">{actionError}</p>
          <button type="button" onClick={() => setActionError(null)} className="text-[11px] font-medium underline">
            fechar
          </button>
        </div>
      ) : null}

      <div className="mt-7 flex items-start gap-3 sm:gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-accent sm:h-14 sm:w-14">
          <Target className="h-6 w-6 sm:h-7 sm:w-7" />
        </div>
        <div className="min-w-0 flex-1 pt-0.5">
          <input
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            onBlur={handleTitleBlur}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                (e.target as HTMLInputElement).blur();
              }
            }}
            placeholder="New goal"
            aria-label="{t('common.title')} da meta"
            maxLength={160}
            className="w-full bg-transparent text-[1.8rem] font-semibold leading-tight tracking-[-0.04em] text-ink placeholder:text-faint focus:outline-none sm:text-[2.3rem]"
          />
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-faint">
            <span>Criada em {formatDate(goal.createdAt)} · editada {timeAgo(goal.updatedAt)}</span>
            <StatusBadge status={status} />
            {linkedPage ? (
              <Link
                to={`/pages/${linkedPage.id}`}
                className="inline-flex max-w-[220px] items-center gap-1 rounded bg-black/5 px-1.5 py-0.5 text-[10px] font-medium text-muted transition-opacity hover:opacity-80 dark:bg-white/10"
              >
                <span>{linkedPage.icon}</span>
                <span className="truncate">{linkedPage.title}</span>
              </Link>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-3xl space-y-6">
        <section className="rounded-xl border border-line bg-surface p-5">
          <label htmlFor="goal-description" className="field-label">{t('common.description')}</label>
          <textarea
            id="goal-description"
            value={description}
            onChange={(e) => handleDescriptionChange(e.target.value)}
            className="field min-h-[120px] resize-y"
            placeholder="t('goalEditor.descriptionPlaceholder')"
            maxLength={2000}
          />
        </section>

        <section className="rounded-xl border border-line bg-surface p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="goal-page" className="field-label">{t('goalEditor.page')}</label>
              <select
                id="goal-page"
                value={pageId}
                onChange={(e) => handlePageChange(e.target.value)}
                className="field appearance-none"
              >
                {pages.map((p) => (
                  <option key={p.id} value={p.id}>{p.icon} {p.title}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="goal-due" className="field-label">
                <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />Data limite</span>
              </label>
              <input
                id="goal-due"
                type="date"
                value={dueDate}
                onChange={(e) => handleDueDateChange(e.target.value)}
                className="field"
              />
            </div>

            <div>
              <label htmlFor="goal-status" className="field-label">Status</label>
              <select
                id="goal-status"
                value={status}
                onChange={(e) => handleStatusChange(e.target.value as GoalStatus)}
                className="field appearance-none"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="goal-progress" className="text-xs font-medium text-muted">Progresso</label>
                <span className="text-xs font-semibold tabular-nums text-ink">{progress}%</span>
              </div>
              <div className="flex h-10 items-center gap-3 rounded-lg border border-line bg-canvas px-3">
                <input
                  id="goal-progress"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={progress}
                  onChange={(e) => handleProgressChange(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-faint">
              <span>Progresso</span>
              <span className="font-medium tabular-nums text-muted">{progress}%</span>
            </div>
            <ProgressBar value={progress} status={status} />
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={!!confirmState}
        title={confirmState?.type === 'delete' ? 'Delete goal' : 'Importar arquivo'}
        description={
          confirmState?.type === 'delete'
            ? `Excluir “${goal.title}”?`
            : 'Importar este arquivo vai substituir os dados desta meta. Continuar?'
        }
        confirmLabel={confirmState?.type === 'delete' ? 'Delete goal' : 'Importar e substituir'}
        danger={confirmState?.type !== 'import'}
        loading={confirmLoading}
        onConfirm={handleConfirmAction}
        onClose={() => {
          if (!confirmLoading) setConfirmState(null);
        }}
      />
    </div>
  );
}
