import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CircleAlert, Kanban, Plus, Search, SearchX, Trash2 } from 'lucide-react';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { BOARD_COLOR_META, cn, getErrorMessage, timeAgo } from '../lib/utils';
import { useBoardsStore } from '../store/boards';
import type { BoardSummary } from '../types';

export function TrelloPage() {
  const navigate = useNavigate();
  const boards = useBoardsStore((state) => state.boards);
  const loading = useBoardsStore((state) => state.loading);
  const error = useBoardsStore((state) => state.error);
  const fetchBoards = useBoardsStore((state) => state.fetchBoards);
  const createBoard = useBoardsStore((state) => state.createBoard);
  const deleteBoard = useBoardsStore((state) => state.deleteBoard);

  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<BoardSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    void fetchBoards({ force: true });
  }, [fetchBoards]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return boards;
    return boards.filter((board) =>
      `${board.title} ${board.description}`.toLowerCase().includes(term),
    );
  }, [boards, search]);

  async function handleCreate() {
    setCreating(true);
    setActionError(null);
    try {
      const board = await createBoard({ title: 'Novo quadro', color: 'indigo' });
      navigate(`/trello/${board.id}`);
    } catch (createError) {
      setActionError(getErrorMessage(createError, 'Não foi possível criar o quadro.'));
    } finally {
      setCreating(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    setActionError(null);
    try {
      await deleteBoard(pendingDelete.id);
      setPendingDelete(null);
    } catch (deleteError) {
      setActionError(getErrorMessage(deleteError, 'Não foi possível excluir o quadro.'));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl animate-fade-in px-5 py-8 sm:px-8 lg:py-12">
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-faint">
            <Kanban className="h-3.5 w-3.5" />
            Quadros visuais
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em]">Trello</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Organize tarefas e projetos em quadros com listas e cartões, no estilo kanban.
          </p>
        </div>
        <Button onClick={handleCreate} loading={creating} className="self-start sm:self-auto">
          {!creating ? <Plus className="h-4 w-4" /> : null}
          Novo quadro
        </Button>
      </header>

      {actionError ? (
        <div className="mt-5 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-xs text-red-600 dark:text-red-400">
          <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p className="flex-1">{actionError}</p>
          <button type="button" onClick={() => setActionError(null)} className="text-[11px] font-medium underline">fechar</button>
        </div>
      ) : null}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar quadros…"
            className="field h-9 py-0 pl-9 text-xs"
            aria-label="Buscar quadros"
          />
        </div>
        <p className="text-[11px] text-faint">
          {filtered.length} {filtered.length === 1 ? 'quadro' : 'quadros'}
          {search ? ' encontrados' : ' no total'}
        </p>
      </div>

      {error ? (
        <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
          {error}
          <button type="button" onClick={() => void fetchBoards({ force: true })} className="ml-2 font-medium underline">
            Tentar novamente
          </button>
        </div>
      ) : null}

      <section className="mt-6">
        {loading && boards.length === 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="h-[168px] animate-pulse rounded-xl border border-line bg-surface" />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((board) => {
              const color = BOARD_COLOR_META[board.color] ?? BOARD_COLOR_META.indigo;
              return (
                <article
                  key={board.id}
                  className="group relative overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-faint/40"
                >
                  <Link to={`/trello/${board.id}`} className="block p-5">
                    <div className={cn('mb-4 h-2 w-16 rounded-full bg-gradient-to-r', color.card)} />
                    <div className="flex items-start gap-3">
                      <span className={cn('mt-1 h-2.5 w-2.5 shrink-0 rounded-full', color.dot)} />
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate text-sm font-semibold text-ink">{board.title}</h2>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                          {board.description || 'Sem descrição'}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center gap-3 text-[11px] text-faint">
                      <span>{board.listsCount} {board.listsCount === 1 ? 'lista' : 'listas'}</span>
                      <span>{board.cardsCount} {board.cardsCount === 1 ? 'cartão' : 'cartões'}</span>
                      <span className="ml-auto">{timeAgo(board.updatedAt)}</span>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setPendingDelete(board)}
                    className="absolute right-3 top-3 rounded-md p-1.5 text-faint opacity-0 transition-all hover:bg-red-500/10 hover:text-red-500 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40"
                    aria-label={`Excluir quadro ${board.title}`}
                    title="Excluir quadro"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </article>
              );
            })}
          </div>
        ) : boards.length === 0 ? (
          <EmptyState
            icon={Kanban}
            title="Nenhum quadro ainda"
            description="Crie seu primeiro quadro Trello para organizar tarefas em listas e cartões."
            action={
              <Button size="sm" onClick={handleCreate} loading={creating}>
                {!creating ? <Plus className="h-3.5 w-3.5" /> : null}
                Criar primeiro quadro
              </Button>
            }
            className="py-16"
          />
        ) : (
          <EmptyState
            icon={SearchX}
            title="Nenhum quadro encontrado"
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
        title="Excluir quadro"
        description={pendingDelete ? `Excluir “${pendingDelete.title}”? Todas as listas e cartões serão removidos.` : 'Excluir este quadro?'}
        confirmLabel="Excluir quadro"
        danger
        loading={deleting}
        onConfirm={confirmDelete}
        onClose={() => { if (!deleting) setPendingDelete(null); }}
      />
    </div>
  );
}
