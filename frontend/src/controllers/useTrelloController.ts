import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBoardsStore } from '../store/boards';
import type { BoardSummary } from '../types';
import { getErrorMessage } from '../lib/utils';

export function useTrelloController() {
  const navigate = useNavigate();
  const boards = useBoardsStore((s) => s.boards);
  const loading = useBoardsStore((s) => s.loading);
  const error = useBoardsStore((s) => s.error);
  const fetchBoards = useBoardsStore((s) => s.fetchBoards);
  const createBoard = useBoardsStore((s) => s.createBoard);
  const deleteBoard = useBoardsStore((s) => s.deleteBoard);

  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<BoardSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => { void fetchBoards({ force: true }); }, [fetchBoards]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return boards;
    return boards.filter((b) => `${b.title} ${b.description}`.toLowerCase().includes(term));
  }, [boards, search]);

  const handleCreate = useCallback(async () => {
    setCreating(true); setActionError(null);
    try { const board = await createBoard({ title: 'Novo quadro', color: 'indigo' }); navigate(`/trello/${board.id}`); }
    catch (e) { setActionError(getErrorMessage(e, 'Não foi possível criar o quadro.')); }
    finally { setCreating(false); }
  }, [createBoard, navigate]);

  const requestDelete = useCallback((board: BoardSummary) => setPendingDelete(board), []);
  const closeDelete = useCallback(() => { if (!deleting) setPendingDelete(null); }, [deleting]);
  const confirmDelete = useCallback(async () => {
    if (!pendingDelete) return;
    setDeleting(true); setActionError(null);
    try { await deleteBoard(pendingDelete.id); setPendingDelete(null); }
    catch (e) { setActionError(getErrorMessage(e, 'Não foi possível excluir o quadro.')); }
    finally { setDeleting(false); }
  }, [deleteBoard, pendingDelete]);

  return { boards, loading, error, filtered, search, setSearch, creating, actionError, setActionError, pendingDelete, deleting, fetchBoards, handleCreate, requestDelete, closeDelete, confirmDelete };
}
