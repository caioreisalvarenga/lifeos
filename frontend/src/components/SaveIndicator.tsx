import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export function SaveIndicator({ state }: { state: SaveState }) {
  if (state === 'saving') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] text-faint">
        <Loader2 className="h-3 w-3 animate-spin" />
        Salvando…
      </span>
    );
  }

  if (state === 'error') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] text-red-500 dark:text-red-400">
        <AlertCircle className="h-3 w-3" />
        Erro ao salvar
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] text-faint">
      <CheckCircle2 className="h-3 w-3 text-emerald-500" />
      Tudo salvo
    </span>
  );
}
