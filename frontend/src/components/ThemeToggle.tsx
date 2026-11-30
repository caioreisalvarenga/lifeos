import { Moon, Sun } from 'lucide-react';
import { useThemeStore } from '../store/theme';

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const isDark = theme === 'dark';

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Ativar tema claro' : 'Ativar tema escuro'}
        title={isDark ? 'Ativar tema claro' : 'Ativar tema escuro'}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-line/40 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Ativar tema claro' : 'Ativar tema escuro'}
      className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-muted transition-colors hover:bg-line/40 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-md border border-line bg-canvas/60 text-muted transition-colors group-hover:text-ink">
        {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
      </span>
      <span>{isDark ? 'Tema claro' : 'Tema escuro'}</span>
      <span className="ml-auto rounded border border-line bg-canvas/60 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-faint">
        {isDark ? 'Dark' : 'Light'}
      </span>
    </button>
  );
}
