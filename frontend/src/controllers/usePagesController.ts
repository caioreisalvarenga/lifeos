import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { pagesService } from '../services/pages';
import { usePagesStore } from '../store/pages';
import type { PageSummary } from '../types';
import { getErrorMessage } from '../lib/utils';
import { toast } from '../store/toast';
import { exportPagesCsv, exportPagesPdf, parsePagesCsv, parseSinglePageFromText, readImportFile, textToTipTap } from '../lib/exportImport';

export function usePagesController() {
  const navigate = useNavigate();
  const pages = usePagesStore((s) => s.pages);
  const loading = usePagesStore((s) => s.loading);
  const error = usePagesStore((s) => s.error);
  const fetchPages = usePagesStore((s) => s.fetchPages);
  const createPage = usePagesStore((s) => s.createPage);
  const deletePage = usePagesStore((s) => s.deletePage);

  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PageSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => { void fetchPages({ force: true }); }, [fetchPages]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return pages;
    return pages.filter((p) => p.title.toLowerCase().includes(term));
  }, [pages, search]);

  const handleCreate = useCallback(async () => {
    setCreating(true); setActionError(null);
    try {
      const page = await createPage();
      toast.success('Página criada.');
      navigate(`/pages/${page.id}`);
    } catch (e) {
      const msg = getErrorMessage(e, 'Não foi possível criar a página.');
      setActionError(msg); toast.error(msg);
    } finally { setCreating(false); }
  }, [createPage, navigate]);

  const requestDelete = useCallback((page: PageSummary) => setPendingDelete(page), []);

  const confirmDelete = useCallback(async () => {
    if (!pendingDelete) return;
    setDeleting(true); setActionError(null);
    try {
      await deletePage(pendingDelete.id);
      setPendingDelete(null);
      toast.success('Página excluída.');
    } catch (e) {
      const msg = getErrorMessage(e, 'Não foi possível excluir a página.');
      setActionError(msg); toast.error(msg);
    } finally { setDeleting(false); }
  }, [deletePage, pendingDelete]);

  const closeDelete = useCallback(() => { if (!deleting) setPendingDelete(null); }, [deleting]);

  const handleImport = useCallback(async (file: File) => {
    setActionError(null); setActionSuccess(null);
    try {
      const { kind, text } = await readImportFile(file);
      const imported = kind === 'pdf' ? [parseSinglePageFromText(text, file.name)] : parsePagesCsv(text);
      if (imported.length === 0) { setActionError('Nenhuma página válida encontrada no arquivo. Verifique se o CSV tem a coluna "Titulo" (ou "Título").'); return; }
      let importedCount = 0; let failedCount = 0;
      for (const item of imported) {
        try {
          const created = await pagesService.create({ title: item.title, icon: item.icon || '📄' });
          if (item.content) await pagesService.update(created.id, { content: textToTipTap(item.content) });
          importedCount++;
        } catch { failedCount++; }
      }
      await fetchPages({ force: true });
      if (importedCount > 0) { const msg = `${importedCount} ${importedCount === 1 ? 'página importada' : 'páginas importadas'} com sucesso${failedCount ? ` (${failedCount} falha${failedCount === 1 ? '' : 's'})` : ''}.`; setActionSuccess(msg); toast.success(msg); }
      if (failedCount > 0 && importedCount === 0) { const msg = 'Não foi possível importar as páginas do arquivo.'; setActionError(msg); toast.error(msg); }
      else if (failedCount > 0) { const msg = `${failedCount} ${failedCount === 1 ? 'página não pôde ser importada' : 'páginas não puderam ser importadas'}.`; setActionError(msg); toast.error(msg); }
    } catch (e) { const msg = getErrorMessage(e, 'Não foi possível importar o arquivo.'); setActionError(msg); toast.error(msg); }
  }, [fetchPages]);

  return {
    pages, loading, error, filtered, search, setSearch,
    creating, actionError, actionSuccess, pendingDelete, deleting,
    setActionError, setActionSuccess,
    fetchPages, handleCreate, requestDelete, confirmDelete, closeDelete, handleImport,
    exportCsv: () => exportPagesCsv(pages), exportPdf: () => exportPagesPdf(pages),
  };
}
