import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { ChevronRight, CircleAlert, Cloud, Library, Loader2, Trash2, Wand2 } from 'lucide-react';
import { fslService } from '../services/fsl';
import { useFslStore } from '../store/fsl';
import { useGoalsStore } from '../store/goals';
import { useNotesStore } from '../store/notes';
import type { FslInput, FslItem, FslStatus, FslType } from '../types';
import { cn, formatDate, getErrorMessage, timeAgo } from '../lib/utils';
import { Button } from '../components/Button';
import { SaveIndicator, type SaveState } from '../components/SaveIndicator';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { toast } from '../store/toast';

const TYPE_OPTIONS: { value: FslType; label: string }[] = [
  { value: 'FILM', label: 'Filme' },
  { value: 'SERIES', label: 'Série' },
  { value: 'BOOK', label: 'Livro' },
];

const STATUS_OPTIONS: { value: FslStatus; label: string }[] = [
  { value: 'PLANNED', label: 'Planejado' },
  { value: 'IN_PROGRESS', label: 'Em andamento' },
  { value: 'DONE', label: 'Concluído' },
];

export function FslEditorPage() {
  const { itemId } = useParams<{ itemId: string }>();
  const navigate = useNavigate();

  const upsertItem = useFslStore((s) => s.upsertItem);
  const removeItem = useFslStore((s) => s.removeItem);
  const goals = useGoalsStore((s) => s.goals);
  const fetchGoals = useGoalsStore((s) => s.fetchGoals);
  const notes = useNotesStore((s) => s.notes);
  const fetchNotes = useNotesStore((s) => s.fetchNotes);

  const [item, setItem] = useState<FslItem | null>(null);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<FslType>('FILM');
  const [status, setStatus] = useState<FslStatus>('PLANNED');
  const [review, setReview] = useState('');
  const [rating, setRating] = useState<number | ''>('');
  const [goalId, setGoalId] = useState('');
  const [noteId, setNoteId] = useState('');

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const pendingRef = useRef<FslInput>({});
  const timerRef = useRef<number | null>(null);

  const flush = useCallback(async (id: string) => {
    const patch = pendingRef.current;
    pendingRef.current = {};
    if (Object.keys(patch).length === 0) return;
    setSaveState('saving');
    try {
      const updated = await fslService.update(id, patch);
      setItem(updated);
      upsertItem(updated);
      setSaveState('saved');
    } catch {
      setSaveState('error');
    }
  }, [upsertItem]);

  const scheduleSave = useCallback((patch: FslInput) => {
    if (!itemId) return;
    pendingRef.current = { ...pendingRef.current, ...patch };
    setSaveState('saving');
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => { timerRef.current = null; void flush(itemId); }, 750);
  }, [itemId, flush]);

  const loadItem = useCallback(async (id: string) => {
    setLoading(true); setNotFound(false); setLoadError(null); setSaveState('idle');
    try {
      const data = await fslService.get(id);
      setItem(data);
      setTitle(data.title);
      setType(data.type);
      setStatus(data.status);
      setReview(data.review ?? '');
      setRating(data.rating ?? '');
      setGoalId(data.goalId ?? '');
      setNoteId(data.noteId ?? '');
      upsertItem(data);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 404) setNotFound(true);
      else setLoadError(getErrorMessage(err, 'Não foi possível carregar o item.'));
    } finally {
      setLoading(false);
    }
  }, [upsertItem]);

  useEffect(() => { void fetchGoals(); void fetchNotes(); }, [fetchGoals, fetchNotes]);

  useEffect(() => {
    if (!itemId) { setLoading(false); setNotFound(true); return; }
    pendingRef.current = {};
    if (timerRef.current) { window.clearTimeout(timerRef.current); timerRef.current = null; }
    void loadItem(itemId);
  }, [itemId, loadItem]);

  useEffect(() => () => {
    if (timerRef.current) { window.clearTimeout(timerRef.current); timerRef.current = null; }
    if (itemId && Object.keys(pendingRef.current).length > 0) {
      const patch = pendingRef.current;
      pendingRef.current = {};
      void fslService.update(itemId, patch).then(upsertItem).catch(() => undefined);
    }
  }, [itemId, upsertItem]);

  function handleTitleBlur() {
    const finalTitle = title.trim() || 'Novo item';
    setTitle(finalTitle);
    scheduleSave({ title: finalTitle });
  }

  function handleAutoFormat() {
    const nextTitle = (title || 'Novo item').replace(/\s+/g, ' ').trim();
    const nextReview = review.replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    setTitle(nextTitle.charAt(0).toUpperCase() + nextTitle.slice(1));
    setReview(nextReview);
    scheduleSave({ title: nextTitle.charAt(0).toUpperCase() + nextTitle.slice(1), review: nextReview });
  }

  async function handleDelete() {
    if (!itemId || !item) return;
    setDeleting(true);
    try {
      pendingRef.current = {};
      if (timerRef.current) { window.clearTimeout(timerRef.current); timerRef.current = null; }
      await fslService.remove(itemId);
      removeItem(itemId);
      toast.success('Item excluído.');
      navigate('/fsl', { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Não foi possível excluir o item.');
      setActionError(msg);
      toast.error(msg);
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  if (loading) {
    return <div className="mx-auto max-w-4xl px-5 py-8 sm:px-8 lg:py-12"><div className="h-10 w-72 animate-pulse rounded-lg bg-line" /></div>;
  }
  if (loadError) {
    return (
      <div className="flex min-h-[70dvh] flex-col items-center justify-center px-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10 text-red-500"><CircleAlert className="h-5 w-5" /></div>
        <h1 className="mt-5 text-xl font-semibold">Não foi possível abrir o item</h1>
        <p className="mt-2 text-sm text-muted">{loadError}</p>
        <Button className="mt-6" onClick={() => itemId && void loadItem(itemId)}>Tentar novamente</Button>
      </div>
    );
  }
  if (notFound || !item) {
    return (
      <div className="flex min-h-[70dvh] flex-col items-center justify-center px-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface text-muted"><Cloud className="h-5 w-5" /></div>
        <h1 className="mt-5 text-xl font-semibold">Item não encontrado</h1>
        <Link to="/fsl" className="mt-6"><Button>Voltar para FSL</Button></Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl animate-fade-in px-5 py-6 sm:px-8 lg:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex min-w-0 items-center gap-1.5 text-[11px] text-faint" aria-label="Breadcrumb">
          <Link to="/fsl" className="transition-colors hover:text-ink">FSL</Link>
          <ChevronRight className="h-3 w-3 shrink-0" />
          <span className="max-w-[240px] truncate text-muted">{title || item.title}</span>
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleAutoFormat} className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-elevated px-3 text-sm font-medium text-ink hover:bg-surface">
            <Wand2 className="h-4 w-4" /> Formatar
          </button>
          <SaveIndicator state={saveState} />
          <span className="h-3 w-px bg-line" />
          <button type="button" onClick={() => setConfirmDelete(true)} disabled={deleting} className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[11px] font-medium text-faint hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50">
            {deleting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />} Excluir
          </button>
        </div>
      </div>

      {actionError ? (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-xs text-red-600 dark:text-red-400">
          <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p className="flex-1">{actionError}</p>
        </div>
      ) : null}

      <div className="mt-7 flex items-start gap-4 sm:gap-5">
        {item.coverUrl ? (
          <img
            key={item.coverUrl}
            src={item.coverUrl}
            alt={`Capa de ${item.title}`}
            className="h-40 w-[6.75rem] shrink-0 rounded-lg border border-line object-cover bg-canvas shadow-sm sm:h-48 sm:w-32"
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
          />
        ) : (
          <div className="flex h-40 w-[6.75rem] shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-accent sm:h-48 sm:w-32">
            <Library className="h-8 w-8" />
          </div>
        )}
        <div className="min-w-0 flex-1 pt-1">
          <input
            value={title}
            onChange={(e) => { setTitle(e.target.value); if (e.target.value.trim()) scheduleSave({ title: e.target.value }); }}
            onBlur={handleTitleBlur}
            placeholder="Novo item"
            aria-label="Título"
            maxLength={200}
            className="w-full bg-transparent text-[1.8rem] font-semibold leading-tight tracking-[-0.04em] text-ink placeholder:text-faint focus:outline-none sm:text-[2.3rem]"
          />
          <p className="mt-1.5 text-[11px] text-faint">Criado em {formatDate(item.createdAt)} · editado {timeAgo(item.updatedAt)}</p>
          <p className="mt-2 text-[11px] text-faint">A capa é buscada automaticamente na internet pelo título e tipo.</p>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-3xl space-y-6">
        <section className="rounded-xl border border-line bg-surface p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="fsl-type" className="field-label">Tipo</label>
              <select id="fsl-type" className="field" value={type} onChange={(e) => { const v = e.target.value as FslType; setType(v); scheduleSave({ type: v }); }}>
                {TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="fsl-status" className="field-label">Status</label>
              <select id="fsl-status" className="field" value={status} onChange={(e) => { const v = e.target.value as FslStatus; setStatus(v); scheduleSave({ status: v }); }}>
                {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="fsl-rating" className="field-label">Nota (0-10)</label>
              <input id="fsl-rating" type="number" min={0} max={10} className="field" value={rating}
                onChange={(e) => {
                  const val = e.target.value === '' ? '' : Math.min(10, Math.max(0, Number(e.target.value)));
                  setRating(val);
                  scheduleSave({ rating: val === '' ? null : val });
                }} />
            </div>
            <div>
              <label htmlFor="fsl-link" className="field-label">Vínculo</label>
              <select
                id="fsl-link"
                className="field"
                value={goalId ? `goal:${goalId}` : noteId ? `note:${noteId}` : ''}
                onChange={(e) => {
                  const v = e.target.value;
                  if (!v) { setGoalId(''); setNoteId(''); scheduleSave({ goalId: null, noteId: null }); return; }
                  const [kind, id] = v.split(':');
                  if (kind === 'goal') { setGoalId(id); setNoteId(''); scheduleSave({ goalId: id, noteId: null }); }
                  if (kind === 'note') { setNoteId(id); setGoalId(''); scheduleSave({ noteId: id, goalId: null }); }
                }}
              >
                <option value="">Solto</option>
                <optgroup label="Metas">
                  {goals.map((g) => <option key={g.id} value={`goal:${g.id}`}>{g.title}</option>)}
                </optgroup>
                <optgroup label="Anotações">
                  {notes.map((n) => <option key={n.id} value={`note:${n.id}`}>{n.title}</option>)}
                </optgroup>
              </select>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-surface p-5">
          <label htmlFor="fsl-review" className="field-label">Notas / review</label>
          <textarea
            id="fsl-review"
            value={review}
            onChange={(e) => { setReview(e.target.value); scheduleSave({ review: e.target.value }); }}
            className="field min-h-[220px] resize-y"
            placeholder="O que achou, por que quer ver/ler, próximos passos..."
            maxLength={20000}
          />
        </section>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Excluir item"
        description={`Excluir “${item.title}”?`}
        confirmLabel="Excluir item"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => { if (!deleting) setConfirmDelete(false); }}
      />
    </div>
  );
}
