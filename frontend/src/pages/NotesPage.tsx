import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CircleAlert, Plus, Search, SearchX, StickyNote } from 'lucide-react';
import { NoteCard } from '../components/NoteCard';
import { EmptyState } from '../components/EmptyState';
import { Button } from '../components/Button';
import { ExportImportMenu } from '../components/ExportImportMenu';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useNotesStore } from '../store/notes';
import { usePagesStore } from '../store/pages';
import type { Note } from '../types';
import { getErrorMessage } from '../lib/utils';
import { toast } from '../store/toast';
import {
  exportNotesCsv,
  exportNotesPdf,
  parseNotesCsv,
  parseSingleNoteFromText,
  readImportFile,
} from '../lib/exportImport';

export function NotesPage() {
  const navigate = useNavigate();
  const notes = useNotesStore((state) => state.notes);
  const loading = useNotesStore((state) => state.loading);
  const error = useNotesStore((state) => state.error);
  const fetchNotes = useNotesStore((state) => state.fetchNotes);
  const createNote = useNotesStore((state) => state.createNote);
  const deleteNote = useNotesStore((state) => state.deleteNote);

  const pages = usePagesStore((state) => state.pages);
  const fetchPages = usePagesStore((state) => state.fetchPages);

  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Note | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    void fetchNotes({ force: true });
    void fetchPages();
  }, [fetchNotes, fetchPages]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return notes;
    return notes.filter((note) =>
      `${note.title} ${note.content} ${note.page?.title ?? ''}`.toLowerCase().includes(term),
    );
  }, [notes, search]);

  async function handleCreate() {
    setCreating(true);
    setActionError(null);
    try {
      const note = await createNote();
      toast.success('Anotação criada.');
      navigate(`/notes/${note.id}`);
    } catch (createError) {
      const msg = getErrorMessage(createError, 'Não foi possível criar a anotação.');
      setActionError(msg);
      toast.error(msg);
    } finally {
      setCreating(false);
    }
  }

  function handleDelete(note: Note) {
    setPendingDelete(note);
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    setActionError(null);
    try {
      await deleteNote(pendingDelete.id);
      setPendingDelete(null);
      toast.success('Anotação excluída.');
    } catch (deleteError) {
      const msg = getErrorMessage(deleteError, 'Não foi possível excluir a anotação.');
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
        kind === 'pdf' ? [parseSingleNoteFromText(text, file.name)] : parseNotesCsv(text);

      if (imported.length === 0) {
        setActionError('Nenhuma anotação válida encontrada no arquivo. Verifique se o CSV tem a coluna "Titulo" ou "Conteudo".');
        return;
      }

      const byTitle = new Map(pages.map((p) => [p.title.toLowerCase(), p.id]));
      let importedCount = 0;
      let failedCount = 0;
      for (const item of imported) {
        try {
          const pageId = item.pageTitle ? byTitle.get(item.pageTitle.toLowerCase()) ?? null : null;
          await createNote({
            title: item.title,
            content: item.content,
            color: item.color,
            pinned: item.pinned,
            pageId,
          });
          importedCount++;
        } catch {
          failedCount++;
        }
      }

      await fetchNotes({ force: true });
      if (importedCount > 0) {
        const msg = `${importedCount} ${importedCount === 1 ? 'anotação importada' : 'anotações importadas'} com sucesso${failedCount ? ` (${failedCount} falha${failedCount === 1 ? '' : 's'})` : ''}.`;
        setActionSuccess(msg);
        toast.success(msg);
      }
      if (failedCount > 0 && importedCount === 0) {
        const msg = 'Não foi possível importar as anotações do arquivo.';
        setActionError(msg);
        toast.error(msg);
      } else if (failedCount > 0) {
        const msg = `${failedCount} ${failedCount === 1 ? 'anotação não pôde ser importada' : 'anotações não puderam ser importadas'}.`;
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
            <StickyNote className="h-3.5 w-3.5" />
            Seu caderno digital
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em]">Anotações</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Anotações livres para capturar ideias, contexto e detalhes. Organize por cor, fixe as
            mais importantes e vincule a uma página quando fizer sentido.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <ExportImportMenu
            onExportCsv={() => exportNotesCsv(notes)}
            onExportPdf={() => exportNotesPdf(notes)}
            onImportFile={handleImport}
          />
          <Button onClick={handleCreate} loading={creating}>
            {!creating ? <Plus className="h-4 w-4" /> : null}
            Nova anotação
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
            placeholder="Buscar anotações…"
            className="field h-9 py-0 pl-9 text-xs"
            aria-label="Buscar anotações"
          />
        </div>
        <p className="text-[11px] text-faint">
          {filtered.length} {filtered.length === 1 ? 'anotação' : 'anotações'}
          {search ? ' encontradas' : ' no total'}
        </p>
      </div>

      {error ? (
        <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
          {error}
          <button
            type="button"
            onClick={() => void fetchNotes({ force: true })}
            className="ml-2 font-medium underline"
          >
            Tentar novamente
          </button>
        </div>
      ) : null}

      <section className="mt-6">
        {loading && notes.length === 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="h-[220px] animate-pulse rounded-xl border border-line bg-surface" />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((note) => (
              <NoteCard key={note.id} note={note} onDelete={handleDelete} />
            ))}
          </div>
        ) : notes.length === 0 ? (
          <EmptyState
            icon={StickyNote}
            title="Seu caderno está em branco"
            description="Crie a primeira anotação para registrar uma ideia solta ou manter contexto junto de uma página. Você define a cor e o vínculo."
            action={
              <Button size="sm" onClick={handleCreate} loading={creating}>
                <Plus className="h-3.5 w-3.5" />
                Criar primeira anotação
              </Button>
            }
            className="py-16"
          />
        ) : (
          <EmptyState
            icon={SearchX}
            title="Nenhuma anotação encontrada"
            description={`Não encontramos nada com “${search}”. Tente outro termo ou crie uma nova anotação.`}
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
        title="Excluir anotação"
        description={pendingDelete ? `Excluir “${pendingDelete.title}”?` : 'Excluir esta anotação?'}
        confirmLabel="Excluir anotação"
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
