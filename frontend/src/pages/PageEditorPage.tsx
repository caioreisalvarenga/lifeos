import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import {
  ChevronDown,
  ChevronRight,
  CircleAlert,
  Cloud,
  Loader2,
  Plus,
  StickyNote,
  Target,
  Trash2,
} from 'lucide-react';
import { pagesService } from '../services/pages';
import { goalsService } from '../services/goals';
import { useGoalsStore } from '../store/goals';
import { useNotesStore } from '../store/notes';
import { usePagesStore } from '../store/pages';
import type { Goal, Note, PageDetail, PageUpdateInput } from '../types';
import { averageProgress, formatDate, getErrorMessage, timeAgo } from '../lib/utils';
import { RichTextEditor } from '../components/editor/RichTextEditor';
import { GoalCard } from '../components/GoalCard';
import { Modal } from '../components/Modal';
import { NoteCard } from '../components/NoteCard';
import { Button } from '../components/Button';
import { ExportImportMenu } from '../components/ExportImportMenu';
import { SaveIndicator, type SaveState } from '../components/SaveIndicator';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  parsePagesCsv,
  parseSinglePageFromText,
  readImportFile,
  textToTipTap,
} from '../lib/exportImport';

const EMOJIS = ['📄', '🚀', '🌱', '💼', '🎯', '📚', '💡', '🧘', '💰', '✈️', '🏋️', '❤️'];

