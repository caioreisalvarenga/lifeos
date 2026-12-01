import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { goalsService } from '../services/goals';
import { pagesService } from '../services/pages';
import { useGoalsStore } from '../store/goals';
import { usePagesStore } from '../store/pages';
import type { Goal, PageSummary } from '../types';
import { getErrorMessage } from '../lib/utils';
import { toast } from '../store/toast';
import { exportGoalsCsv, exportGoalsPdf, parseGoalsCsv, parseSingleGoalFromText, readImportFile } from '../lib/exportImport';

export function useGoalsController() {
  const navigate = useNavigate();
  const pages = usePagesStore((s) => s.pages);
  const fetchPages = usePagesStore((s) => s.fetchPages);
  const syncGoalsStore = useGoalsStore((s) => s.fetchGoals);

  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Goal | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadGoals = useCallback(async () => {
    setLoading(true); setError(null);
    try { const data = await goalsService.list(); setGoals(data); void syncGoalsStore({ force: true }); }
    catch (e) { setError(getErrorMessage(e, 'Não foi possível carregar as metas.')); }
    finally { setLoading(false); }
  }, [syncGoalsStore]);

  useEffect(() => { void loadGoals(); void fetchPages(); }, [loadGoals, fetchPages]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return goals;
    return goals.filter((g) => `${g.title} ${g.description} ${g.page?.title ?? ''}`.toLowerCase().includes(term));
  }, [goals, search]);

  const handleCreate = useCallback(async () => {
    let availablePages: PageSummary[] = pages;
    if (availablePages.length === 0) { try { availablePages = await pagesService.list(); } catch { /* ignore */ } }
    if (availablePages.length === 0) { setActionError('Crie uma página antes de adicionar metas.'); return; }
    setCreating(true); setActionError(null);
    try { const created = await goalsService.create({ title: 'Nova meta', pageId: availablePages[0].id }); useGoalsStore.getState().upsertGoal(created); toast.success('Meta criada.'); navigate(`/goals/${created.id}`); }
    catch (e) { const msg = getErrorMessage(e, 'Não foi possível criar a meta.'); setActionError(msg); toast.error(msg); }
    finally { setCreating(false); }
  }, [navigate, pages]);

  const requestDelete = useCallback((goal: Goal) => setPendingDelete(goal), []);
  const closeDelete = useCallback(() => { if (!deleting) setPendingDelete(null); }, [deleting]);

  const confirmDelete = useCallback(async () => {
    if (!pendingDelete) return;
    setDeleting(true); setActionError(null);
    try { await goalsService.remove(pendingDelete.id); useGoalsStore.getState().removeGoal(pendingDelete.id); setPendingDelete(null); await loadGoals(); toast.success('Meta excluída.'); }
    catch (e) { const msg = getErrorMessage(e, 'Não foi possível excluir a meta.'); setActionError(msg); toast.error(msg); }
    finally { setDeleting(false); }
  }, [deleting, loadGoals, pendingDelete]);

  const handleComplete = useCallback(async (goal: Goal) => {
    setActionError(null);
    try { const updated = await goalsService.update(goal.id, { status: 'DONE', progress: 100 }); useGoalsStore.getState().upsertGoal(updated); await loadGoals(); toast.success('Meta concluída.'); }
    catch (e) { const msg = getErrorMessage(e, 'Não foi possível concluir a meta.'); setActionError(msg); toast.error(msg); }
  }, [loadGoals]);

  const handleImport = useCallback(async (file: File) => {
    setActionError(null); setActionSuccess(null);
    try {
      const { kind, text } = await readImportFile(file);
      const imported = kind === 'pdf' ? [parseSingleGoalFromText(text, file.name)] : parseGoalsCsv(text);
      if (imported.length === 0) { setActionError('Nenhuma meta válida encontrada no arquivo. Verifique se o CSV tem a coluna "Titulo" (ou "Título").'); return; }
      let availablePages: PageSummary[] = pages;
      if (availablePages.length === 0) availablePages = await pagesService.list();
      if (availablePages.length === 0) { setActionError('Crie pelo menos uma página antes de importar metas.'); return; }
      const byTitle = new Map(availablePages.map((p) => [p.title.toLowerCase(), p.id]));
      const fallbackPageId = availablePages[0].id;
      let importedCount = 0; let failedCount = 0;
      for (const item of imported) {
        try { const pageId = (item.pageTitle && byTitle.get(item.pageTitle.toLowerCase())) || fallbackPageId; await goalsService.create({ title: item.title, description: item.description, status: item.status, progress: item.progress, dueDate: item.dueDate, pageId }); importedCount++; }
        catch { failedCount++; }
      }
      await loadGoals();
      if (importedCount > 0) { const msg = `${importedCount} ${importedCount === 1 ? 'meta importada' : 'metas importadas'} com sucesso${failedCount ? ` (${failedCount} falha${failedCount === 1 ? '' : 's'})` : ''}.`; setActionSuccess(msg); toast.success(msg); }
      if (failedCount > 0 && importedCount === 0) { const msg = 'Não foi possível importar as metas do arquivo.'; setActionError(msg); toast.error(msg); }
      else if (failedCount > 0) { const msg = `${failedCount} ${failedCount === 1 ? 'meta não pôde ser importada' : 'metas não puderam ser importadas'}.`; setActionError(msg); toast.error(msg); }
    } catch (e) { const msg = getErrorMessage(e, 'Não foi possível importar o arquivo.'); setActionError(msg); toast.error(msg); }
  }, [loadGoals, pages]);

  return { goals, loading, error, filtered, search, setSearch, creating, actionError, actionSuccess, pendingDelete, deleting, setActionError, setActionSuccess, loadGoals, handleCreate, requestDelete, confirmDelete, closeDelete, handleComplete, handleImport, exportCsv: () => exportGoalsCsv(goals), exportPdf: () => exportGoalsPdf(goals) };
}
