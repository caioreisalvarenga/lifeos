import type { GoalStatus } from '../types';
import { cn, GOAL_STATUS_META } from '../lib/utils';

export function StatusBadge({ status }: { status: GoalStatus }) {
  const meta = GOAL_STATUS_META[status];

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset',
        meta.badge,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} />
      {meta.label}
    </span>
  );
}
