import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFslStore } from '../store/fsl';
import type { FslItem, FslType } from '../types';
import { getErrorMessage } from '../lib/utils';
import { toast } from '../store/toast';

export function useFslController() {
  const navigate = useNavigate();
  const items = useFslStore((s) => s.items);
  const loading = useFslStore((s) => s.loading);
  const error = useFslStore((s) => s.error);
  const fetchItems = useFslStore((s) => s.fetchItems);
  const createItem = useFslStore((s) => s.createItem);
  const deleteItem = useFslStore((s) => s.deleteItem);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<FslType | 'ALL'>('ALL');
  const [creating, setCreating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<FslItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => { void fetchItems({ force: true }); }, [fetchItems]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== 'ALL' && item.type !== typeFilter) return false;
      if (!term) return true;
      return `${item.title} ${item.review}`.toLowerCase().includes(term);
    });
  }, [items, search, typeFilter]);

  const handleCreate = useCallback(async () => {
    setCreating(true); setActionError(null);
    try { const item = await createItem({ title: 'Novo item', type: 'FILM', status: 'PLANNED' }); toast.success('Item criado.'); navigate(`/fsl/${item.id}`); }
    catch (e) { const msg = getErrorMessage(e, 'Não foi possível criar o item.'); setActionError(msg); toast.error(msg); }
    finally { setCreating(false); }
  }, [createItem, navigate]);

  const requestDelete = useCallback((item: FslItem) => setPendingDelete(item), []);
  const closeDelete = useCallback(() => { if (!deleting) setPendingDelete(null); }, [deleting]);
  const confirmDelete = useCallback(async () => {
    if (!pendingDelete) return;
    setDeleting(true); setActionError(null);
    try { await deleteItem(pendingDelete.id); setPendingDelete(null); toast.success('Item excluído.'); }
    catch (e) { const msg = getErrorMessage(e, 'Não foi possível excluir o item.'); setActionError(msg); toast.error(msg); }
    finally { setDeleting(false); }
  }, [deleteItem, pendingDelete]);

  return { items, loading, error, filtered, search, setSearch, typeFilter, setTypeFilter, creating, actionError, pendingDelete, deleting, handleCreate, requestDelete, closeDelete, confirmDelete };
}
