import { useNavigate } from 'react-router-dom';
import { Book, Clapperboard, Film, Library, Plus, Search, SearchX, Trash2, Tv } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useFslController } from '../controllers/useFslController';
import { useI18n } from '../i18n';
import type { FslStatus, FslType } from '../types';
import { cn } from '../lib/utils';

export function FslPage() {
  const c = useFslController();
  const navigate = useNavigate();
  const { t } = useI18n();

  const typeMeta: Record<FslType, { label: string; icon: typeof Film }> = {
    FILM: { label: t('fsl.film'), icon: Film },
    SERIES: { label: t('fsl.series'), icon: Tv },
    BOOK: { label: t('fsl.book'), icon: Book },
  };
  const statusMeta: Record<FslStatus, { label: string; className: string }> = {
    PLANNED: { label: t('fsl.planned'), className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
    IN_PROGRESS: { label: t('fsl.inProgress'), className: 'bg-blue-500/10 text-blue-600 dark:text-blue-400' },
    DONE: { label: t('fsl.done'), className: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
  };

  return (
    <div className="mx-auto max-w-6xl animate-fade-in px-5 py-8 sm:px-8 lg:py-12">
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-faint"><Library className="h-3.5 w-3.5" />{t('fsl.tagline')}</div>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em]">{t('fsl.title')}</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">{t('fsl.subtitle')}</p>
        </div>
        <Button onClick={c.handleCreate} loading={c.creating}>{!c.creating ? <Plus className="h-4 w-4" /> : null}{t('fsl.newItem')}</Button>
      </header>
      {c.actionError ? <div className="mt-5 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-xs text-red-600 dark:text-red-400">{c.actionError}</div> : null}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs"><Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" /><input type="search" value={c.search} onChange={(e) => c.setSearch(e.target.value)} placeholder={t('fsl.searchPlaceholder')} className="field h-9 py-0 pl-9 text-xs" aria-label={t('fsl.searchLabel')} /></div>
          <div className="flex gap-1">{(['ALL','FILM','SERIES','BOOK'] as const).map((type) => <button key={type} type="button" onClick={() => c.setTypeFilter(type)} className={cn('rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors', c.typeFilter === type ? 'bg-line/60 text-ink' : 'text-muted hover:bg-line/30 hover:text-ink')}>{type === 'ALL' ? t('fsl.allTypes') : typeMeta[type].label}</button>)}</div>
        </div>
        <p className="text-[11px] text-faint">{c.filtered.length} {c.filtered.length === 1 ? t('fsl.countItem') : t('fsl.countItems')}</p>
      </div>
      {c.error ? <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">{c.error}</div> : null}
      <section className="mt-6">
        {c.loading && c.items.length === 0 ? <div className="space-y-3">{[0,1,2,3].map((i) => <div key={i} className="h-32 animate-pulse rounded-xl border border-line bg-surface" />)}</div>
        : c.filtered.length > 0 ? <div className="space-y-3">{c.filtered.map((item) => { const tm = typeMeta[item.type]; const sm = statusMeta[item.status]; const Icon = tm.icon; return (
          <div key={item.id} className="group relative rounded-xl border border-line bg-surface transition-colors hover:bg-elevated">
            <a href={`/fsl/${item.id}`} onClick={(e) => { e.preventDefault(); navigate(`/fsl/${item.id}`); }} onKeyDown={(e) => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); c.requestDelete(item); } }} className="flex w-full items-start gap-4 p-4 pr-12 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-inset rounded-xl">
              {item.coverUrl ? <img key={item.coverUrl} src={item.coverUrl} alt={`${t('fslEditor.coverUrl')}: ${item.title}`} className="h-24 w-16 shrink-0 rounded-md border border-line object-cover bg-canvas" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} /> : <span className="mt-0.5 flex h-24 w-16 shrink-0 items-center justify-center rounded-md border border-line bg-canvas text-muted"><Icon className="h-5 w-5" /></span>}
              <div className="min-w-0 flex-1 py-0.5">
                <div className="flex flex-wrap items-center gap-2"><h3 className="truncate text-sm font-semibold text-ink">{item.title}</h3><span className="rounded bg-black/5 px-1.5 py-0.5 text-[10px] font-medium text-muted dark:bg-white/10">{tm.label}</span><span className={cn('rounded px-1.5 py-0.5 text-[10px] font-medium', sm.className)}>{sm.label}</span>{item.rating !== null ? <span className="text-[10px] text-faint">★ {item.rating}/10</span> : null}</div>
                <p className="mt-1 text-[11px] text-faint">{item.goal ? `${t('fslEditor.linkedGoal')}: ${item.goal.title}` : item.note ? `${t('fslEditor.linkedNote')}: ${item.note.title}` : '—'}</p>
                {item.review ? <p className="mt-2 line-clamp-2 text-xs text-muted">{item.review}</p> : null}
              </div>
            </a>
            <button type="button" onClick={() => c.requestDelete(item)} className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-md text-faint opacity-100 transition-colors hover:bg-red-500/10 hover:text-red-500 sm:opacity-0 sm:group-hover:opacity-100" aria-label={`${t('common.delete')} ${item.title}`} title={t('common.delete')}><Trash2 className="h-4 w-4" /></button>
          </div>); })}</div>
        : c.items.length === 0 ? <EmptyState icon={Clapperboard} title={t('fsl.emptyTitle')} description={t('fsl.emptyDesc')} action={<Button size="sm" onClick={c.handleCreate} loading={c.creating}><Plus className="h-3.5 w-3.5" />{t('fsl.emptyAction')}</Button>} className="py-16" />
        : <EmptyState icon={SearchX} title={t('fsl.noResultsTitle')} description={t('fsl.noResultsDesc', { search: c.search })} action={<Button size="sm" variant="secondary" onClick={() => c.setSearch('')}>{t('common.clearSearch')}</Button>} className="py-16" />}
      </section>
      <ConfirmDialog open={!!c.pendingDelete} title={t('fsl.deleteTitle')} description={c.pendingDelete ? t('fsl.deleteDesc', { title: c.pendingDelete.title }) : t('fsl.deleteTitle')} confirmLabel={t('fsl.deleteConfirm')} danger loading={c.deleting} onConfirm={c.confirmDelete} onClose={c.closeDelete} />
    </div>
  );
}
