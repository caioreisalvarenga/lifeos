import { Link } from 'react-router-dom';
import { CircleAlert, Kanban, Plus, Search, SearchX, Trash2 } from 'lucide-react';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { BOARD_COLOR_META, cn, timeAgo } from '../lib/utils';
import { useTrelloController } from '../controllers/useTrelloController';
import { useI18n } from '../i18n';

export function TrelloPage() {
  const c = useTrelloController();
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-6xl animate-fade-in px-5 py-8 sm:px-8 lg:py-12">
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-faint"><Kanban className="h-3.5 w-3.5" />{t('trello.tagline')}</div>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em]">{t('trello.title')}</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">{t('trello.subtitle')}</p>
        </div>
        <Button onClick={c.handleCreate} loading={c.creating} className="self-start sm:self-auto">{!c.creating ? <Plus className="h-4 w-4" /> : null}{t('trello.newBoard')}</Button>
      </header>
      {c.actionError ? <div className="mt-5 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-xs text-red-600 dark:text-red-400"><CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /><p className="flex-1">{c.actionError}</p><button type="button" onClick={() => c.setActionError(null)} className="text-[11px] font-medium underline">{t('common.close')}</button></div> : null}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs"><Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" /><input type="search" value={c.search} onChange={(e) => c.setSearch(e.target.value)} placeholder={t('trello.searchPlaceholder')} className="field h-9 py-0 pl-9 text-xs" aria-label={t('trello.searchLabel')} /></div>
        <p className="text-[11px] text-faint">{c.filtered.length} {c.filtered.length === 1 ? t('trello.countBoard') : t('trello.countBoards')}{c.search ? ` ${t('trello.found')}` : ` ${t('trello.total')}`}</p>
      </div>
      {c.error ? <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">{c.error}<button type="button" onClick={() => void c.fetchBoards({ force: true })} className="ml-2 font-medium underline">{t('common.tryAgain')}</button></div> : null}
      <section className="mt-6">
        {c.loading && c.boards.length === 0 ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0,1,2,3,4,5].map((i) => <div key={i} className="h-[168px] animate-pulse rounded-xl border border-line bg-surface" />)}</div>
        : c.filtered.length > 0 ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{c.filtered.map((board) => { const color = BOARD_COLOR_META[board.color] ?? BOARD_COLOR_META.indigo; return (
          <article key={board.id} className="group relative overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-faint/40">
            <Link to={`/trello/${board.id}`} className="block p-5">
              <div className={cn('mb-4 h-2 w-16 rounded-full bg-gradient-to-r', color.card)} />
              <div className="flex items-start gap-3"><span className={cn('mt-1 h-2.5 w-2.5 shrink-0 rounded-full', color.dot)} /><div className="min-w-0 flex-1"><h2 className="truncate text-sm font-semibold text-ink">{board.title}</h2><p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{board.description || t('common.noDescription')}</p></div></div>
              <div className="mt-4 flex items-center gap-3 text-[11px] text-faint"><span>{board.listsCount} {board.listsCount === 1 ? t('trello.list') : t('trello.lists')}</span><span>{board.cardsCount} {board.cardsCount === 1 ? t('trello.card') : t('trello.cards')}</span><span className="ml-auto">{timeAgo(board.updatedAt)}</span></div>
            </Link>
            <button type="button" onClick={() => c.requestDelete(board)} className="absolute right-3 top-3 rounded-md p-1.5 text-faint opacity-0 transition-all hover:bg-red-500/10 hover:text-red-500 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40" aria-label={`${t('common.delete')} ${board.title}`} title={t('common.delete')}><Trash2 className="h-3.5 w-3.5" /></button>
          </article>); })}</div>
        : c.boards.length === 0 ? <EmptyState icon={Kanban} title={t('trello.emptyTitle')} description={t('trello.emptyDesc')} action={<Button size="sm" onClick={c.handleCreate} loading={c.creating}>{!c.creating ? <Plus className="h-3.5 w-3.5" /> : null}{t('trello.emptyAction')}</Button>} className="py-16" />
        : <EmptyState icon={SearchX} title={t('trello.noResultsTitle')} description={t('trello.noResultsDesc', { search: c.search })} action={<Button size="sm" variant="secondary" onClick={() => c.setSearch('')}>{t('common.clearSearch')}</Button>} className="py-16" />}
      </section>
      <ConfirmDialog open={!!c.pendingDelete} title={t('trello.deleteTitle')} description={c.pendingDelete ? t('trello.deleteDesc', { title: c.pendingDelete.title }) : t('trello.deleteTitle')} confirmLabel={t('trello.deleteConfirm')} danger loading={c.deleting} onConfirm={c.confirmDelete} onClose={c.closeDelete} />
    </div>
  );
}
