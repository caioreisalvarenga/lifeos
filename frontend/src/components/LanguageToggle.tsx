import { Languages } from 'lucide-react';
import { useI18n } from '../i18n';
import { settingsService } from '../services/settings';

async function persistLocale(locale: 'en' | 'pt-BR') {
  try {
    const current = await settingsService.get();
    await settingsService.updatePreferences({ ...current.preferences, locale });
  } catch {
    // ignore - local toggle already applied
  }
}

export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale } = useI18n();
  const isEn = locale === 'en';
  const next = isEn ? 'pt-BR' : 'en';
  const label = isEn ? 'Português (BR)' : 'English';
  const short = isEn ? 'PT-BR' : 'EN';

  const toggle = () => {
    setLocale(next);
    void persistLocale(next);
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        title={label}
        className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg px-2 text-[11px] font-medium text-muted transition-colors hover:bg-line/40 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        <Languages className="h-4 w-4" />
        <span>{short}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-muted transition-colors hover:bg-line/40 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-md border border-line bg-canvas/60 text-muted transition-colors group-hover:text-ink">
        <Languages className="h-3.5 w-3.5" />
      </span>
      <span>{label}</span>
      <span className="ml-auto rounded border border-line bg-canvas/60 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-faint">
        {short}
      </span>
    </button>
  );
}
