import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { ChevronRight, CircleAlert, Cloud, Link2, Loader2, Palette, Pin, StickyNote, Trash2, Wand2 } from 'lucide-react';
import { notesService } from '../services/notes';
import { useNotesStore } from '../store/notes';
import { usePagesStore } from '../store/pages';
import type { Note, NoteColor, NoteInput } from '../types';
import {
  NOTE_COLORS,
  NOTE_COLOR_META,
  cn,
  formatDate,
  getErrorMessage,
  timeAgo,
} from '../lib/utils';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { ExportImportMenu } from '../components/ExportImportMenu';
import { SaveIndicator, type SaveState } from '../components/SaveIndicator';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  parseNotesCsv,
  parseSingleNoteFromText,
  readImportFile,
} from '../lib/exportImport';
import { formatNoteFields } from '../lib/format';

export function NoteEditorPage() {
  const { noteId } = useParams<{ noteId: string }>();
  const navigate = useNavigate();

  const upsertNote = useNotesStore((state) => state.upsertNote);
  const removeNote = useNotesStore((state) => state.removeNote);
  const pages = usePagesStore((state) => state.pages);
  const fetchPages = usePagesStore((state) => state.fetchPages);

  const [note, setNote] = useState<Note | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [color, setColor] = useState<NoteColor>('yellow');
  const [pinned, setPinned] = useState(false);
  const [pageId, setPageId] = useState('');
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [deleting, setDeleting] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [pagePickerOpen, setPagePickerOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<{ type: 'delete' } | { type: 'import'; file: File } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const pendingRef = useRef<NoteInput>({});
  const timerRef = useRef<number | null>(null);

  const flush = useCallback(
    async (id: string) => {
      const patch = pendingRef.current;
      pendingRef.current = {};

      if (Object.keys(patch).length === 0) return;

      setSaveState('saving');
      try {
        const updated = await notesService.update(id, patch);
        setNote(updated);
        upsertNote(updated);
        setSaveState('saved');
      } catch {
        setSaveState('error');
      }
    },
    [upsertNote],
  );

  const scheduleSave = useCallback(
    (patch: NoteInput) => {
      if (!noteId) return;

      pendingRef.current = { ...pendingRef.current, ...patch };
      setSaveState('saving');

      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }

      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        void flush(noteId);
      }, 750);
    },
    [noteId, flush],
  );

  const loadNote = useCallback(
    async (id: string) => {
      setLoading(true);
      setNotFound(false);
      setLoadError(null);
      setSaveState('idle');

      try {
        const data = await notesService.get(id);
        setNote(data);
        setTitle(data.title);
        setContent(data.content);
        setColor(data.color);
        setPinned(data.pinned);
        setPageId(data.pageId ?? '');
        upsertNote(data);
      } catch (loadFailure) {
        if (axios.isAxiosError(loadFailure) && loadFailure.response?.status === 404) {
          setNotFound(true);
        } else {
          setLoadError(getErrorMessage(loadFailure, 'Não foi possível carregar esta anotação.'));
        }
      } finally {
        setLoading(false);
      }
    },
    [upsertNote],
  );

  useEffect(() => {
    void fetchPages();
  }, [fetchPages]);

  useEffect(() => {
    if (!noteId) {
      setLoading(false);
      setNotFound(true);
      return;
    }

    pendingRef.current = {};
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    void loadNote(noteId);
  }, [noteId, loadNote]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }

      if (noteId && Object.keys(pendingRef.current).length > 0) {
        const patch = pendingRef.current;
        pendingRef.current = {};
        void notesService
          .update(noteId, patch)
          .then((updated) => upsertNote(updated))
          .catch(() => undefined);
      }
    };
  }, [noteId, upsertNote]);

  function handleTitleChange(value: string) {
    setTitle(value);
    if (value.trim()) {
      scheduleSave({ title: value });
    }
  }

  function handleTitleBlur() {
    const finalTitle = title.trim() || 'Nova anotação';
    setTitle(finalTitle);
    scheduleSave({ title: finalTitle });
  }

  function handleContentChange(value: string) {
    setContent(value);
    scheduleSave({ content: value });
  }

  function handleColor(next: NoteColor) {
    setColor(next);
    scheduleSave({ color: next });
  }

  function handlePinned() {
    const next = !pinned;
    setPinned(next);
    scheduleSave({ pinned: next });
  }

  function handlePageChange(value: string) {
    setPageId(value);
    scheduleSave({ pageId: value || null });
  }

  function handleAutoFormat() {
    const formatted = formatNoteFields({ title, content });
    setTitle(formatted.title);
    setContent(formatted.content);
    scheduleSave({ title: formatted.title, content: formatted.content });
  }

  function handleDelete() {
    if (!noteId || !note) return;
    setConfirmState({ type: 'delete' });
  }

  function handleImportIntoCurrent(file: File) {
    if (!noteId) return;
    setConfirmState({ type: 'import', file });
  }

  async function executeImport(file: File) {
    if (!noteId) return;
    setActionError(null);
    try {
      const { kind, text } = await readImportFile(file);
      const imported = kind === 'pdf' ? parseSingleNoteFromText(text, file.name) : (parseNotesCsv(text)[0] ?? null);
      if (!imported) {
        setActionError('Nenhuma anotação válida encontrada no arquivo.');
        return;
      }

      const nextTitle = imported.title || 'Nova anotação';
      const nextContent = imported.content ?? '';
      const nextColor = imported.color ?? 'yellow';
      const nextPinned = !!imported.pinned;
      const byTitle = new Map(pages.map((p) => [p.title.toLowerCase(), p.id]));
      const nextPageId = imported.pageTitle ? byTitle.get(imported.pageTitle.toLowerCase()) ?? pageId : pageId;

      setTitle(nextTitle);
      setContent(nextContent);
      setColor(nextColor);
      setPinned(nextPinned);
      setPageId(nextPageId || '');
      scheduleSave({
        title: nextTitle,
        content: nextContent,
        color: nextColor,
        pinned: nextPinned,
        pageId: nextPageId || null,
      });
    } catch (e) {
      setActionError(getErrorMessage(e, 'Não foi possível importar o arquivo.'));
    }
  }

  async function handleConfirmAction() {
    if (!confirmState) return;
    setConfirmLoading(true);
    try {
      if (confirmState.type === 'delete') {
        if (!noteId || !note) return;
        setDeleting(true);
        pendingRef.current = {};
        if (timerRef.current) {
          window.clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        await notesService.remove(noteId);
        removeNote(noteId);
        navigate('/notes', { replace: true });
        return;
      }
      await executeImport(confirmState.file);
      setConfirmState(null);
    } catch (err) {
      if (confirmState.type === 'delete') {
        setActionError(getErrorMessage(err, 'Não foi possível excluir a anotação.'));
        setDeleting(false);
      } else {
        setActionError(getErrorMessage(err, 'Não foi possível importar o arquivo.'));
      }
    } finally {
      setConfirmLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl animate-fade-in px-5 py-8 sm:px-8 lg:py-12">
        <div className="h-3 w-32 animate-pulse rounded bg-line" />
        <div className="mt-8 flex items-center gap-3">
          <div className="h-12 w-12 animate-pulse rounded-xl bg-line" />
          <div className="h-10 w-72 animate-pulse rounded-lg bg-line" />
        </div>
        <div className="mt-10 mx-auto max-w-3xl space-y-4">
          <div className="h-8 w-64 animate-pulse rounded-lg bg-line" />
          <div className="h-72 animate-pulse rounded-xl border border-line bg-surface" />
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
        <h1 className="mt-5 text-xl font-semibold tracking-tight">Não foi possível abrir a anotação</h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{loadError}</p>
        <Button className="mt-6" onClick={() => noteId && void loadNote(noteId)}>
          Tentar novamente
        </Button>
      </div>
    );
  }

  if (notFound || !note) {
    return (
      <div className="flex min-h-[70dvh] flex-col items-center justify-center px-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface text-muted">
          <Cloud className="h-5 w-5" />
        </div>
        <h1 className="mt-5 text-xl font-semibold tracking-tight">Anotação não encontrada</h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
          Ela pode ter sido excluída ou o endereço está incorreto.
        </p>
        <Link to="/notes" className="mt-6">
          <Button>Voltar para Anotações</Button>
        </Link>
      </div>
    );
  }

  const linkedPage = pages.find((page) => page.id === pageId) ?? note.page ?? null;
  const meta = NOTE_COLOR_META[color] ?? NOTE_COLOR_META.yellow;

  return (
    <div className="mx-auto max-w-6xl animate-fade-in px-5 py-6 sm:px-8 lg:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex min-w-0 items-center gap-1.5 text-[11px] text-faint" aria-label="Breadcrumb">
          <Link to="/notes" className="transition-colors hover:text-ink">
            Anotações
          </Link>
          <ChevronRight className="h-3 w-3 shrink-0" />
          <span className="max-w-[240px] truncate text-muted">{title || note.title}</span>
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAutoFormat}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-elevated px-3 text-sm font-medium text-ink transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
            title="Formatação automática"
          >
            <Wand2 className="h-4 w-4" />
            Formatar
          </button>
          <ExportImportMenu
            onImportFile={handleImportIntoCurrent}
            label="Importar CSV/PDF"
          />
          <SaveIndicator state={saveState} />
          <span className="h-3 w-px bg-line" />
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[11px] font-medium text-faint transition-colors hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"
          >
            {deleting ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Trash2 className="h-3 w-3" />
            )}
            Excluir
          </button>
        </div>
      </div>

      {actionError ? (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-xs text-red-600 dark:text-red-400">
          <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p className="flex-1">{actionError}</p>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-[11px] font-medium underline"
          >
            fechar
          </button>
        </div>
      ) : null}

      <div className="mt-7 flex items-start gap-3 sm:gap-4">
        <div
          className={cn(
            'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border sm:h-14 sm:w-14',
            meta.card,
          )}
          aria-hidden="true"
        >
          <StickyNote className="h-6 w-6 text-muted sm:h-7 sm:w-7" />
        </div>

        <div className="min-w-0 flex-1 pt-0.5">
          <input
            value={title}
            onChange={(event) => handleTitleChange(event.target.value)}
            onBlur={handleTitleBlur}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                (event.target as HTMLInputElement).blur();
              }
            }}
            placeholder="Nova anotação"
            aria-label="Título da anotação"
            maxLength={200}
            className="w-full bg-transparent text-[1.8rem] font-semibold leading-tight tracking-[-0.04em] text-ink placeholder:text-faint focus:outline-none sm:text-[2.3rem]"
          />
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-faint">
            <span>
              Criada em {formatDate(note.createdAt)} · editada {timeAgo(note.updatedAt)}
            </span>
            {linkedPage ? (
              <Link
                to={`/pages/${linkedPage.id}`}
                className={cn(
                  'inline-flex max-w-[220px] items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium transition-opacity hover:opacity-80',
                  meta.chip,
                )}
              >
                <span>{linkedPage.icon}</span>
                <span className="truncate">{linkedPage.title}</span>
              </Link>
            ) : (
              <span className="rounded bg-black/5 px-1.5 py-0.5 text-[10px] font-medium text-muted dark:bg-white/10">
                Avulsa
              </span>
            )}
            {pinned ? (
              <span className="inline-flex items-center gap-1 rounded bg-accent/10 px-1.5 py-0.5 text-[10px] font-medium text-accent">
                <Pin className="h-2.5 w-2.5 fill-current" />
                Fixada
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-3xl">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAppearanceOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-[12px] font-medium text-muted transition-colors hover:border-accent/40 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          >
            <Palette className="h-3.5 w-3.5 text-accent" />
            Aparência
            <span className={cn('h-2.5 w-2.5 rounded-full', meta.dot)} />
          </button>

          <button
            type="button"
            onClick={() => setPagePickerOpen(true)}
            className="inline-flex min-w-0 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-[12px] font-medium text-muted transition-colors hover:border-accent/40 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          >
            <Link2 className="h-3.5 w-3.5 text-accent" />
            Página
            <span className="max-w-[140px] truncate rounded bg-black/5 px-1.5 py-0.5 text-[10px] text-faint dark:bg-white/10">
              {linkedPage ? `${linkedPage.icon} ${linkedPage.title}` : 'Avulsa'}
            </span>
          </button>

          {pinned ? (
            <span className="inline-flex items-center gap-1 rounded-lg bg-accent/10 px-2 py-1.5 text-[11px] font-medium text-accent">
              <Pin className="h-3 w-3 fill-current" />
              Fixada
            </span>
          ) : null}
        </div>

        <div className={cn('mt-6 rounded-xl border p-5', meta.card)}>
          <textarea
            value={content}
            onChange={(event) => handleContentChange(event.target.value)}
            placeholder="Escreva sua anotação…"
            aria-label="Conteúdo da anotação"
            className="min-h-[52vh] w-full resize-y bg-transparent text-base leading-7 text-ink placeholder:text-faint focus:outline-none"
          />
        </div>
      </div>

      <Modal
        open={appearanceOpen}
        onClose={() => setAppearanceOpen(false)}
        title="Aparência"
        description="Escolha a cor e destaque esta anotação no topo."
      >
        <div>
          <span className="field-label">Cor</span>
          <div className="flex flex-wrap gap-2">
            {NOTE_COLORS.map((value) => {
              const item = NOTE_COLOR_META[value];
              const selected = color === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => handleColor(value)}
                  aria-pressed={selected}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-[11px] font-medium transition-colors',
                    selected
                      ? 'border-accent/60 bg-accent/10 text-ink'
                      : 'border-line bg-canvas text-muted hover:bg-elevated hover:text-ink',
                  )}
                >
                  <span className={cn('h-2.5 w-2.5 rounded-full', item.dot)} />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={handlePinned}
          aria-pressed={pinned}
          className={cn(
            'mt-6 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2.5 text-xs font-medium transition-colors',
            pinned
              ? 'border-accent/60 bg-accent/10 text-ink'
              : 'border-line bg-canvas text-muted hover:bg-elevated hover:text-ink',
          )}
        >
          <Pin className={cn('h-3.5 w-3.5', pinned && 'fill-current text-accent')} />
          {pinned ? 'Fixada no topo' : 'Fixar no topo'}
        </button>

        <p className="mt-4 text-[11px] leading-relaxed text-faint">
          Anotações fixadas aparecem primeiro na lista e na barra lateral.
        </p>
      </Modal>

      <Modal
        open={pagePickerOpen}
        onClose={() => setPagePickerOpen(false)}
        title="Página vinculada"
        description="Conecte esta anotação a uma página ou deixe avulsa."
      >
        <label htmlFor="note-page" className="field-label">
          Página
        </label>
        <select
          id="note-page"
          value={pageId}
          onChange={(event) => handlePageChange(event.target.value)}
          className="field"
        >
          <option value="">Anotação avulsa</option>
          {pages.map((page) => (
            <option key={page.id} value={page.id}>
              {page.icon} {page.title}
            </option>
          ))}
        </select>

        {linkedPage ? (
          <Link
            to={`/pages/${linkedPage.id}`}
            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-accent transition-opacity hover:opacity-80"
          >
            Abrir página “{linkedPage.title}”
            <ChevronRight className="h-3 w-3" />
          </Link>
        ) : null}

        <p className="mt-5 border-t border-line pt-3 text-[11px] leading-relaxed text-faint">
          Anotações vinculadas também aparecem na página correspondente.
        </p>
      </Modal>

      <ConfirmDialog
        open={!!confirmState}
        title={confirmState?.type === 'delete' ? 'Excluir anotação' : 'Importar arquivo'}
        description={
          confirmState?.type === 'delete'
            ? `Excluir “${note.title}”?`
            : 'Importar este arquivo vai substituir o conteúdo desta anotação. Continuar?'
        }
        confirmLabel={confirmState?.type === 'delete' ? 'Excluir anotação' : 'Importar e substituir'}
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
