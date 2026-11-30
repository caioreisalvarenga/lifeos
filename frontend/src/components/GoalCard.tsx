import { Link } from 'react-router-dom';
import { CalendarDays, Check, Pencil, Target, Trash2 } from 'lucide-react';
import type { Goal } from '../types';
import { cn, formatDate, isOverdue } from '../lib/utils';
import { ProgressBar } from './ProgressBar';
import { StatusBadge } from './StatusBadge';

interface GoalCardProps {
  goal: Goal;
  onEdit?: (goal: Goal) => void;
  onDelete?: (goal: Goal) => void;
  onComplete?: (goal: Goal) => void;
  showPage?: boolean;
  compact?: boolean;
  className?: string;
}

export function GoalCard({
  goal,
  onEdit,
  onDelete,
  onComplete,
  showPage = false,
  compact = false,
  className,
}: GoalCardProps) {
  const overdue = isOverdue(goal.dueDate, goal.status);
  const done = goal.status === 'DONE';

  return (
    <article
      className={cn(
        'group relative rounded-xl border border-line bg-surface transition-colors hover:border-line/80 hover:bg-elevated',
        className,
      )}
    >
      <Link
        to={`/goals/${goal.id}`}
        onKeyDown={(event) => {
          if ((event.key === 'Delete' || event.key === 'Backspace') && onDelete) {
            event.preventDefault();
            onDelete(goal);
          }
        }}
        className={cn('block p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-inset rounded-xl', compact && 'p-3.5')}
      >
        <div className="flex items-start gap-3">
          {onComplete ? (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onComplete(goal);
              }}
              disabled={done}
              aria-label={done ? 'Meta concluída' : `Concluir meta ${goal.title}`}
              title={done ? 'Meta concluída' : 'Marcar como concluída'}
              className={cn(
                'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                done
                  ? 'border-emerald-500 bg-emerald-500 text-white'
                  : 'border-line bg-canvas text-transparent hover:border-emerald-500 hover:text-emerald-500',
              )}
            >
              <Check className="h-3 w-3" strokeWidth={3} />
            </button>
          ) : (
            <span
              className={cn(
                'mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
                done
                  ? 'border-emerald-500 bg-emerald-500 text-white'
                  : 'border-line bg-canvas text-faint',
              )}
            >
              {done ? <Check className="h-3 w-3" strokeWidth={3} /> : <Target className="h-2.5 w-2.5" />}
            </span>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3 pr-12">
              <div className="min-w-0">
                <h3
                  className={cn(
                    'text-sm font-semibold leading-snug tracking-tight text-ink',
                    done && 'text-muted line-through decoration-faint/60',
                  )}
                >
                  {goal.title}
                </h3>
                {!compact && goal.description ? (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{goal.description}</p>
                ) : null}
              </div>
              <StatusBadge status={goal.status} />
            </div>

            <div className="mt-3">
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="text-faint">Progresso</span>
                <span className="font-medium tabular-nums text-muted">{goal.progress}%</span>
              </div>
              <ProgressBar value={goal.progress} status={goal.status} />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-faint">
              <span className={cn('inline-flex items-center gap-1.5', overdue && 'text-red-500 dark:text-red-400')}>
                <CalendarDays className="h-3 w-3" />
                {formatDate(goal.dueDate)}
                {overdue ? ' · atrasada' : ''}
              </span>

              {showPage && goal.page ? (
                <span className="inline-flex min-w-0 items-center gap-1 rounded px-0.5">
                  <span>{goal.page.icon}</span>
                  <span className="max-w-[160px] truncate">{goal.page.title}</span>
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </Link>

      {onEdit || onDelete ? (
        <div className="absolute right-2 top-2 flex items-center gap-0.5 rounded-lg border border-line/60 bg-elevated/95 p-0.5 opacity-100 shadow-sm transition-opacity focus-within:opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
          {onEdit ? (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onEdit(goal);
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-faint transition-colors hover:bg-line/40 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 sm:h-7 sm:w-7"
              aria-label={`Editar meta ${goal.title}`}
              title="Editar meta"
            >
              <Pencil className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
            </button>
          ) : null}
          {onDelete ? (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onDelete(goal);
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-faint transition-colors hover:bg-red-500/10 hover:text-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 sm:h-7 sm:w-7"
              aria-label={`Excluir meta ${goal.title}`}
              title="Excluir meta"
            >
              <Trash2 className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
            </button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
