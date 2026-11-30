import type { GoalStatus } from '../types';
import { cn } from '../lib/utils';

interface ProgressBarProps {
  value: number;
  status?: GoalStatus;
  className?: string;
}

export function ProgressBar({ value, status, className }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));

  return (
    <div className={cn('h-1.5 w-full overflow-hidden rounded-full bg-line/70', className)}>
      <div
        className={cn(
          'h-full rounded-full transition-all duration-500',
          status === 'DONE' ? 'bg-emerald-500' : 'bg-accent',
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
