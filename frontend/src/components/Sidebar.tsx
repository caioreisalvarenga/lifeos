import { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Files,
  House,
  Kanban,
  Library,
  Loader2,
  LogOut,
  Pin,
  Plus,
  Settings,
  StickyNote,
  Target,
  X,
} from 'lucide-react';
import { useAuthStore } from '../store/auth';
import { useFslStore } from '../store/fsl';
import { useGoalsStore } from '../store/goals';
import { useNotesStore } from '../store/notes';
import { usePagesStore } from '../store/pages';
import { GOAL_STATUS_META, NOTE_COLOR_META, cn, getErrorMessage } from '../lib/utils';
import { Avatar } from './Avatar';
import { ThemeToggle } from './ThemeToggle';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

function navLinkClass({ isActive }: { isActive: boolean }) {
  return cn(
    'group flex items-center gap-2.5 rounded-md px-2 py-1.5 text-[13px] font-medium transition-colors',
    isActive ? 'bg-line/50 text-ink' : 'text-muted hover:bg-line/30 hover:text-ink',
  );
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const pages = usePagesStore((state) => state.pages);
  const fetchPages = usePagesStore((state) => state.fetchPages);
  const createPage = usePagesStore((state) => state.createPage);

  const notes = useNotesStore((state) => state.notes);
  const fetchNotes = useNotesStore((state) => state.fetchNotes);
  const createNote = useNotesStore((state) => state.createNote);

  const goals = useGoalsStore((state) => state.goals);
  const fetchGoals = useGoalsStore((state) => state.fetchGoals);
  const createGoal = useGoalsStore((state) => state.createGoal);

  const fslItems = useFslStore((state) => state.items);
  const fetchFslItems = useFslStore((state) => state.fetchItems);
  const createFslItem = useFslStore((state) => state.createItem);

  const [pagesOpen, setPagesOpen] = useState(location.pathname.startsWith('/pages'));
  const [notesOpen, setNotesOpen] = useState(location.pathname.startsWith('/notes'));
  const [goalsOpen, setGoalsOpen] = useState(location.pathname.startsWith('/goals'));
  const [fslOpen, setFslOpen] = useState(location.pathname.startsWith('/fsl'));
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creatingNote, setCreatingNote] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [creatingGoal, setCreatingGoal] = useState(false);
  const [goalError, setGoalError] = useState<string | null>(null);
  const [creatingFsl, setCreatingFsl] = useState(false);
  const [fslError, setFslError] = useState<string | null>(null);

  useEffect(() => {
    void fetchPages();
  }, [fetchPages]);

  useEffect(() => {
    void fetchNotes();
  }, [fetchNotes]);

  useEffect(() => {
    void fetchGoals();
  }, [fetchGoals]);

  useEffect(() => {
    void fetchFslItems();
  }, [fetchFslItems]);

  useEffect(() => {
    if (location.pathname.startsWith('/pages')) {
      setPagesOpen(true);
    }

    if (location.pathname.startsWith('/notes')) {
      setNotesOpen(true);
    }

    if (location.pathname.startsWith('/goals')) {
      setGoalsOpen(true);
    }

    if (location.pathname.startsWith('/fsl')) {
      setFslOpen(true);
    }
  }, [location.pathname]);

  async function handleCreatePage() {
    setCreating(true);
    setError(null);
    try {
      const page = await createPage();
      setPagesOpen(true);
      navigate(`/pages/${page.id}`);
      onClose();
    } catch (createError) {
      setError(getErrorMessage(createError, 'Não foi possível criar a página.'));
    } finally {
      setCreating(false);
    }
  }

  const pagesActive = location.pathname.startsWith('/pages');

  function handlePagesMenu() {
    if (pages.length === 0) {
      navigate('/pages');
      onClose();
      return;
    }

    const next = !pagesOpen;
    setPagesOpen(next);

    if (next) {
      navigate('/pages');
    }

    onClose();
  }

  async function handleCreateNote() {
    setCreatingNote(true);
    setNoteError(null);
    try {
      const note = await createNote();
      setNotesOpen(true);
      navigate(`/notes/${note.id}`);
      onClose();
    } catch (createError) {
      setNoteError(getErrorMessage(createError, 'Não foi possível criar a anotação.'));
    } finally {
      setCreatingNote(false);
    }
  }

  const notesActive = location.pathname.startsWith('/notes');

  function handleNotesMenu() {
    if (notes.length === 0) {
      navigate('/notes');
      onClose();
      return;
    }

    const next = !notesOpen;
    setNotesOpen(next);

    if (next) {
      navigate('/notes');
    }

    onClose();
  }

  const goalsActive = location.pathname.startsWith('/goals');
  const goalsMenuVisible = goals.length > 1;

  function handleGoalsMenu() {
    if (!goalsMenuVisible) {
      navigate('/goals');
      onClose();
      return;
    }

    const next = !goalsOpen;
    setGoalsOpen(next);

    if (next) {
      navigate('/goals');
    }

    onClose();
  }

  async function handleCreateGoal() {
    if (pages.length === 0) {
      setGoalError('Crie uma página antes de adicionar metas.');
      return;
    }

    setCreatingGoal(true);
    setGoalError(null);
    try {
      const created = await createGoal({ title: 'Nova meta', pageId: pages[0].id });
      setGoalsOpen(true);
      navigate(`/goals/${created.id}`);
      onClose();
    } catch (createError) {
      setGoalError(getErrorMessage(createError, 'Não foi possível criar a meta.'));
    } finally {
      setCreatingGoal(false);
    }
  }

  const fslActive = location.pathname.startsWith('/fsl');
  const fslMenuVisible = fslItems.length > 0;

  function handleFslMenu() {
    if (!fslMenuVisible) {
      navigate('/fsl');
      onClose();
      return;
    }
    const next = !fslOpen;
    setFslOpen(next);
    if (next) navigate('/fsl');
    onClose();
  }

  async function handleCreateFsl() {
    setCreatingFsl(true);
    setFslError(null);
    try {
      const created = await createFslItem({ title: 'Novo item', type: 'FILM', status: 'PLANNED' });
      setFslOpen(true);
      navigate(`/fsl/${created.id}`);
      onClose();
    } catch (createError) {
      setFslError(getErrorMessage(createError, 'Não foi possível criar o item.'));
    } finally {
      setCreatingFsl(false);
    }
  }

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-line bg-sidebar transition-transform duration-200 ease-out md:translate-x-0',
        open ? 'translate-x-0' : '-translate-x-full',
      )}
      aria-label="Menu principal"
    >
      <div className="flex h-14 items-center gap-2.5 px-4">
        <button
          type="button"
          onClick={() => {
            navigate('/');
            onClose();
          }}
          className="flex min-w-0 items-center gap-2 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          aria-label="Ir para o Dashboard"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-indigo-600 text-accent-fg shadow-sm">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="2" />
              <circle cx="12" cy="12" r="2.4" fill="currentColor" />
            </svg>
          </span>
          <span className="text-[15px] font-semibold tracking-tight">LifeOS</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          className="ml-auto rounded-md p-1.5 text-muted hover:bg-line/40 hover:text-ink md:hidden"
          aria-label="Fechar menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex min-h-0 flex-1 flex-col px-3 py-2">
        <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-faint">
          Espaço de trabalho
        </p>

        <ul className="min-h-0 space-y-0.5 overflow-y-auto">
          <li>
            <NavLink to="/" end onClick={onClose} className={navLinkClass}>
              <House className="h-4 w-4 shrink-0" />
              Dashboard
            </NavLink>
          </li>

          <li>
            <NavLink to="/trello" onClick={onClose} className={navLinkClass}>
              <Kanban className="h-4 w-4 shrink-0" />
              Trello
            </NavLink>
          </li>

          <li>
            {pages.length > 0 ? (
              <button
                type="button"
                onClick={handlePagesMenu}
                aria-expanded={pagesOpen}
                aria-controls="sidebar-pages"
                className={cn(navLinkClass({ isActive: pagesActive }), 'w-full text-left')}
              >
                <Files className="h-4 w-4 shrink-0" />
                Páginas
                <span className="ml-auto rounded bg-black/5 px-1.5 py-0.5 text-[10px] tabular-nums text-faint dark:bg-white/10">
                  {pages.length}
                </span>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 shrink-0 text-faint transition-transform',
                    pagesOpen && 'rotate-180',
                  )}
                />
              </button>
            ) : (
              <NavLink to="/pages" onClick={onClose} className={navLinkClass}>
                <Files className="h-4 w-4 shrink-0" />
                Páginas
              </NavLink>
            )}

            {pages.length > 0 && pagesOpen ? (
              <div id="sidebar-pages" className="ml-3 mt-1 space-y-0.5 border-l border-line pl-2">
                {pages.map((page) => (
                  <NavLink
                    key={page.id}
                    to={`/pages/${page.id}`}
                    onClick={onClose}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2 rounded-md px-2 py-1.5 text-[12.5px] transition-colors',
                        isActive
                          ? 'bg-line/50 text-ink'
                          : 'text-muted hover:bg-line/30 hover:text-ink',
                      )
                    }
                    title={page.title}
                  >
                    <span className="w-4 shrink-0 text-center text-[12px]">{page.icon}</span>
                    <span className="truncate">{page.title}</span>
                  </NavLink>
                ))}

                <button
                  type="button"
                  onClick={handleCreatePage}
                  disabled={creating}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[12.5px] text-muted transition-colors hover:bg-line/30 hover:text-ink disabled:opacity-60"
                >
                  {creating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  {creating ? 'Criando…' : 'Nova página'}
                </button>

                {error ? <p className="px-2 py-1 text-[10px] text-red-500">{error}</p> : null}
              </div>
            ) : null}
          </li>

          <li>
            {notes.length > 0 ? (
              <button
                type="button"
                onClick={handleNotesMenu}
                aria-expanded={notesOpen}
                aria-controls="sidebar-notes"
                className={cn(navLinkClass({ isActive: notesActive }), 'w-full text-left')}
              >
                <StickyNote className="h-4 w-4 shrink-0" />
                Anotações
                <span className="ml-auto rounded bg-black/5 px-1.5 py-0.5 text-[10px] tabular-nums text-faint dark:bg-white/10">
                  {notes.length}
                </span>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 shrink-0 text-faint transition-transform',
                    notesOpen && 'rotate-180',
                  )}
                />
              </button>
            ) : (
              <NavLink to="/notes" onClick={onClose} className={navLinkClass}>
                <StickyNote className="h-4 w-4 shrink-0" />
                Anotações
              </NavLink>
            )}

            {notes.length > 0 && notesOpen ? (
              <div id="sidebar-notes" className="ml-3 mt-1 space-y-0.5 border-l border-line pl-2">
                {notes.map((note) => {
                  const meta = NOTE_COLOR_META[note.color] ?? NOTE_COLOR_META.yellow;
                  return (
                    <NavLink
                      key={note.id}
                      to={`/notes/${note.id}`}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2 rounded-md px-2 py-1.5 text-[12.5px] transition-colors',
                          isActive
                            ? 'bg-line/50 text-ink'
                            : 'text-muted hover:bg-line/30 hover:text-ink',
                        )
                      }
                      title={note.title}
                    >
                      <span className={cn('h-2 w-2 shrink-0 rounded-full', meta.dot)} />
                      <span className="truncate">{note.title}</span>
                      {note.pinned ? (
                        <Pin className="ml-auto h-2.5 w-2.5 shrink-0 fill-current text-accent" />
                      ) : null}
                    </NavLink>
                  );
                })}

                <button
                  type="button"
                  onClick={handleCreateNote}
                  disabled={creatingNote}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[12.5px] text-muted transition-colors hover:bg-line/30 hover:text-ink disabled:opacity-60"
                >
                  {creatingNote ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  {creatingNote ? 'Criando…' : 'Nova anotação'}
                </button>

                {noteError ? <p className="px-2 py-1 text-[10px] text-red-500">{noteError}</p> : null}
              </div>
            ) : null}
          </li>

          <li>
            {goalsMenuVisible ? (
              <button
                type="button"
                onClick={handleGoalsMenu}
                aria-expanded={goalsOpen}
                aria-controls="sidebar-goals"
                className={cn(navLinkClass({ isActive: goalsActive }), 'w-full text-left')}
              >
                <Target className="h-4 w-4 shrink-0" />
                Metas
                <span className="ml-auto rounded bg-black/5 px-1.5 py-0.5 text-[10px] tabular-nums text-faint dark:bg-white/10">
                  {goals.length}
                </span>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 shrink-0 text-faint transition-transform',
                    goalsOpen && 'rotate-180',
                  )}
                />
              </button>
            ) : (
              <NavLink to="/goals" onClick={onClose} className={navLinkClass}>
                <Target className="h-4 w-4 shrink-0" />
                Metas
              </NavLink>
            )}

            {goalsMenuVisible && goalsOpen ? (
              <div id="sidebar-goals" className="ml-3 mt-1 space-y-0.5 border-l border-line pl-2">
                {goals.map((goal) => {
                  const meta = GOAL_STATUS_META[goal.status];
                  return (
                    <NavLink
                      key={goal.id}
                      to={`/goals/${goal.id}`}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2 rounded-md px-2 py-1.5 text-[12.5px] transition-colors',
                          isActive
                            ? 'bg-line/50 text-ink'
                            : 'text-muted hover:bg-line/30 hover:text-ink',
                        )
                      }
                      title={goal.title}
                    >
                      <span className={cn('h-2 w-2 shrink-0 rounded-full', meta?.dot ?? 'bg-faint')} />
                      <span className="truncate">{goal.title}</span>
                    </NavLink>
                  );
                })}

                <button
                  type="button"
                  onClick={handleCreateGoal}
                  disabled={creatingGoal}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[12.5px] text-muted transition-colors hover:bg-line/30 hover:text-ink disabled:opacity-60"
                >
                  {creatingGoal ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  {creatingGoal ? 'Criando…' : 'Nova meta'}
                </button>

                {goalError ? <p className="px-2 py-1 text-[10px] text-red-500">{goalError}</p> : null}
              </div>
            ) : null}
          </li>

          <li>
            {fslMenuVisible ? (
              <button
                type="button"
                onClick={handleFslMenu}
                aria-expanded={fslOpen}
                aria-controls="sidebar-fsl"
                className={cn(navLinkClass({ isActive: fslActive }), 'w-full text-left')}
              >
                <Library className="h-4 w-4 shrink-0" />
                FSL
                <span className="ml-auto rounded bg-black/5 px-1.5 py-0.5 text-[10px] tabular-nums text-faint dark:bg-white/10">
                  {fslItems.length}
                </span>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 shrink-0 text-faint transition-transform',
                    fslOpen && 'rotate-180',
                  )}
                />
              </button>
            ) : (
              <NavLink to="/fsl" onClick={onClose} className={navLinkClass}>
                <Library className="h-4 w-4 shrink-0" />
                FSL
              </NavLink>
            )}

            {fslMenuVisible && fslOpen ? (
              <div id="sidebar-fsl" className="ml-3 mt-1 space-y-0.5 border-l border-line pl-2">
                {fslItems.map((item) => {
                  const dot =
                    item.type === 'FILM'
                      ? 'bg-rose-400'
                      : item.type === 'SERIES'
                        ? 'bg-sky-400'
                        : 'bg-emerald-400';
                  return (
                    <NavLink
                      key={item.id}
                      to={`/fsl/${item.id}`}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2 rounded-md px-2 py-1.5 text-[12.5px] transition-colors',
                          isActive
                            ? 'bg-line/50 text-ink'
                            : 'text-muted hover:bg-line/30 hover:text-ink',
                        )
                      }
                      title={item.title}
                    >
                      <span className={cn('h-2 w-2 shrink-0 rounded-full', dot)} />
                      <span className="truncate">{item.title}</span>
                    </NavLink>
                  );
                })}

                <button
                  type="button"
                  onClick={handleCreateFsl}
                  disabled={creatingFsl}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[12.5px] text-muted transition-colors hover:bg-line/30 hover:text-ink disabled:opacity-60"
                >
                  {creatingFsl ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  {creatingFsl ? 'Criando…' : 'Novo item'}
                </button>

                {fslError ? <p className="px-2 py-1 text-[10px] text-red-500">{fslError}</p> : null}
              </div>
            ) : null}
          </li>
        </ul>

        <p className="mb-1 mt-4 px-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-faint">
          Oportunidades
        </p>
      </nav>

      <div className="border-t border-line p-3">
        <ThemeToggle />

        <NavLink
          to="/settings"
          onClick={onClose}
          className={({ isActive }) =>
            cn(
              'mt-0.5 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
              isActive
                ? 'bg-line/50 text-ink'
                : 'text-muted hover:bg-line/40 hover:text-ink',
            )
          }
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-md border border-line bg-canvas/60">
            <Settings className="h-3.5 w-3.5" />
          </span>
          Configurações
        </NavLink>

        <div className="mt-2 flex items-center gap-2.5 rounded-lg border border-line bg-canvas/40 px-2 py-2">
          <Avatar name={user?.name ?? 'Usuário'} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-medium leading-tight text-ink">
              {user?.name ?? 'Usuário'}
            </p>
            <p className="truncate text-[10px] leading-tight text-faint">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="rounded-md p-1.5 text-faint transition-colors hover:bg-red-500/10 hover:text-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40"
            aria-label="Sair"
            title="Sair"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
