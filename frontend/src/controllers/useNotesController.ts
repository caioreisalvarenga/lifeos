import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotesStore } from '../store/notes';
import { usePagesStore } from '../store/pages';
import type { Note } from '../types';
import { getErrorMessage } from '../lib/utils';
import { toast } from '../store/toast';
import { exportNotesCsv, exportNotesPdf, parseNotesCsv, parseSingleNoteFromText, readImportFile } from '../lib/exportImport';

export function useNotesController() {
  const navigate = useNavigate();
  const notes = useNotesStore((s) => s.notes);
  const loading = useNotesStore((s) => s.loading);
  const error = useNotesStore((s) => s.error);
  const fetchNotes = useNotesStore((s) => s.fetchNotes);
  const createNote = useNotesStore((s) => s.createNote);
  const deleteNote = useNotesStore((s) => s.deleteNote);
  const pages = usePagesStore((s) => s.pages);
  const fetchPages = usePagesStore((s) => s.fetchPages);

  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Note | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => { void fetchNotes({ force: true }); void fetchPages(); }, [fetchNotes, fetchPages]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return notes;
    return notes.filter((note) => `${note.title} ${note.content} ${note.page?.title ?? ''}`.toLowerCase().includes(term));
  }, [notes, search]);

  const handleCreate = useCallback(async () => {
    setCreating(true); setActionError(null);
    try { const note = await createNote(); toast.success('Anotação criada.'); navigate(`/notes/${note.id}`); }
    catch (e) { const msg = getErrorMessage(e, 'Não foi possível criar a anotação.'); setActionError(msg); toast.error(msg); }
    finally { setCreating(false); }
  }, [createNote, navigate]);

  const requestDelete = useCallback((note: Note) => setPendingDelete(note), []);
  const closeDelete = useCallback(() => { if (!deleting) setPendingDelete(null); }, [deleting]);

  const confirmDelete = useCallback(async () => {
    if (!pendingDelete) return;
    setDeleting(true); setActionError(null);
    try { await deleteNote(pendingDelete.id); setPendingDelete(null); toast.success('Anotação excluída.'); }
    catch (e) { const msg = getErrorMessage(e, 'Não foi possível excluir a anotação.'); setActionError(msg); toast.error(msg); }
    finally { setDeleting(false); }
  }, [deleteNote, pendingDelete]);

  const handleImport = useCallback(async (file: File) => {
    setActionError(null); setActionSuccess(null);
    try {
      const { kind, text } = await readImportFile(file);
      const imported = kind === 'pdf' ? [parseSingleNoteFromText(text, file.name)] : parseNotesCsv(text);
      if (imported.length === 0) { setActionError('Nenhuma anotação válida encontrada no arquivo. Verifique se o CSV tem a coluna "Titulo" ou "Conteudo".'); return; }
      const byTitle = new Map(pages.map((p) => [p.title.toLowerCase(), p.id]));
      let importedCount = 0; let failedCount = 0;
      for (const item of imported) {
        try {
          const pageId = item.pageTitle ? byTitle.get(item.pageTitle.toLowerCase()) ?? null : null;
          await createNote({ title: item.title, content: item.content, color: item.color, pinned: item.pinned, pageId });
          importedCount++;
        } catch { failedCount++; }
      }
      await fetchNotes({ force: true });
      if (importedCount > 0) { const msg = `${importedCount} ${importedCount === 1 ? 'anotação importada' : 'anotações importadas'} com sucesso${failedCount ? ` (${failedCount} falha${failedCount === 1 ? '' : 's'})` : ''}.`; setActionSuccess(msg); toast.success(msg); }
      if (failedCount > 0 && importedCount === 0) { const msg = 'Não foi possível importar as anotações do arquivo.'; setActionError(msg); toast.error(msg); }
      else if (failedCount > 0) { const msg = `${failedCount} ${failedCount === 1 ? 'anotação não pôde ser importada' : 'anotações não puderam ser importadas'}.`; setActionError(msg); toast.error(msg); }
    } catch (e) { const msg = getErrorMessage(e, 'Não foi possível importar o arquivo.'); setActionError(msg); toast.error(msg); }
  }, [createNote, fetchNotes, pages]);

  return { notes, loading, error, filtered, search, setSearch, creating, actionError, actionSuccess, pendingDelete, deleting, setActionError, setActionSuccess, fetchNotes, handleCreate, requestDelete, confirmDelete, closeDelete, handleImport, exportCsv: () => exportNotesCsv(notes), exportPdf: () => exportNotesPdf(notes) };
}
