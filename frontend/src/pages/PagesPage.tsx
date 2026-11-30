import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CircleAlert, Files, Plus, Search, SearchX } from 'lucide-react';
import { PageCard } from '../components/PageCard';
import { EmptyState } from '../components/EmptyState';
import { Button } from '../components/Button';
import { ExportImportMenu } from '../components/ExportImportMenu';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { pagesService } from '../services/pages';
import { usePagesStore } from '../store/pages';
import type { PageSummary } from '../types';
import { getErrorMessage } from '../lib/utils';
import { toast } from '../store/toast';
import {
  exportPagesCsv,
  exportPagesPdf,
  parsePagesCsv,
  parseSinglePageFromText,
  readImportFile,
  textToTipTap,
} from '../lib/exportImport';

export function PagesPage() {
  const navigate = useNavigate();
  const pages = usePagesStore((state) => state.pages);
  const loading = usePagesStore((state) => state.loading);
  const error = usePagesStore((state) => state.error);
  const fetchPages = usePagesStore((state) => state.fetchPages);
  const createPage = usePagesStore((state) => state.createPage);
  const deletePage = usePagesStore((state) => state.deletePage);

  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PageSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    void fetchPages({ force: true });
  }, [fetchPages]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return pages;
    return pages.filter((page) => page.title.toLowerCase().includes(term));
  }, [pages, search]);

  async function handleCreate() {
    setCreating(true);
    setActionError(null);
    try {
      const page = await createPage();
      toast.success('Página criada.');
      navigate(`/pages/${page.id}`);
    } catch (createError) {
      const msg = getErrorMessage(createError, 'Não foi possível criar a página.');
      setActionError(msg);
      toast.error(msg);
    } finally {
      setCreating(false);
    }
  }

  function handleDelete(page: PageSummary) {
    setPendingDelete(page);
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    setActionError(null);
    try {
      await deletePage(pendingDelete.id);
      setPendingDelete(null);
      toast.success('Página excluída.');
    } catch (deleteError) {
      const msg = getErrorMessage(deleteError, 'Não foi possível excluir a página.');
      setActionError(msg);
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  }

  async function handleImport(file: File) {
    setActionError(null);
    setActionSuccess(null);
    try {
      const { kind, text } = await readImportFile(file);
      const imported =
        kind === 'pdf' ? [parseSinglePageFromText(text, file.name)] : parsePagesCsv(text);

      if (imported.length === 0) {
        setActionError('Nenhuma página válida encontrada no arquivo. Verifique se o CSV tem a coluna "Titulo" (ou "Título").');
        return;
      }

      let importedCount = 0;
      let failedCount = 0;
      for (const item of imported) {
        try {
          const created = await pagesService.create({ title: item.title, icon: item.icon || '📄' });
          if (item.content) {
            await pagesService.update(created.id, { content: textToTipTap(item.content) });
          }
          importedCount++;
        } catch {
          failedCount++;
        }
      }

      await fetchPages({ force: true });
      if (importedCount > 0) {
        const msg = `${importedCount} ${importedCount === 1 ? 'página importada' : 'páginas importadas'} com sucesso${failedCount ? ` (${failedCount} falha${failedCount === 1 ? '' : 's'})` : ''}.`;
        setActionSuccess(msg);
        toast.success(msg);
      }
      if (failedCount > 0 && importedCount === 0) {
        const msg = 'Não foi possível importar as páginas do arquivo.';
        setActionError(msg);
        toast.error(msg);
      } else if (failedCount > 0) {
        const msg = `${failedCount} ${failedCount === 1 ? 'página não pôde ser importada' : 'páginas não puderam ser importadas'}.`;
        setActionError(msg);
        toast.error(msg);
      }
    } catch (e) {
      const msg = getErrorMessage(e, 'Não foi possível importar o arquivo.');
      setActionError(msg);
      toast.error(msg);
    }
  }

  return (
    <div className="mx-auto max-w-6xl animate-fade-in px-5 py-8 sm:px-8 lg:py-12">
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-faint">
            <Files className="h-3.5 w-3.5" />
            Seu cérebro digital
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em]">Páginas</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Páginas livres para pensar, planejar e conectar metas. Organize do seu jeito, sem
            estruturas rígidas.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <ExportImportMenu
            onExportCsv={() => exportPagesCsv(pages)}
            onExportPdf={() => exportPagesPdf(pages)}
            onImportFile={handleImport}
          />
          <Button onClick={handleCreate} loading={creating}>
            {!creating ? <Plus className="h-4 w-4" /> : null}
            Nova página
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
            placeholder="Buscar páginas…"
            className="field h-9 py-0 pl-9 text-xs"
            aria-label="Buscar páginas"
          />
        </div>
        <p className="text-[11px] text-faint">
          {filtered.length} {filtered.length === 1 ? 'página' : 'páginas'}
          {search ? ` encontradas` : ' no total'}
        </p>
      </div>

      {error ? (
        <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
          {error}
          <button
            type="button"
            onClick={() => void fetchPages({ force: true })}
            className="ml-2 font-medium underline"
          >
            Tentar novamente
          </button>
        </div>
      ) : null}

      <section className="mt-6">
        {loading && pages.length === 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="h-[200px] animate-pulse rounded-xl border border-line bg-surface" />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((page) => (
              <PageCard key={page.id} page={page} onDelete={handleDelete} />
            ))}
          </div>
        ) : pages.length === 0 ? (
          <EmptyState
            icon={Files}
            title="Seu espaço está em branco"
            description="Crie a primeira página para registrar ideias, planos e metas. Você pode começar com um plano anual, diário ou projeto."
            action={
              <Button size="sm" onClick={handleCreate} loading={creating}>
                <Plus className="h-3.5 w-3.5" />
                Criar primeira página
              </Button>
            }
            className="py-16"
          />
        ) : (
          <EmptyState
            icon={SearchX}
            title="Nenhuma página encontrada"
            description={`Não encontramos nada com “${search}”. Tente outro termo ou crie uma nova página.`}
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
        title="Excluir página"
        description={
          pendingDelete
            ? `Excluir “${pendingDelete.title}” e todas as metas dentro dela?`
            : 'Excluir esta página?'
        }
        confirmLabel="Excluir página"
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
