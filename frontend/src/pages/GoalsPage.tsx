import { CircleAlert, Plus, Search, SearchX, Target } from 'lucide-react';
import { GoalCard } from '../components/GoalCard';
import { EmptyState } from '../components/EmptyState';
import { Button } from '../components/Button';
import { ExportImportMenu } from '../components/ExportImportMenu';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useGoalsController } from '../controllers/useGoalsController';
import { useI18n } from '../i18n';

export function GoalsPage() {
  const c = useGoalsController();
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-6xl animate-fade-in px-5 py-8 sm:px-8 lg:py-12">
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-faint"><Target className="h-3.5 w-3.5" />{t('goals.tagline')}</div>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em]">{t('goals.title')}</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">{t('goals.subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <ExportImportMenu onExportCsv={c.exportCsv} onExportPdf={c.exportPdf} onImportFile={c.handleImport} />
          <Button onClick={c.handleCreate} loading={c.creating}>{!c.creating ? <Plus className="h-4 w-4" /> : null}{t('goals.newGoal')}</Button>
        </div>
      </header>
      {c.actionError ? <div className="mt-5 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-xs text-red-600 dark:text-red-400"><CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /><p className="flex-1">{c.actionError}</p><button type="button" onClick={() => c.setActionError(null)} className="text-[11px] font-medium underline">{t('common.close')}</button></div> : null}
      {c.actionSuccess ? <div className="mt-5 flex items-start gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-700 dark:text-emerald-400"><CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /><p className="flex-1">{c.actionSuccess}</p><button type="button" onClick={() => c.setActionSuccess(null)} className="text-[11px] font-medium underline">{t('common.close')}</button></div> : null}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs"><Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" /><input type="search" value={c.search} onChange={(e) => c.setSearch(e.target.value)} placeholder={t('goals.searchPlaceholder')} className="field h-9 py-0 pl-9 text-xs" aria-label={t('goals.searchLabel')} /></div>
        <p className="text-[11px] text-faint">{c.filtered.length} {c.filtered.length === 1 ? t('goals.countGoal') : t('goals.countGoals')}{c.search ? ` ${t('goals.found')}` : ` ${t('goals.total')}`}</p>
      </div>
      {c.error ? <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">{c.error}<button type="button" onClick={() => void c.loadGoals()} className="ml-2 font-medium underline">{t('common.tryAgain')}</button></div> : null}
      <section className="mt-6">
        {c.loading && c.goals.length === 0 ? <div className="space-y-3">{[0,1,2,3,4].map((i) => <div key={i} className="h-[118px] animate-pulse rounded-xl border border-line bg-surface" />)}</div>
        : c.filtered.length > 0 ? <div className="space-y-3">{c.filtered.map((goal) => <GoalCard key={goal.id} goal={goal} showPage onDelete={c.requestDelete} onComplete={c.handleComplete} />)}</div>
        : c.goals.length === 0 ? <EmptyState icon={Target} title={t('goals.emptyTitle')} description={t('goals.emptyDesc')} action={<Button size="sm" onClick={c.handleCreate} loading={c.creating}>{!c.creating ? <Plus className="h-3.5 w-3.5" /> : null}{t('goals.emptyAction')}</Button>} className="py-16" />
        : <EmptyState icon={SearchX} title={t('goals.noResultsTitle')} description={t('goals.noResultsDesc', { search: c.search })} action={<Button size="sm" variant="secondary" onClick={() => c.setSearch('')}>{t('common.clearSearch')}</Button>} className="py-16" />}
      </section>
      <ConfirmDialog open={!!c.pendingDelete} title={t('goals.deleteTitle')} description={c.pendingDelete ? t('goals.deleteDesc', { title: c.pendingDelete.title }) : t('goals.deleteTitle')} confirmLabel={t('goals.deleteConfirm')} danger loading={c.deleting} onConfirm={c.confirmDelete} onClose={c.closeDelete} />
    </div>
  );
}
