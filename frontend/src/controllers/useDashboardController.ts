import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGoalsStore } from '../store/goals';
import { useNotesStore } from '../store/notes';
import { usePagesStore } from '../store/pages';
import { getErrorMessage } from '../lib/utils';

export function useDashboardController() {
  const navigate = useNavigate();
  const pages = usePagesStore((s) => s.pages);
  const pagesLoading = usePagesStore((s) => s.loading);
  const pagesLoaded = usePagesStore((s) => s.loaded);
  const pagesError = usePagesStore((s) => s.error);
  const fetchPages = usePagesStore((s) => s.fetchPages);
  const createPage = usePagesStore((s) => s.createPage);

  const notes = useNotesStore((s) => s.notes);
  const notesLoading = useNotesStore((s) => s.loading);
  const notesLoaded = useNotesStore((s) => s.loaded);
  const notesError = useNotesStore((s) => s.error);
  const fetchNotes = useNotesStore((s) => s.fetchNotes);
  const createNote = useNotesStore((s) => s.createNote);

  const goals = useGoalsStore((s) => s.goals);
  const goalsLoading = useGoalsStore((s) => s.loading);
  const goalsLoaded = useGoalsStore((s) => s.loaded);
  const goalsError = useGoalsStore((s) => s.error);
  const fetchGoals = useGoalsStore((s) => s.fetchGoals);

  const [actionError, setActionError] = useState<string | null>(null);
  const [creatingPage, setCreatingPage] = useState(false);
  const [creatingNote, setCreatingNote] = useState(false);

  useEffect(() => { void fetchPages(); void fetchNotes(); void fetchGoals(); }, [fetchPages, fetchNotes, fetchGoals]);

  const handleNewPage = useCallback(async () => {
    setCreatingPage(true); setActionError(null);
    try { const page = await createPage(); navigate(`/pages/${page.id}`); }
    catch (e) { setActionError(getErrorMessage(e, 'Não foi possível criar a página.')); }
    finally { setCreatingPage(false); }
  }, [createPage, navigate]);

  const handleNewNote = useCallback(async () => {
    setCreatingNote(true); setActionError(null);
    try { const note = await createNote(); navigate(`/notes/${note.id}`); }
    catch (e) { setActionError(getErrorMessage(e, 'Não foi possível criar a anotação.')); }
    finally { setCreatingNote(false); }
  }, [createNote, navigate]);

  return {
    pages, pagesLoading: pagesLoading && !pagesLoaded, pagesError, fetchPages, handleNewPage, creatingPage,
    notes, notesLoading: notesLoading && !notesLoaded, notesError, fetchNotes, handleNewNote, creatingNote,
    goals, goalsLoading: goalsLoading && !goalsLoaded, goalsError,
    actionError, setActionError,
  };
}
