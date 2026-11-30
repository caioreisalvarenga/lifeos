import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CircleAlert, Plus, Search, SearchX, Target } from 'lucide-react';
import { GoalCard } from '../components/GoalCard';
import { EmptyState } from '../components/EmptyState';
import { Button } from '../components/Button';
import { ExportImportMenu } from '../components/ExportImportMenu';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { goalsService } from '../services/goals';
import { pagesService } from '../services/pages';
import { useGoalsStore } from '../store/goals';
import { usePagesStore } from '../store/pages';
import type { Goal, PageSummary } from '../types';
import { getErrorMessage } from '../lib/utils';
import { toast } from '../store/toast';
import {
  exportGoalsCsv,
  exportGoalsPdf,
  parseGoalsCsv,
  parseSingleGoalFromText,
  readImportFile,
} from '../lib/exportImport';

export function GoalsPage() {
  const navigate = useNavigate();
  const pages = usePagesStore((state) => state.pages);
  const fetchPages = usePagesStore((state) => state.fetchPages);

  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Goal | null>(null);
  const [deleting, setDeleting] = useState(false);

  const syncGoalsStore = useGoalsStore((state) => state.fetchGoals);

  const loadGoals = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await goalsService.list();
      setGoals(data);
      void syncGoalsStore({ force: true });
    } catch (loadError) {
      setError(getErrorMessage(loadError, 'Não foi possível carregar as metas.'));
    } finally {
      setLoading(false);
    }
  }, [syncGoalsStore]);

  useEffect(() => {
    void loadGoals();
    void fetchPages();
  }, [loadGoals, fetchPages]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return goals;
    return goals.filter((goal) =>
      `${goal.title} ${goal.description} ${goal.page?.title ?? ''}`.toLowerCase().includes(term),
    );
  }, [goals, search]);

  async function handleCreate() {
    let availablePages: PageSummary[] = pages;
    if (availablePages.length === 0) {
      try {
        availablePages = await pagesService.list();
      } catch {
        // ignore, handled below
      }
    }
    if (availablePages.length === 0) {
      setActionError('Crie uma página antes de adicionar metas.');
      return;
    }

    setCreating(true);
    setActionError(null);
    try {
      const created = await goalsService.create({ title: 'Nova meta', pageId: availablePages[0].id });
      useGoalsStore.getState().upsertGoal(created);
      toast.success('Meta criada.');
      navigate(`/goals/${created.id}`);
    } catch (createError) {
      const msg = getErrorMessage(createError, 'Não foi possível criar a meta.');
      setActionError(msg);
      toast.error(msg);
    } finally {
      setCreating(false);
    }
  }

  function handleDelete(goal: Goal) {
    setPendingDelete(goal);
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    setActionError(null);
    try {
      await goalsService.remove(pendingDelete.id);
      useGoalsStore.getState().removeGoal(pendingDelete.id);
      setPendingDelete(null);
      await loadGoals();
      toast.success('Meta excluída.');
    } catch (deleteError) {
      const msg = getErrorMessage(deleteError, 'Não foi possível excluir a meta.');
      setActionError(msg);
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  }

  async function handleComplete(goal: Goal) {
    setActionError(null);
    try {
      const updated = await goalsService.update(goal.id, { status: 'DONE', progress: 100 });
      useGoalsStore.getState().upsertGoal(updated);
      await loadGoals();
      toast.success('Meta concluída.');
    } catch (completeError) {
      const msg = getErrorMessage(completeError, 'Não foi possível concluir a meta.');
      setActionError(msg);
      toast.error(msg);
    }
  }

  async function handleImport(file: File) {
    setActionError(null);
    setActionSuccess(null);
    try {
      const { kind, text } = await readImportFile(file);
      const imported = kind === 'pdf' ? [parseSingleGoalFromText(text, file.name)] : parseGoalsCsv(text);

      if (imported.length === 0) {
        setActionError('Nenhuma meta válida encontrada no arquivo. Verifique se o CSV tem a coluna "Titulo" (ou "Título").');
        return;
      }

      let availablePages: PageSummary[] = pages;
      if (availablePages.length === 0) {
        availablePages = await pagesService.list();
      }
      if (availablePages.length === 0) {
        setActionError('Crie pelo menos uma página antes de importar metas.');
        return;
      }

      const byTitle = new Map(availablePages.map((p) => [p.title.toLowerCase(), p.id]));
      const fallbackPageId = availablePages[0].id;

      let importedCount = 0;
      let failedCount = 0;
      for (const item of imported) {
        try {
          const pageId = (item.pageTitle && byTitle.get(item.pageTitle.toLowerCase())) || fallbackPageId;
          await goalsService.create({
            title: item.title,
            description: item.description,
            status: item.status,
            progress: item.progress,
            dueDate: item.dueDate,
            pageId,
          });
          importedCount++;
        } catch {
          failedCount++;
        }
      }

      await loadGoals();
      if (importedCount > 0) {
        const msg = `${importedCount} ${importedCount === 1 ? 'meta importada' : 'metas importadas'} com sucesso${failedCount ? ` (${failedCount} falha${failedCount === 1 ? '' : 's'})` : ''}.`;
        setActionSuccess(msg);
        toast.success(msg);
      }
      if (failedCount > 0 && importedCount === 0) {
        const msg = 'Não foi possível importar as metas do arquivo.';
        setActionError(msg);
        toast.error(msg);
      } else if (failedCount > 0) {
        const msg = `${failedCount} ${failedCount === 1 ? 'meta não pôde ser importada' : 'metas não puderam ser importadas'}.`;
        setActionError(msg);
        toast.error(msg);
      }
    } catch (importError) {
      const msg = getErrorMessage(importError, 'Não foi possível importar o arquivo.');
      setActionError(msg);
      toast.error(msg);
    }
  }

  return (
    <div className="mx-auto max-w-6xl animate-fade-in px-5 py-8 sm:px-8 lg:py-12">
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-faint">
            <Target className="h-3.5 w-3.5" />
            Objetivos em movimento
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em]">Metas</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Acompanhe todas as suas metas em um só lugar. Crie, edite, conclua e organize seu progresso.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <ExportImportMenu
            onExportCsv={() => exportGoalsCsv(goals)}
            onExportPdf={() => exportGoalsPdf(goals)}
            onImportFile={handleImport}
          />
          <Button onClick={handleCreate} loading={creating}>
            {!creating ? <Plus className="h-4 w-4" /> : null}
            Nova meta
          </Button>
        </div>
      </header>

      {actionError ? (
        <div className="mt-5 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-xs text-red-600 dark:text-red-400">
          <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p className="flex-1">{actionError}</p>
          <button type="button" onClick={() => setActionError(null)} className="text-[11px] font-medium underline">fechar</button>
        </div>
      ) : null}
      {actionSuccess ? (
        <div className="mt-5 flex items-start gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-700 dark:text-emerald-400">
          <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p className="flex-1">{actionSuccess}</p>
          <button type="button" onClick={() => setActionSuccess(null)} className="text-[11px] font-medium underline">fechar</button>
        </div>
      ) : null}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar metas…"
            className="field h-9 py-0 pl-9 text-xs"
            aria-label="Buscar metas"
          />
        </div>
        <p className="text-[11px] text-faint">
          {filtered.length} {filtered.length === 1 ? 'meta' : 'metas'}
          {search ? ' encontradas' : ' no total'}
        </p>
      </div>

      {error ? (
        <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
          {error}
          <button type="button" onClick={() => void loadGoals()} className="ml-2 font-medium underline">
            Tentar novamente
          </button>
        </div>
      ) : null}

      <section className="mt-6">
        {loading && goals.length === 0 ? (
          <div className="space-y-3">
            {[0, 1, 2, 3, 4].map((item) => (
              <div key={item} className="h-[118px] animate-pulse rounded-xl border border-line bg-surface" />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="space-y-3">
            {filtered.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                showPage
                onDelete={handleDelete}
                onComplete={handleComplete}
              />
            ))}
          </div>
        ) : goals.length === 0 ? (
          <EmptyState
            icon={Target}
            title="Nenhuma meta ainda"
            description="Crie sua primeira meta e acompanhe seu progresso. Metas ficam vinculadas a uma página."
            action={
              <Button size="sm" onClick={handleCreate} loading={creating}>
                {!creating ? <Plus className="h-3.5 w-3.5" /> : null}
                Criar primeira meta
              </Button>
            }
            className="py-16"
          />
        ) : (
          <EmptyState
            icon={SearchX}
            title="Nenhuma meta encontrada"
            description={`Não encontramos nada com “${search}”.`}
            action={
              <Button size="sm" variant="secondary" onClick={() => setSearch('')}>
                Limpar busca
              </Button>
            }
            className="py-16"
          />
        )}
      </section>

      <ConfirmDialog
        open={!!pendingDelete}
        title="Excluir meta"
        description={pendingDelete ? `Excluir “${pendingDelete.title}”?` : 'Excluir esta meta?'}
        confirmLabel="Excluir meta"
        danger
        loading={deleting}
        onConfirm={confirmDelete}
        onClose={() => {
          if (!deleting) setPendingDelete(null);
        }}
      />
    </div>
  );
}
