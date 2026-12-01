import { useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Keyboard, Menu } from 'lucide-react';
import { useI18n } from '../i18n';
import { Sidebar } from '../components/Sidebar';
import { ThemeToggle } from '../components/ThemeToggle';
import { LanguageToggle } from '../components/LanguageToggle';
import { Modal } from '../components/Modal';
import { ToastContainer } from '../components/ToastContainer';
import { usePagesStore } from '../store/pages';
import { settingsService } from '../services/settings';
import { useLocaleStore } from '../store/locale';
import { toast } from '../store/toast';

function isTypingTarget(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  if (el.isContentEditable) return true;
  return Boolean(el.closest('[contenteditable="true"]'));
}

export function AppLayout() {
  const { t } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const fetchPages = usePagesStore((state) => state.fetchPages);
  const pendingGoRef = useRef<number | null>(null);

  const shortcuts = useMemo(() => ([
    { keys: ['?'], description: t('editor.autoFormat') ? 'Show keyboard shortcuts' : 'Show keyboard shortcuts' },
  ]), [t]);
  // Simpler: build inline with t
  const SHORTCUTS = [
    { keys: ['?'], description: t('common.menu') === 'Menu' ? 'Show keyboard shortcuts' : 'Mostrar atalhos de teclado' },
    { keys: ['Ctrl', 'S'], description: t('common.saved') === 'Saved' ? 'Save (auto-saved)' : 'Save (salvo automaticamente)' },
    { keys: ['g', 'd'], description: `${t('nav.dashboard')}` },
    { keys: ['g', 'p'], description: `${t('nav.pages')}` },
    { keys: ['g', 'n'], description: `${t('nav.notes')}` },
    { keys: ['g', 'm'], description: `${t('nav.goals')}` },
    { keys: ['g', 'f'], description: `${t('nav.fsl')}` },
    { keys: ['g', 't'], description: `${t('nav.trello')}` },
    { keys: ['g', 's'], description: `${t('nav.settings')}` },
    { keys: ['Esc'], description: t('common.close') },
  ];

  useEffect(() => { setMobileOpen(false); }, [location.pathname]);
  useEffect(() => { void fetchPages(); }, [fetchPages]);
  useEffect(() => {
    void (async () => {
      try {
        const data = await settingsService.get();
        if (data?.preferences?.locale) useLocaleStore.getState().setLocale(data.preferences.locale);
      } catch {}
    })();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const typing = isTypingTarget(event.target);
      const ctrlOrMeta = event.ctrlKey || event.metaKey;

      if (ctrlOrMeta && event.key.toLowerCase() === 's') {
        event.preventDefault();
        toast.info(t('editor.savedAutomatically'));
        return;
      }
      if (typing) return;
      if (event.key === '?' || (event.shiftKey && event.key === '/')) {
        event.preventDefault();
        setShortcutsOpen((v) => !v);
        return;
      }
      if (event.key === 'Escape') {
        if (shortcutsOpen) { event.preventDefault(); setShortcutsOpen(false); return; }
        if (mobileOpen) { event.preventDefault(); setMobileOpen(false); return; }
      }
      if (ctrlOrMeta || event.altKey) return;
      const key = event.key.toLowerCase();
      if (pendingGoRef.current !== null) {
        window.clearTimeout(pendingGoRef.current);
        pendingGoRef.current = null;
        const routes: Record<string, { to: string; label: string }> = {
          d: { to: '/', label: t('nav.dashboard') },
          p: { to: '/pages', label: t('nav.pages') },
          n: { to: '/notes', label: t('nav.notes') },
          m: { to: '/goals', label: t('nav.goals') },
          f: { to: '/fsl', label: t('nav.fsl') },
          t: { to: '/trello', label: t('nav.trello') },
          s: { to: '/settings', label: t('nav.settings') },
        };
        const dest = routes[key];
        if (dest) { event.preventDefault(); navigate(dest.to); toast.info(dest.label); }
        return;
      }
      if (key === 'g') {
        pendingGoRef.current = window.setTimeout(() => { pendingGoRef.current = null; }, 800);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (pendingGoRef.current !== null) { window.clearTimeout(pendingGoRef.current); pendingGoRef.current = null; }
    };
  }, [mobileOpen, navigate, shortcutsOpen, t]);

  return (
    <div className="min-h-dvh bg-canvas">
      <Sidebar open={mobileOpen} onClose={() => setMobileOpen(false)} />

      {mobileOpen ? (
        <button
          type="button"
          aria-label={t('common.closeMenu')}
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 animate-fade-in bg-black/40 backdrop-blur-[1px] md:hidden"
        />
      ) : null}

      <div className="min-h-dvh md:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-canvas/85 px-4 backdrop-blur md:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-md p-1.5 text-muted hover:bg-line/40 hover:text-ink"
            aria-label={t('common.menu')}
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-accent to-indigo-600">
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-accent-fg" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="2" />
                <circle cx="12" cy="12" r="2.4" fill="currentColor" />
              </svg>
            </span>
            <span className="text-sm font-semibold tracking-tight">LifeOS</span>
          </div>
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              className="rounded-md p-1.5 text-muted hover:bg-line/40 hover:text-ink"
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts (?)"
            >
              <Keyboard className="h-4 w-4" />
            </button>
            <LanguageToggle compact />
            <ThemeToggle compact />
          </div>
        </header>

        <main className="min-h-[calc(100dvh-3.5rem)] md:min-h-dvh">
          <Outlet />
        </main>
      </div>

      <ToastContainer />

      <Modal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        title={t('common.menu') === 'Menu' ? 'Keyboard shortcuts' : 'Atalhos de teclado'}
        description={t('common.menu') === 'Menu' ? 'Navigate and act faster with the keyboard.' : 'Navegue e execute ações mais rápido pelo teclado.'}
      >
        <div className="space-y-2">
          {SHORTCUTS.map((shortcut) => (
            <div key={shortcut.description + shortcut.keys.join('-')} className="flex items-center justify-between gap-4 rounded-lg border border-line bg-canvas/40 px-3 py-2">
              <span className="text-xs text-muted">{shortcut.description}</span>
              <span className="flex shrink-0 items-center gap-1">
                {shortcut.keys.map((key) => (
                  <kbd key={`${shortcut.description}-${key}`} className="rounded border border-line bg-surface px-1.5 py-0.5 text-[10px] font-medium text-ink">{key}</kbd>
                ))}
              </span>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
