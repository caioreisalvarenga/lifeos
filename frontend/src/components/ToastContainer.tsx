import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react';
import { useToastStore, type ToastType } from '../store/toast';
import { cn } from '../lib/utils';

const META: Record<ToastType, { icon: typeof CheckCircle2; className: string }> = {
  success: {
    icon: CheckCircle2,
    className: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  error: {
    icon: CircleAlert,
    className: 'border-red-500/20 bg-red-500/10 text-red-700 dark:text-red-300',
  },
  info: {
    icon: Info,
    className: 'border-accent/20 bg-accent/10 text-ink',
  },
};

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const remove = useToastStore((s) => s.remove);

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed bottom-4 right-4 z-[80] flex w-[min(92vw,360px)] flex-col gap-2"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((item) => {
        const meta = META[item.type];
        const Icon = meta.icon;
        return (
          <div
            key={item.id}
            className={cn(
              'pointer-events-auto flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs shadow-soft backdrop-blur',
              meta.className,
            )}
            role={item.type === 'error' ? 'alert' : 'status'}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="flex-1 leading-relaxed">{item.message}</p>
            <button
              type="button"
              onClick={() => remove(item.id)}
              className="shrink-0 rounded p-0.5 opacity-70 transition-opacity hover:opacity-100"
              aria-label="Fechar aviso"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
