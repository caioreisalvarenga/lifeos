import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, CircleAlert, Files, Plus, StickyNote, Target } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { Button } from '../components/Button';
import { GoalCard } from '../components/GoalCard';
import { NoteCard } from '../components/NoteCard';
import { PageCard } from '../components/PageCard';
import { useGoalsStore } from '../store/goals';
import { useNotesStore } from '../store/notes';
import { usePagesStore } from '../store/pages';
import { getErrorMessage } from '../lib/utils';

export function DashboardPage() {
  const navigate = useNavigate();

  const pages = usePagesStore((state) => state.pages);
  const pagesLoading = usePagesStore((state) => state.loading);
  const pagesLoaded = usePagesStore((state) => state.loaded);
  const pagesError = usePagesStore((state) => state.error);
  const fetchPages = usePagesStore((state) => state.fetchPages);
  const createPage = usePagesStore((state) => state.createPage);

  const notes = useNotesStore((state) => state.notes);
  const notesLoading = useNotesStore((state) => state.loading);
  const notesLoaded = useNotesStore((state) => state.loaded);
  const notesError = useNotesStore((state) => state.error);
  const fetchNotes = useNotesStore((state) => state.fetchNotes);
  const createNote = useNotesStore((state) => state.createNote);

  const goals = useGoalsStore((state) => state.goals);
  const goalsLoading = useGoalsStore((state) => state.loading);
  const goalsLoaded = useGoalsStore((state) => state.loaded);
  const goalsError = useGoalsStore((state) => state.error);
  const fetchGoals = useGoalsStore((state) => state.fetchGoals);

  const [actionError, setActionError] = useState<string | null>(null);
  const [creatingPage, setCreatingPage] = useState(false);
  const [creatingNote, setCreatingNote] = useState(false);

  useEffect(() => {
    void fetchPages();
    void fetchNotes();
    void fetchGoals();
  }, [fetchPages, fetchNotes, fetchGoals]);

  async function handleNewPage() {
    setCreatingPage(true);
    setActionError(null);
    try {
      const page = await createPage();
      navigate(`/pages/${page.id}`);
    } catch (createError) {
      setActionError(getErrorMessage(createError, 'Não foi possível criar a página.'));
    } finally {
      setCreatingPage(false);
    }
  }

  async function handleNewNote() {
    setCreatingNote(true);
    setActionError(null);
    try {
      const note = await createNote();
      navigate(`/notes/${note.id}`);
    } catch (createError) {
      setActionError(getErrorMessage(createError, 'Não foi possível criar a anotação.'));
    } finally {
      setCreatingNote(false);
    }
  }

  const loadingPages = pagesLoading && !pagesLoaded;
  const loadingNotes = notesLoading && !notesLoaded;

  return (
    <div className="mx-auto max-w-6xl animate-fade-in px-5 py-8 sm:px-8 lg:py-12">
      <header>
        <h1 className="text-3xl font-semibold tracking-[-0.04em]">Dashboard</h1>
        <p className="mt-2 text-sm text-muted">
          Acesse rapidamente suas páginas, anotações e metas.
        </p>
      </header>

      {actionError ? (
        <div className="mt-5 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-xs text-red-600 dark:text-red-400">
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

      <section className="mt-10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Files className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-semibold tracking-tight">Páginas</h2>
            <span className="rounded bg-line/50 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-faint">
              {pages.length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={handleNewPage} loading={creatingPage}>
              {!creatingPage ? <Plus className="h-3.5 w-3.5" /> : null}
              Nova página
            </Button>
            <Link
              to="/pages"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-muted transition-colors hover:text-accent"
            >
              Ver todas
              <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
        </div>

        {pagesError ? (
          <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
            {pagesError}
            <button
              type="button"
              onClick={() => void fetchPages({ force: true })}
              className="ml-2 font-medium underline"
            >
              Tentar novamente
            </button>
          </div>
        ) : loadingPages ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-[200px] animate-pulse rounded-xl border border-line bg-surface"
              />
            ))}
          </div>
        ) : pages.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {pages.map((page) => (
              <PageCard key={page.id} page={page} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Files}
            title="Nenhuma página ainda"
            description="Crie uma página para começar a organizar seu conteúdo."
            action={
              <Button size="sm" onClick={handleNewPage} loading={creatingPage}>
                <Plus className="h-3.5 w-3.5" />
                Criar página
              </Button>
            }
          />
        )}
      </section>

      <section className="mt-12">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <StickyNote className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-semibold tracking-tight">Anotações</h2>
            <span className="rounded bg-line/50 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-faint">
              {notes.length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={handleNewNote} loading={creatingNote}>
              {!creatingNote ? <Plus className="h-3.5 w-3.5" /> : null}
              Nova anotação
            </Button>
            <Link
              to="/notes"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-muted transition-colors hover:text-accent"
            >
              Ver todas
              <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
        </div>

        {notesError ? (
          <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
            {notesError}
            <button
              type="button"
              onClick={() => void fetchNotes({ force: true })}
              className="ml-2 font-medium underline"
            >
              Tentar novamente
            </button>
          </div>
        ) : loadingNotes ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-[220px] animate-pulse rounded-xl border border-line bg-surface"
              />
            ))}
          </div>
        ) : notes.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {notes.map((note) => (
              <NoteCard key={note.id} note={note} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={StickyNote}
            title="Nenhuma anotação ainda"
            description="Crie uma anotação para registrar ideias e informações rápidas."
            action={
              <Button size="sm" onClick={handleNewNote} loading={creatingNote}>
                <Plus className="h-3.5 w-3.5" />
                Criar anotação
              </Button>
            }
          />
        )}
      </section>

      <section className="mt-12">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-semibold tracking-tight">Metas</h2>
            <span className="rounded bg-line/50 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-faint">
              {goals.length}
            </span>
          </div>
          <Link
            to="/goals"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-muted transition-colors hover:text-accent"
          >
            Ver todas
            <ChevronRight className="h-3 w-3" />
          </Link>
        </div>

        {goalsError ? (
          <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
            {goalsError}
          </div>
        ) : goalsLoading && !goalsLoaded ? (
          <div className="space-y-3">
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-[118px] animate-pulse rounded-xl border border-line bg-surface" />
            ))}
          </div>
        ) : goals.length > 0 ? (
          <div className="space-y-3">
            {goals.map((goal) => (
              <GoalCard key={goal.id} goal={goal} showPage />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Target}
            title="Nenhuma meta ainda"
            description="Crie metas para acompanhar seu progresso."
            className="py-12"
          />
        )}
      </section>
    </div>
  );
}
