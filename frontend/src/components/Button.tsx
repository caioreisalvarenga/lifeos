import type { ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'icon';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-accent text-accent-fg shadow-sm hover:brightness-110 active:brightness-95 disabled:opacity-50',
  secondary:
    'border border-line bg-elevated text-ink hover:bg-surface hover:border-faint/30 active:bg-sidebar disabled:opacity-50',
  ghost: 'text-muted hover:bg-line/40 hover:text-ink active:bg-line/60 disabled:opacity-50',
  danger: 'bg-red-500/10 text-red-600 hover:bg-red-500/15 active:bg-red-500/20 dark:text-red-400 disabled:opacity-50',
};

const sizeClasses: Record<Size, string> = {
  sm: 'h-9 gap-1.5 rounded-lg px-3 text-xs sm:h-8 sm:px-2.5 sm:rounded-md',
  md: 'h-10 gap-2 rounded-lg px-4 text-sm sm:h-9 sm:px-3.5',
  icon: 'h-9 w-9 rounded-lg sm:h-8 sm:w-8',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex select-none items-center justify-center font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {children}
    </button>
  );
}
