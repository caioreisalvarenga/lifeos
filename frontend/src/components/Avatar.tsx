import { cn } from '../lib/utils';

export function Avatar({
  name,
  size = 'md',
  className,
}: {
  name: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent to-indigo-600 font-semibold text-white shadow-sm',
        size === 'sm' ? 'h-7 w-7 text-[10px]' : 'h-8 w-8 text-xs',
        className,
      )}
      aria-hidden="true"
    >
      {initials || '?'}
    </span>
  );
}