export function PageEditorPage() {
  const { pageId } = useParams<{ pageId: string }>();
  const navigate = useNavigate();

  const upsertPageInStore = usePagesStore((state) => state.upsertPage);
  const removePageFromStore = usePagesStore((state) => state.removePage);

  const allNotes = useNotesStore((state) => state.notes);
  const notesLoaded = useNotesStore((state) => state.loaded);
  const notesLoading = useNotesStore((state) => state.loading);
  const notesStoreError = useNotesStore((state) => state.error);
  const fetchNotes = useNotesStore((state) => state.fetchNotes);
  const createNote = useNotesStore((state) => state.createNote);
  const removeNoteFromStore = useNotesStore((state) => state.removeNote);

  const [page, setPage] = useState<PageDetail | null>(null);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [deletingPage, setDeletingPage] = useState(false);
  const [goalsPanelOpen, setGoalsPanelOpen] = useState(false);
  const [creatingGoal, setCreatingGoal] = useState(false);
  const [notesPanelOpen, setNotesPanelOpen] = useState(false);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [creatingNote, setCreatingNote] = useState(false);
  const [confirmState, setConfirmState] = useState<
    | { type: 'delete-page' }
    | { type: 'delete-goal'; goal: Goal }
    | { type: 'delete-note'; note: Note }
    | { type: 'import'; file: File }
    | null
  >(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [goalsInlineOpen, setGoalsInlineOpen] = useState(true);
  const [notesInlineOpen, setNotesInlineOpen] = useState(true);

  const pageNotes = useMemo(
    () => allNotes.filter((note) => note.pageId === pageId),
    [allNotes, pageId],
  );

  const pendingRef = useRef<PageUpdateInput>({});
  const timerRef = useRef<number | null>(null);

  const flush = useCallback(
    async (id: string) => {
      const patch = pendingRef.current;
      pendingRef.current = {};

      if (Object.keys(patch).length === 0) return;

      setSaveState('saving');
      try {
        const updated = await pagesService.update(id, patch);
        setPage((current) => (current && current.id === id ? updated : current));
        upsertPageInStore(updated);
        setSaveState('saved');
      } catch {
        setSaveState('error');
      }
    },
    [upsertPageInStore],
  );

  const scheduleSave = useCallback(
    (patch: PageUpdateInput) => {
      if (!pageId) return;

      pendingRef.current = { ...pendingRef.current, ...patch };
      setSaveState('saving');

      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }

      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        void flush(pageId);
      }, 750);
    },
    [pageId, flush],
  );

  const loadPage = useCallback(
    async (id: string) => {
      setLoading(true);
      setNotFound(false);
      setLoadError(null);
      setSaveState('idle');

      try {
        const data = await pagesService.get(id);
        setPage(data);
        setTitle(data.title);
        upsertPageInStore(data);
      } catch (loadFailure) {
        if (axios.isAxiosError(loadFailure) && loadFailure.response?.status === 404) {
          setNotFound(true);
        } else {
          setLoadError(getErrorMessage(loadFailure, 'Não foi possível carregar esta página.'));
        }
      } finally {
        setLoading(false);
      }
    },
    [upsertPageInStore],
  );

  useEffect(() => {
    void fetchNotes();
  }, [fetchNotes]);

  useEffect(() => {
    if (!pageId) {
      setLoading(false);
      setNotFound(true);
      return;
    }

    pendingRef.current = {};
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    void loadPage(pageId);
  }, [pageId, loadPage]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }

      if (pageId && Object.keys(pendingRef.current).length > 0) {
        const patch = pendingRef.current;
        pendingRef.current = {};
        void pagesService
          .update(pageId, patch)
          .then((updated) => upsertPageInStore(updated))
          .catch(() => undefined);
      }
    };
  }, [pageId, upsertPageInStore]);

  async function refreshGoals() {
    if (!pageId) return;
    try {
      const fresh = await pagesService.get(pageId);
      setPage((current) => (current ? { ...current, goals: fresh.goals } : fresh));
      upsertPageInStore(fresh);
      void useGoalsStore.getState().fetchGoals({ force: true });
      setActionError(null);
    } catch (refreshError) {
      setActionError(getErrorMessage(refreshError, 'Não foi possível atualizar as metas.'));
    }
  }

  async function handleCreateGoal() {
    if (!pageId) return;
    setCreatingGoal(true);
    setActionError(null);
    try {
      const created = await goalsService.create({ title: 'Nova meta', pageId });
      useGoalsStore.getState().upsertGoal(created);
      navigate(`/goals/${created.id}`);
    } catch (createError) {
      setActionError(getErrorMessage(createError, 'Não foi possível criar a meta.'));
    } finally {
      setCreatingGoal(false);
    }
  }

  async function handleCompleteGoal(goal: Goal) {
    setActionError(null);
    try {
      const updated = await goalsService.update(goal.id, { status: 'DONE', progress: 100 });
      useGoalsStore.getState().upsertGoal(updated);
      await refreshGoals();
    } catch (completeError) {
      setActionError(getErrorMessage(completeError, 'Não foi possível concluir a meta.'));
    }
  }

  function handleDeleteGoal(goal: Goal) {
    setConfirmState({ type: 'delete-goal', goal });
  }

  function handleDeleteNote(note: Note) {
    setConfirmState({ type: 'delete-note', note });
  }

  async function handleCreateNote() {
    if (!pageId) return;

    setCreatingNote(true);
    setNotesError(null);
    try {
      const note = await createNote({ pageId });
      navigate(`/notes/${note.id}`);
    } catch (createError) {
      setNotesError(getErrorMessage(createError, 'Não foi possível criar a anotação.'));
    } finally {
      setCreatingNote(false);
    }
  }

  function handleDeletePage() {
    if (!pageId || !page) return;
    setConfirmState({ type: 'delete-page' });
  }

  async function executeImport(file: File) {
    if (!pageId || !page) return;
    setActionError(null);
    try {
      const { kind, text } = await readImportFile(file);
      const imported = kind === 'pdf' ? parseSinglePageFromText(text, file.name) : (parsePagesCsv(text)[0] ?? null);
      if (!imported) {
        setActionError('Nenhuma página válida encontrada no arquivo.');
        return;
      }

      const nextTitle = imported.title || page.title;
      const nextIcon = imported.icon || page.icon;
      const nextContent = imported.content ? textToTipTap(imported.content) : page.content;

      setTitle(nextTitle);
      setPage((current) => (current ? { ...current, title: nextTitle, icon: nextIcon, content: nextContent } : current));
      scheduleSave({ title: nextTitle, icon: nextIcon, content: nextContent });
    } catch (e) {
      setActionError(getErrorMessage(e, 'Não foi possível importar o arquivo.'));
    }
  }

  function handleImportIntoCurrent(file: File) {
    if (!pageId || !page) return;
    setConfirmState({ type: 'import', file });
  }

  async function handleConfirmAction() {
    if (!confirmState) return;
    setConfirmLoading(true);
    try {
      if (confirmState.type === 'delete-goal') {
        setActionError(null);
        await goalsService.remove(confirmState.goal.id);
        useGoalsStore.getState().removeGoal(confirmState.goal.id);
        await refreshGoals();
      } else if (confirmState.type === 'delete-note') {
        setNotesError(null);
        await removeNoteFromStore(confirmState.note.id);
      } else if (confirmState.type === 'delete-page') {
        if (!pageId || !page) return;
        setDeletingPage(true);
        pendingRef.current = {};
        if (timerRef.current) {
          window.clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        await pagesService.remove(pageId);
        removePageFromStore(pageId);
        navigate('/pages', { replace: true });
        return;
      } else if (confirmState.type === 'import') {
        await executeImport(confirmState.file);
      }
      setConfirmState(null);
    } catch (err) {
      if (confirmState.type === 'delete-note') {
        setNotesError(getErrorMessage(err, 'Não foi possível excluir a anotação.'));
      } else if (confirmState.type === 'delete-page') {
        setActionError(getErrorMessage(err, 'Não foi possível excluir a página.'));
        setDeletingPage(false);
      } else if (confirmState.type === 'delete-goal') {
        setActionError(getErrorMessage(err, 'Não foi possível excluir a meta.'));
      } else {
        setActionError(getErrorMessage(err, 'Não foi possível importar o arquivo.'));
      }
    } finally {
      setConfirmLoading(false);
    }
  }

  function handleTitleChange(value: string) {
    setTitle(value);
    if (value.trim()) {
      scheduleSave({ title: value });
    }
  }

  function handleTitleBlur() {
    const finalTitle = title.trim() || 'Sem título';
    setTitle(finalTitle);
    scheduleSave({ title: finalTitle });
  }

  function handleIcon(icon: string) {
    setEmojiOpen(false);
    setPage((current) => (current ? { ...current, icon } : current));
    scheduleSave({ icon });
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl animate-fade-in px-5 py-8 sm:px-8 lg:py-12">
        <div className="h-3 w-36 animate-pulse rounded bg-line" />
        <div className="mt-8 flex items-center gap-3">
          <div className="h-12 w-12 animate-pulse rounded-xl bg-line" />
          <div className="h-10 w-72 animate-pulse rounded-lg bg-line" />
        </div>
        <div className="mt-10 grid gap-10 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-3">
            <div className="h-9 animate-pulse rounded-lg bg-line/80" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-line/60" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-line/60" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-line/60" />
          </div>
          <div className="h-64 animate-pulse rounded-xl border border-line bg-surface" />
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
        <h1 className="mt-5 text-xl font-semibold tracking-tight">Não foi possível abrir a página</h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{loadError}</p>
        <Button className="mt-6" onClick={() => pageId && void loadPage(pageId)}>
          Tentar novamente
        </Button>
      </div>
    );
  }

  if (notFound || !page) {
    return (
      <div className="flex min-h-[70dvh] flex-col items-center justify-center px-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface text-muted">
          <Cloud className="h-5 w-5" />
        </div>
        <h1 className="mt-5 text-xl font-semibold tracking-tight">Página não encontrada</h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
          Ela pode ter sido excluída ou o endereço está incorreto.
        </p>
        <Link to="/pages" className="mt-6">
          <Button>Voltar para Páginas</Button>
        </Link>
      </div>
    );
  }

  const totalGoals = page.goals.length;
  const completedGoals = page.goals.filter((goal) => goal.status === 'DONE').length;
  const pageProgress = averageProgress(page.goals);

  return (
    <div className="mx-auto max-w-6xl animate-fade-in px-5 py-6 sm:px-8 lg:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex min-w-0 items-center gap-1.5 text-[11px] text-faint" aria-label="Breadcrumb">
          <Link to="/pages" className="transition-colors hover:text-ink">
            Páginas
          </Link>
          <ChevronRight className="h-3 w-3 shrink-0" />
          <span className="max-w-[240px] truncate text-muted">{title || page.title}</span>
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <ExportImportMenu
            onImportFile={handleImportIntoCurrent}
            label="Importar CSV/PDF"
          />
          <SaveIndicator state={saveState} />
          <span className="h-3 w-px bg-line" />
          <button
            type="button"
            onClick={handleDeletePage}
            disabled={deletingPage}
            className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[11px] font-medium text-faint transition-colors hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"
          >
            {deletingPage ? (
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
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setEmojiOpen((current) => !current)}
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface text-3xl transition-colors hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 sm:h-14 sm:w-14 sm:text-4xl"
            aria-label="Alterar ícone da página"
            title="Alterar ícone"
          >
            {page.icon}
          </button>

          {emojiOpen ? (
            <>
              <button
                type="button"
                className="fixed inset-0 z-30 cursor-default"
                onClick={() => setEmojiOpen(false)}
                aria-label="Fechar seletor de ícone"
              />
              <div className="absolute left-0 top-full z-40 mt-2 grid w-60 animate-scale-in grid-cols-6 gap-1 rounded-xl border border-line bg-elevated p-2 shadow-float">
                {EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => handleIcon(emoji)}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-lg transition-colors hover:bg-line/50"
                    aria-label={`Usar ícone ${emoji}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </>
          ) : null}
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
            placeholder="Sem título"
            aria-label="Título da página"
            maxLength={200}
            className="w-full bg-transparent text-[1.8rem] font-semibold leading-tight tracking-[-0.04em] text-ink placeholder:text-faint focus:outline-none sm:text-[2.3rem]"
          />
          <p className="mt-1.5 text-[11px] text-faint">
            Criada em {formatDate(page.createdAt)} · editada {timeAgo(page.updatedAt)}
          </p>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-3xl">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setGoalsInlineOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-[12px] font-medium text-muted transition-colors hover:border-accent/40 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          >
            <Target className="h-3.5 w-3.5 text-accent" />
            Metas
            <span className="rounded bg-black/5 px-1.5 py-0.5 text-[10px] tabular-nums text-faint dark:bg-white/10">
              {totalGoals === 0 ? '—' : `${completedGoals}/${totalGoals}`}
            </span>
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${goalsInlineOpen ? 'rotate-180' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setNotesInlineOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-[12px] font-medium text-muted transition-colors hover:border-accent/40 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          >
            <StickyNote className="h-3.5 w-3.5 text-accent" />
            Anotações
            <span className="rounded bg-black/5 px-1.5 py-0.5 text-[10px] tabular-nums text-faint dark:bg-white/10">
              {pageNotes.length}
            </span>
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${notesInlineOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <div className="mt-6">
          <RichTextEditor
            key={page.id}
            content={page.content}
            onChange={(content) => {
              setPage((current) => (current ? { ...current, content } : current));
              scheduleSave({ content });
            }}
          />
        </div>

        <div className="mt-10 space-y-6">
          <section className="rounded-2xl border border-line bg-surface/60 p-4 sm:p-5">
            <button
              type="button"
              onClick={() => setGoalsInlineOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-3 text-left"
            >
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Target className="h-4 w-4 text-accent" />
                  Metas
                  <span className="rounded bg-black/5 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-faint dark:bg-white/10">
                    {totalGoals === 0 ? '0' : `${completedGoals}/${totalGoals}`}
                  </span>
                </div>
                <p className="mt-1 text-xs text-faint">
                  {totalGoals === 0 ? 'Vincule objetivos a este plano.' : `${completedGoals} de ${totalGoals} concluídas.`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleCreateGoal();
                  }}
                  loading={creatingGoal}
                >
                  {!creatingGoal ? <Plus className="h-3.5 w-3.5" /> : null}
                  Nova meta
                </Button>
                <ChevronDown className={`h-4 w-4 text-faint transition-transform ${goalsInlineOpen ? 'rotate-180' : ''}`} />
              </div>
            </button>

            {goalsInlineOpen ? (
              <div className="mt-4">
                {page.goals.length > 0 ? (
                  <div className="space-y-2.5">
                    {page.goals.map((goal) => (
                      <GoalCard
                        key={goal.id}
                        goal={goal}
                        compact
                        onDelete={handleDeleteGoal}
                        onComplete={handleCompleteGoal}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-line px-4 py-8 text-center">
                    <Target className="mx-auto h-5 w-5 text-faint" />
                    <p className="mt-2 text-sm font-medium text-muted">Nenhuma meta ainda</p>
                    <p className="mt-1 text-xs text-faint">Crie uma meta em um clique para acompanhar este plano.</p>
                  </div>
                )}
              </div>
            ) : null}
          </section>

          <section className="rounded-2xl border border-line bg-surface/60 p-4 sm:p-5">
            <button
              type="button"
              onClick={() => setNotesInlineOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-3 text-left"
            >
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <StickyNote className="h-4 w-4 text-accent" />
                  Anotações
                  <span className="rounded bg-black/5 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-faint dark:bg-white/10">
                    {pageNotes.length}
                  </span>
                </div>
                <p className="mt-1 text-xs text-faint">
                  {pageNotes.length === 0 ? 'Contexto rápido para este plano.' : `${pageNotes.length} vinculada${pageNotes.length === 1 ? '' : 's'}.`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleCreateNote();
                  }}
                  loading={creatingNote}
                >
                  {!creatingNote ? <Plus className="h-3.5 w-3.5" /> : null}
                  Nova anotação
                </Button>
                <ChevronDown className={`h-4 w-4 text-faint transition-transform ${notesInlineOpen ? 'rotate-180' : ''}`} />
              </div>
            </button>

            {notesInlineOpen ? (
              <div className="mt-4">
                {notesLoading && !notesLoaded ? (
                  <div className="space-y-2">
                    {[0, 1, 2].map((item) => (
                      <div key={item} className="h-16 animate-pulse rounded-lg bg-line/50" />
                    ))}
                  </div>
                ) : pageNotes.length > 0 ? (
                  <div className="space-y-2.5">
                    {pageNotes.map((note) => (
                      <NoteCard key={note.id} note={note} compact showPage={false} onDelete={handleDeleteNote} />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-line px-4 py-8 text-center">
                    <StickyNote className="mx-auto h-5 w-5 text-faint" />
                    <p className="mt-2 text-sm font-medium text-muted">Nenhuma anotação ainda</p>
                    <p className="mt-1 text-xs text-faint">Capture ideias sem sair desta página.</p>
                  </div>
                )}

                {notesError ?? notesStoreError ? (
                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-2.5 py-2 text-[11px] text-red-600 dark:text-red-400">
                    <CircleAlert className="mt-0.5 h-3 w-3 shrink-0" />
                    <p className="flex-1">{notesError ?? notesStoreError}</p>
                  </div>
                ) : null}
              </div>
            ) : null}
          </section>
        </div>
      </div>

      <Modal
        open={goalsPanelOpen}
        onClose={() => setGoalsPanelOpen(false)}
        title="Metas da página"
        description={
          totalGoals === 0
            ? 'Vincule objetivos a este plano.'
            : `${completedGoals} de ${totalGoals} concluídas.`
        }
        size="lg"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-faint">As metas desta página também aparecem no seu painel do Dashboard.</p>
          <Button size="sm" onClick={handleCreateGoal} loading={creatingGoal}>
            {!creatingGoal ? <Plus className="h-3.5 w-3.5" /> : null}
            Nova meta
          </Button>
        </div>

        {totalGoals > 0 ? (
          <div className="mt-4 rounded-lg border border-line bg-canvas/60 px-3 py-2.5">
            <div className="mb-1.5 flex items-center justify-between text-[10px] text-faint">
              <span>Progresso da página</span>
              <span className="font-medium tabular-nums text-muted">{pageProgress}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-line/70">
              <div
                className="h-full rounded-full bg-accent transition-all duration-500"
                style={{ width: `${pageProgress}%` }}
              />
            </div>
          </div>
        ) : null}

        <div className="mt-4">
          {page.goals.length > 0 ? (
            <div className="space-y-2.5">
              {page.goals.map((goal) => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  compact
                  onDelete={handleDeleteGoal}
                  onComplete={handleCompleteGoal}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-line px-4 py-10 text-center">
              <Target className="mx-auto h-5 w-5 text-faint" />
              <p className="mt-2 text-sm font-medium text-muted">Nenhuma meta ainda</p>
              <p className="mt-1 text-xs leading-relaxed text-faint">
                Transforme este plano em resultados mensuráveis.
              </p>
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={notesPanelOpen}
        onClose={() => setNotesPanelOpen(false)}
        title="Anotações da página"
        description={
          pageNotes.length === 0
            ? 'Contexto rápido para este plano.'
            : `${pageNotes.length} ${pageNotes.length === 1 ? 'anotação' : 'anotações'} vinculadas.`
        }
        size="lg"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-faint">Anotações vinculadas também aparecem em Anotações.</p>
          <Button size="sm" onClick={handleCreateNote} loading={creatingNote}>
            {!creatingNote ? <Plus className="h-3.5 w-3.5" /> : null}
            Nova anotação
          </Button>
        </div>

        <div className="mt-4">
          {notesLoading && !notesLoaded ? (
            <div className="space-y-2">
              {[0, 1, 2].map((item) => (
                <div key={item} className="h-16 animate-pulse rounded-lg bg-line/50" />
              ))}
            </div>
          ) : pageNotes.length > 0 ? (
            <div className="space-y-2.5">
              {pageNotes.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  compact
                  showPage={false}
                  onDelete={handleDeleteNote}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-line px-4 py-10 text-center">
              <StickyNote className="mx-auto h-5 w-5 text-faint" />
              <p className="mt-2 text-sm font-medium text-muted">Nenhuma anotação ainda</p>
              <p className="mt-1 text-xs leading-relaxed text-faint">
                Guarde ideias e detalhes junto desta página.
              </p>
            </div>
          )}

          {notesError ?? notesStoreError ? (
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-2.5 py-2 text-[11px] text-red-600 dark:text-red-400">
              <CircleAlert className="mt-0.5 h-3 w-3 shrink-0" />
              <p className="flex-1">{notesError ?? notesStoreError}</p>
            </div>
          ) : null}
        </div>
      </Modal>

      <ConfirmDialog
        open={!!confirmState}
        title={
          confirmState?.type === 'delete-page'
            ? 'Excluir página'
            : confirmState?.type === 'delete-goal'
              ? 'Excluir meta'
              : confirmState?.type === 'delete-note'
                ? 'Excluir anotação'
                : 'Importar arquivo'
        }
        description={
          confirmState?.type === 'delete-page'
            ? `Excluir “${page.title}” e todas as metas dentro dela?`
            : confirmState?.type === 'delete-goal'
              ? `Excluir “${confirmState.goal.title}”?`
              : confirmState?.type === 'delete-note'
                ? `Excluir “${confirmState.note.title}”?`
                : 'Importar este arquivo vai substituir o conteúdo desta página. Continuar?'
        }
        confirmLabel={
          confirmState?.type === 'import'
            ? 'Importar e substituir'
            : confirmState?.type === 'delete-page'
              ? 'Excluir página'
              : confirmState?.type === 'delete-goal'
                ? 'Excluir meta'
                : 'Excluir anotação'
        }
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
