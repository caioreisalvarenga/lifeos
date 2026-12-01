import { useNavigate } from 'react-router-dom';
import { Book, Clapperboard, Film, Library, Plus, Search, SearchX, Trash2, Tv } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useFslController } from '../controllers/useFslController';
import type { FslStatus, FslType } from '../types';
import { cn } from '../lib/utils';

const TYPE_META: Record<FslType, { label: string; icon: typeof Film }> = { FILM: { label: 'Filme', icon: Film }, SERIES: { label: 'Série', icon: Tv }, BOOK: { label: 'Livro', icon: Book } };
const STATUS_META: Record<FslStatus, { label: string; className: string }> = { PLANNED: { label: 'Planejado', className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' }, IN_PROGRESS: { label: 'Em andamento', className: 'bg-blue-500/10 text-blue-600 dark:text-blue-400' }, DONE: { label: 'Concluído', className: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' } };

export function FslPage() {
  const c = useFslController();
  const navigate = useNavigate();
  return (
    <div className="mx-auto max-w-6xl animate-fade-in px-5 py-8 sm:px-8 lg:py-12">
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-faint"><Library className="h-3.5 w-3.5" />Filmes, séries e livros</div>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em]">FSL</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">Organize o que assistir e ler. Vincule a metas ou anotações, ou deixe solto.</p>
        </div>
        <Button onClick={c.handleCreate} loading={c.creating}>{!c.creating ? <Plus className="h-4 w-4" /> : null}Novo item</Button>
      </header>
      {c.actionError ? <div className="mt-5 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-xs text-red-600 dark:text-red-400">{c.actionError}</div> : null}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs"><Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" /><input type="search" value={c.search} onChange={(e) => c.setSearch(e.target.value)} placeholder="Buscar..." className="field h-9 py-0 pl-9 text-xs" aria-label="Buscar FSL" /></div>
          <div className="flex gap-1">{(['ALL','FILM','SERIES','BOOK'] as const).map((t) => <button key={t} type="button" onClick={() => c.setTypeFilter(t)} className={cn('rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors', c.typeFilter === t ? 'bg-line/60 text-ink' : 'text-muted hover:bg-line/30 hover:text-ink')}>{t === 'ALL' ? 'Todos' : TYPE_META[t].label}</button>)}</div>
        </div>
        <p className="text-[11px] text-faint">{c.filtered.length} {c.filtered.length === 1 ? 'item' : 'itens'}</p>
      </div>
      {c.error ? <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">{c.error}</div> : null}
      <section className="mt-6">
        {c.loading && c.items.length === 0 ? <div className="space-y-3">{[0,1,2,3].map((i) => <div key={i} className="h-32 animate-pulse rounded-xl border border-line bg-surface" />)}</div>
        : c.filtered.length > 0 ? <div className="space-y-3">{c.filtered.map((item) => { const typeMeta = TYPE_META[item.type]; const statusMeta = STATUS_META[item.status]; const Icon = typeMeta.icon; return (
          <div key={item.id} className="group relative rounded-xl border border-line bg-surface transition-colors hover:bg-elevated">
            <a href={`/fsl/${item.id}`} onClick={(e) => { e.preventDefault(); navigate(`/fsl/${item.id}`); }} onKeyDown={(e) => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); c.requestDelete(item); } }} className="flex w-full items-start gap-4 p-4 pr-12 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-inset rounded-xl">
              {item.coverUrl ? <img key={item.coverUrl} src={item.coverUrl} alt={`Capa de ${item.title}`} className="h-24 w-16 shrink-0 rounded-md border border-line object-cover bg-canvas" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} /> : <span className="mt-0.5 flex h-24 w-16 shrink-0 items-center justify-center rounded-md border border-line bg-canvas text-muted"><Icon className="h-5 w-5" /></span>}
              <div className="min-w-0 flex-1 py-0.5">
                <div className="flex flex-wrap items-center gap-2"><h3 className="truncate text-sm font-semibold text-ink">{item.title}</h3><span className="rounded bg-black/5 px-1.5 py-0.5 text-[10px] font-medium text-muted dark:bg-white/10">{typeMeta.label}</span><span className={cn('rounded px-1.5 py-0.5 text-[10px] font-medium', statusMeta.className)}>{statusMeta.label}</span>{item.rating !== null ? <span className="text-[10px] text-faint">★ {item.rating}/10</span> : null}</div>
                <p className="mt-1 text-[11px] text-faint">{item.goal ? `Meta: ${item.goal.title}` : item.note ? `Anotação: ${item.note.title}` : 'Solto'}</p>
                {item.review ? <p className="mt-2 line-clamp-2 text-xs text-muted">{item.review}</p> : null}
              </div>
            </a>
            <button type="button" onClick={() => c.requestDelete(item)} className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-md text-faint opacity-100 transition-colors hover:bg-red-500/10 hover:text-red-500 sm:opacity-0 sm:group-hover:opacity-100" aria-label={`Excluir ${item.title}`} title="Excluir"><Trash2 className="h-4 w-4" /></button>
          </div>); })}</div>
        : c.items.length === 0 ? <EmptyState icon={Clapperboard} title="Nenhum item ainda" description="Adicione filmes, séries ou livros que você quer assistir ou ler." action={<Button size="sm" onClick={c.handleCreate} loading={c.creating}><Plus className="h-3.5 w-3.5" />Criar primeiro item</Button>} className="py-16" />
        : <EmptyState icon={SearchX} title="Nenhum item encontrado" description={`Não encontramos nada com “${c.search}”.`} action={<Button size="sm" variant="secondary" onClick={() => c.setSearch('')}>Limpar busca</Button>} className="py-16" />}
      </section>
      <ConfirmDialog open={!!c.pendingDelete} title="Excluir item" description={c.pendingDelete ? `Excluir “${c.pendingDelete.title}”?` : 'Excluir este item?'} confirmLabel="Excluir item" danger loading={c.deleting} onConfirm={c.confirmDelete} onClose={c.closeDelete} />
    </div>
  );
}
