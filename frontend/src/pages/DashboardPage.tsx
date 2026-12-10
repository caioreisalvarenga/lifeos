import { Link } from 'react-router-dom';
import { Briefcase, ChevronRight, CircleAlert, ExternalLink, Files, Plus, StickyNote, Target, Wallet } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { Button } from '../components/Button';
import { GoalCard } from '../components/GoalCard';
import { NoteCard } from '../components/NoteCard';
import { PageCard } from '../components/PageCard';
import { useDashboardController } from '../controllers/useDashboardController';
import { useI18n } from '../i18n';

export function DashboardPage() {
  const c = useDashboardController();
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-6xl animate-fade-in px-5 py-8 sm:px-8 lg:py-12">
      <header>
        <h1 className="text-3xl font-semibold tracking-[-0.04em]">{t('nav.dashboard')}</h1>
        <p className="mt-2 text-sm text-muted">{t('dashboard.subtitle')}</p>
      </header>

      {c.actionError ? (
        <div className="mt-5 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-xs text-red-600 dark:text-red-400">
          <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p className="flex-1">{c.actionError}</p>
          <button type="button" onClick={() => c.setActionError(null)} className="text-[11px] font-medium underline">{t('common.close')}</button>
        </div>
      ) : null}

      <section className="mt-10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2"><Files className="h-4 w-4 text-accent" /><h2 className="text-sm font-semibold tracking-tight">{t('nav.pages')}</h2><span className="rounded bg-line/50 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-faint">{c.pages.length}</span></div>
          <div className="flex items-center gap-2"><Button size="sm" variant="secondary" onClick={c.handleNewPage} loading={c.creatingPage}>{!c.creatingPage ? <Plus className="h-3.5 w-3.5" /> : null}{t('dashboard.newPage')}</Button><Link to="/pages" className="inline-flex items-center gap-1 text-[11px] font-medium text-muted transition-colors hover:text-accent">{t('dashboard.viewAll')}<ChevronRight className="h-3 w-3" /></Link></div>
        </div>
        {c.pagesError ? <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">{c.pagesError}<button type="button" onClick={() => void c.fetchPages({ force: true })} className="ml-2 font-medium underline">{t('common.tryAgain')}</button></div>
        : c.pagesLoading ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0,1,2].map((i) => <div key={i} className="h-[200px] animate-pulse rounded-xl border border-line bg-surface" />)}</div>
        : c.pages.length > 0 ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{c.pages.map((page) => <PageCard key={page.id} page={page} />)}</div>
        : <EmptyState icon={Files} title={t('dashboard.noRecentPages')} description={t('dashboard.noRecentPagesDesc')} action={<Button size="sm" onClick={c.handleNewPage} loading={c.creatingPage}><Plus className="h-3.5 w-3.5" />{t('dashboard.newPage')}</Button>} />}
      </section>

      <section className="mt-12">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2"><StickyNote className="h-4 w-4 text-accent" /><h2 className="text-sm font-semibold tracking-tight">{t('nav.notes')}</h2><span className="rounded bg-line/50 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-faint">{c.notes.length}</span></div>
          <div className="flex items-center gap-2"><Button size="sm" variant="secondary" onClick={c.handleNewNote} loading={c.creatingNote}>{!c.creatingNote ? <Plus className="h-3.5 w-3.5" /> : null}{t('dashboard.newNote')}</Button><Link to="/notes" className="inline-flex items-center gap-1 text-[11px] font-medium text-muted transition-colors hover:text-accent">{t('dashboard.viewAll')}<ChevronRight className="h-3 w-3" /></Link></div>
        </div>
        {c.notesError ? <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">{c.notesError}<button type="button" onClick={() => void c.fetchNotes({ force: true })} className="ml-2 font-medium underline">{t('common.tryAgain')}</button></div>
        : c.notesLoading ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0,1,2].map((i) => <div key={i} className="h-[220px] animate-pulse rounded-xl border border-line bg-surface" />)}</div>
        : c.notes.length > 0 ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{c.notes.map((note) => <NoteCard key={note.id} note={note} />)}</div>
        : <EmptyState icon={StickyNote} title={t('notes.emptyTitle')} description={t('notes.emptyDesc')} action={<Button size="sm" onClick={c.handleNewNote} loading={c.creatingNote}><Plus className="h-3.5 w-3.5" />{t('dashboard.newNote')}</Button>} />}
      </section>

      <section className="mt-12">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2"><Target className="h-4 w-4 text-accent" /><h2 className="text-sm font-semibold tracking-tight">{t('nav.goals')}</h2><span className="rounded bg-line/50 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-faint">{c.goals.length}</span></div>
          <Link to="/goals" className="inline-flex items-center gap-1 text-[11px] font-medium text-muted transition-colors hover:text-accent">{t('dashboard.viewAll')}<ChevronRight className="h-3 w-3" /></Link>
        </div>
        {c.goalsError ? <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">{c.goalsError}</div>
        : c.goalsLoading ? <div className="space-y-3">{[0,1,2].map((i) => <div key={i} className="h-[118px] animate-pulse rounded-xl border border-line bg-surface" />)}</div>
        : c.goals.length > 0 ? <div className="space-y-3">{c.goals.map((goal) => <GoalCard key={goal.id} goal={goal} showPage />)}</div>
        : <EmptyState icon={Target} title={t('goals.emptyTitle')} description={t('goals.emptyDesc')} className="py-12" />}
      </section>

      <section className="mt-12">
        <div className="mb-4">
          <div className="flex items-center gap-2"><ExternalLink className="h-4 w-4 text-accent" /><h2 className="text-sm font-semibold tracking-tight">{t('opportunities.title')}</h2></div>
          <p className="mt-1 text-xs text-muted">{t('opportunities.subtitle')}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <a href="http://localhost:5174" target="_blank" rel="noreferrer" className="group rounded-xl border border-line bg-surface p-5 transition-colors hover:border-accent/40 hover:bg-surface/80">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-canvas/60 text-muted">
                  <Wallet className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">{t('opportunities.rendaos')}</p>
                  <p className="mt-0.5 text-xs text-muted">{t('opportunities.rendaosDesc')}</p>
                </div>
              </div>
              <ExternalLink className="h-4 w-4 text-faint transition-colors group-hover:text-accent" />
            </div>
            <p className="mt-4 inline-flex items-center gap-1 text-[11px] font-medium text-accent">{t('opportunities.open')}<ChevronRight className="h-3 w-3" /></p>
          </a>
          <a href="http://localhost:5175" target="_blank" rel="noreferrer" className="group rounded-xl border border-line bg-surface p-5 transition-colors hover:border-accent/40 hover:bg-surface/80">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-canvas/60 text-muted">
                  <Briefcase className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">{t('opportunities.vagaos')}</p>
                  <p className="mt-0.5 text-xs text-muted">{t('opportunities.vagaosDesc')}</p>
                </div>
              </div>
              <ExternalLink className="h-4 w-4 text-faint transition-colors group-hover:text-accent" />
            </div>
            <p className="mt-4 inline-flex items-center gap-1 text-[11px] font-medium text-accent">{t('opportunities.open')}<ChevronRight className="h-3 w-3" /></p>
          </a>
        </div>
      </section>
    </div>
  );
}
