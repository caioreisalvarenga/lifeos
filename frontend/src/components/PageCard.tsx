import { Link } from 'react-router-dom';
import { ArrowUpRight, Target, Trash2 } from 'lucide-react';
import type { PageSummary } from '../types';
import { averageProgress, cn, timeAgo } from '../lib/utils';
import { ProgressBar } from './ProgressBar';

export function PageCard({ page, onDelete }: { page: PageSummary; onDelete?: (page: PageSummary) => void }) {
  const total = page.goals.length;
  const done = page.goals.filter((goal) => goal.status === 'DONE').length;
  const progress = averageProgress(page.goals);

  return (
    <div className="group relative h-full">
      <Link
        to={`/pages/${page.id}`}
        onKeyDown={(event) => {
          if ((event.key === 'Delete' || event.key === 'Backspace') && onDelete) {
            event.preventDefault();
            onDelete(page);
          }
        }}
        className="flex h-full flex-col rounded-xl border border-line bg-surface p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/30 hover:bg-elevated hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
      >
        <div className="flex items-start justify-between gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-canvas/70 text-xl shadow-sm">
            {page.icon}
          </span>
          <ArrowUpRight className="mt-1 hidden h-4 w-4 text-faint transition-opacity group-hover:opacity-100 sm:block sm:opacity-0" />
        </div>

        <h3 className="mt-4 line-clamp-2 text-[15px] font-semibold leading-snug tracking-tight text-ink">
          {page.title}
        </h3>

        <p className="mt-1 text-xs text-faint">
          Editado {timeAgo(page.updatedAt)}
          {total > 0 ? ` · ${total} ${total === 1 ? 'meta' : 'metas'}` : ''}
        </p>

        <div className="mt-auto pt-5">
          {total > 0 ? (
            <div>
              <div className="mb-2 flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-muted">
                  <Target className="h-3 w-3" />
                  {done}/{total} concluídas
                </span>
                <span className="font-medium tabular-nums text-muted">{progress}%</span>
              </div>
              <ProgressBar value={progress} />
            </div>
          ) : (
            <span className="text-[11px] text-faint">Nenhuma meta ainda</span>
          )}
        </div>
      </Link>

      {onDelete ? (
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            onDelete(page);
          }}
          className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-lg text-faint opacity-100 transition-all hover:bg-red-500/10 hover:text-red-500 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 sm:h-8 sm:w-8 sm:opacity-0 sm:group-hover:opacity-100"
          aria-label={`Excluir página ${page.title}`}
          title="Excluir página"
        >
          <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
        </button>
      ) : null}
    </div>
  );
}
