import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  CircleAlert,
  Database,
  Download,
  Info,
  KeyRound,
  LogOut,
  Mail,
  Moon,
  Palette,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Trash2,
  Upload,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { api } from '../lib/api';
import { settingsService } from '../services/settings';
import { useAuthStore } from '../store/auth';
import { useFslStore } from '../store/fsl';
import { useGoalsStore } from '../store/goals';
import { useNotesStore } from '../store/notes';
import { usePagesStore } from '../store/pages';
import { useThemeStore } from '../store/theme';
import type {
  AppSettings,
  DateFormat,
  Locale,
  SettingsNotifications,
  SettingsPreferences,
  WeekStart,
} from '../types';
import { cn, formatDate, getErrorMessage } from '../lib/utils';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';

type SectionId =
  | 'profile'
  | 'account'
  | 'appearance'
  | 'preferences'
  | 'notifications'
  | 'data'
  | 'about';

type FeedbackState = { type: 'success' | 'error'; text: string } | null;

const SECTIONS: { id: SectionId; label: string; icon: LucideIcon }[] = [
  { id: 'profile', label: 'Perfil', icon: UserRound },
  { id: 'account', label: 'Conta e segurança', icon: ShieldCheck },
  { id: 'appearance', label: 'Aparência', icon: Palette },
  { id: 'preferences', label: 'Preferências', icon: SlidersHorizontal },
  { id: 'notifications', label: 'Notificações', icon: Bell },
  { id: 'data', label: 'Dados e privacidade', icon: Database },
  { id: 'about', label: 'Sobre', icon: Info },
];

const TIMEZONES = [
  { value: 'America/Sao_Paulo', label: 'Brasília · GMT-3' },
  { value: 'America/Manaus', label: 'Manaus · GMT-4' },
  { value: 'America/Belem', label: 'Belém · GMT-3' },
  { value: 'America/Fortaleza', label: 'Fortaleza · GMT-3' },
  { value: 'America/Recife', label: 'Recife · GMT-3' },
  { value: 'America/Rio_Branco', label: 'Rio Branco · GMT-5' },
  { value: 'America/New_York', label: 'Nova York · GMT-5' },
  { value: 'America/Los_Angeles', label: 'Los Angeles · GMT-8' },
  { value: 'Europe/Lisbon', label: 'Lisboa · GMT+0' },
  { value: 'Europe/London', label: 'Londres · GMT+0' },
  { value: 'UTC', label: 'UTC · GMT+0' },
];

const LOCALES: { value: Locale; label: string }[] = [
  { value: 'pt-BR', label: 'Português (Brasil)' },
  { value: 'en-US', label: 'English (US)' },
  { value: 'es-ES', label: 'Español (España)' },
];

const WEEK_STARTS: { value: WeekStart; label: string }[] = [
  { value: 'monday', label: 'Segunda-feira' },
  { value: 'sunday', label: 'Domingo' },
];

const DATE_FORMATS: { value: DateFormat; label: string; example: string }[] = [
  { value: 'DD/MM/YYYY', label: 'Dia/Mês/Ano', example: '31/12/2026' },
  { value: 'MM/DD/YYYY', label: 'Mês/Dia/Ano', example: '12/31/2026' },
  { value: 'YYYY-MM-DD', label: 'Ano-Mês-Dia', example: '2026-12-31' },
];

function SectionCard({
  icon: Icon,
  title,
  description,
  children,
  tone = 'default',
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  children: ReactNode;
  tone?: 'default' | 'danger';
}) {
  return (
    <section
      className={cn(
        'overflow-hidden rounded-xl border bg-surface',
        tone === 'danger' ? 'border-red-500/25' : 'border-line',
      )}
    >
      <div
        className={cn(
          'flex items-start gap-3 border-b px-5 py-4',
          tone === 'danger'
            ? 'border-red-500/20 bg-red-500/[0.04]'
            : 'border-line',
        )}
      >
        <span
          className={cn(
            'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
            tone === 'danger'
              ? 'border-red-500/20 bg-red-500/10 text-red-500'
              : 'border-line bg-canvas text-muted',
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
          {description ? (
            <p className="mt-0.5 text-xs leading-relaxed text-faint">{description}</p>
          ) : null}
        </div>
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Feedback({ state }: { state: FeedbackState }) {
  if (!state) return null;

  return (
    <p
      className={cn(
        'flex items-center gap-1.5 text-[11px] font-medium',
        state.type === 'success'
          ? 'text-emerald-600 dark:text-emerald-400'
          : 'text-red-600 dark:text-red-400',
      )}
    >
      {state.type === 'success' ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
      ) : (
        <CircleAlert className="h-3.5 w-3.5 shrink-0" />
      )}
      {state.text}
    </p>
  );
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
  disabled,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-ink">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-faint">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:opacity-60',
          checked
            ? 'border-accent/60 bg-accent'
            : 'border-line bg-line/60',
        )}
      >
        <span
          className={cn(
            'inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform',
            checked ? 'translate-x-[18px]' : 'translate-x-[3px]',
          )}
        />
      </button>
    </div>
  );
}

export function SettingsPage() {
  const navigate = useNavigate();
  const setUser = useAuthStore((state) => state.setUser);
  const logout = useAuthStore((state) => state.logout);
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);

  const [section, setSection] = useState<SectionId>('profile');
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [preferences, setPreferences] = useState<SettingsPreferences | null>(null);
  const [notifications, setNotifications] = useState<SettingsNotifications | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [profileName, setProfileName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profileBio, setProfileBio] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [savingPreferences, setSavingPreferences] = useState(false);
  const [savingNotifications, setSavingNotifications] = useState(false);

  const [exporting, setExporting] = useState(false);
  const [importingBackup, setImportingBackup] = useState(false);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const importBackupRef = useRef<HTMLInputElement | null>(null);
  const [resetting, setResetting] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  const [feedback, setFeedback] = useState<Partial<Record<SectionId, FeedbackState>>>({});
  const [apiStatus, setApiStatus] = useState<'checking' | 'online' | 'offline'>('checking');

  const setSectionFeedback = useCallback((id: SectionId, value: FeedbackState) => {
    setFeedback((current) => ({ ...current, [id]: value }));
  }, []);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setLoadError(null);

    try {
      const data = await settingsService.get();
      setSettings(data);
      setProfileName(data.profile.name);
      setProfileEmail(data.profile.email);
      setProfileBio(data.profile.bio ?? '');
      setPreferences(data.preferences);
      setNotifications(data.notifications);
    } catch (error) {
      setLoadError(getErrorMessage(error, 'Não foi possível carregar suas configurações.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    let active = true;

    void api
      .get('/health')
      .then(() => {
        if (active) setApiStatus('online');
      })
      .catch(() => {
        if (active) setApiStatus('offline');
      });

    return () => {
      active = false;
    };
  }, []);

  function updatePreference<K extends keyof SettingsPreferences>(
    key: K,
    value: SettingsPreferences[K],
  ) {
    setPreferences((current) => (current ? { ...current, [key]: value } : current));
  }

  function updateNotification<K extends keyof SettingsNotifications>(
    key: K,
    value: SettingsNotifications[K],
  ) {
    setNotifications((current) => (current ? { ...current, [key]: value } : current));
  }

  async function handleProfileSubmit(event: FormEvent) {
    event.preventDefault();
    setSavingProfile(true);
    setSectionFeedback('profile', null);

    try {
      const next = await settingsService.updateProfile({
        name: profileName.trim(),
        email: profileEmail.trim(),
        bio: profileBio.trim(),
      });

      setSettings((current) => (current ? { ...current, profile: next.profile } : next));
      setProfileName(next.profile.name);
      setProfileEmail(next.profile.email);
      setProfileBio(next.profile.bio ?? '');
      setUser({
        id: next.profile.id,
        name: next.profile.name,
        email: next.profile.email,
        createdAt: next.profile.createdAt,
      });
      setSectionFeedback('profile', { type: 'success', text: 'Perfil atualizado com sucesso.' });
    } catch (error) {
      setSectionFeedback('profile', {
        type: 'error',
        text: getErrorMessage(error, 'Não foi possível salvar o perfil.'),
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(event: FormEvent) {
    event.preventDefault();
    setSavingPassword(true);
    setSectionFeedback('account', null);

    try {
      await settingsService.updatePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSectionFeedback('account', { type: 'success', text: 'Senha atualizada com sucesso.' });
    } catch (error) {
      setSectionFeedback('account', {
        type: 'error',
        text: getErrorMessage(error, 'Não foi possível alterar a senha.'),
      });
    } finally {
      setSavingPassword(false);
    }
  }

  async function handlePreferencesSubmit(event: FormEvent) {
    event.preventDefault();
    if (!preferences) return;

    setSavingPreferences(true);
    setSectionFeedback('preferences', null);

    try {
      const next = await settingsService.updatePreferences(preferences);
      setSettings((current) => (current ? { ...current, preferences: next.preferences } : next));
      setPreferences(next.preferences);
      setSectionFeedback('preferences', {
        type: 'success',
        text: 'Preferências salvas.',
      });
    } catch (error) {
      setSectionFeedback('preferences', {
        type: 'error',
        text: getErrorMessage(error, 'Não foi possível salvar as preferências.'),
      });
    } finally {
      setSavingPreferences(false);
    }
  }

  async function handleNotificationsSubmit(event: FormEvent) {
    event.preventDefault();
    if (!notifications) return;

    setSavingNotifications(true);
    setSectionFeedback('notifications', null);

    try {
      const next = await settingsService.updateNotifications(notifications);
      setSettings((current) =>
        current ? { ...current, notifications: next.notifications } : next,
      );
      setNotifications(next.notifications);
      setSectionFeedback('notifications', {
        type: 'success',
        text: 'Preferências de notificação salvas.',
      });
    } catch (error) {
      setSectionFeedback('notifications', {
        type: 'error',
        text: getErrorMessage(error, 'Não foi possível salvar as notificações.'),
      });
    } finally {
      setSavingNotifications(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    setSectionFeedback('data', null);

    try {
      const blob = await settingsService.exportData();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `lifeos-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setSectionFeedback('data', {
        type: 'success',
        text: 'Exportação gerada. O download deve começar em instantes.',
      });
    } catch (error) {
      setSectionFeedback('data', {
        type: 'error',
        text: getErrorMessage(error, 'Não foi possível exportar seus dados.'),
      });
    } finally {
      setExporting(false);
    }
  }

  async function handleImportBackup(file: File) {
    setImportingBackup(true);
    setSectionFeedback('data', null);

    try {
      const text = await file.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new Error('O arquivo selecionado não é um JSON válido.');
      }

      const payload =
        parsed && typeof parsed === 'object' && !Array.isArray(parsed)
          ? { ...(parsed as Record<string, unknown>), mode: importMode }
          : parsed;

      const result = await settingsService.importData(payload);
      usePagesStore.getState().reset();
      useNotesStore.getState().reset();
      useGoalsStore.getState().reset();
      useFslStore.getState().reset();
      await Promise.allSettled([
        usePagesStore.getState().fetchPages({ force: true }),
        useNotesStore.getState().fetchNotes({ force: true }),
        useGoalsStore.getState().fetchGoals({ force: true }),
        useFslStore.getState().fetchItems({ force: true }),
      ]);

      const skippedGoals = result.skipped?.goals ? ` (${result.skipped.goals} meta(s) ignorada(s) por falta de página)` : '';
      const fslCount = result.imported.fslItems ?? 0;
      setSectionFeedback('data', {
        type: 'success',
        text: `Importação concluída: ${result.imported.pages} página(s), ${result.imported.goals} meta(s), ${result.imported.notes} anotação(ões), ${fslCount} item(ns) FSL.${skippedGoals}`,
      });
    } catch (error) {
      setSectionFeedback('data', {
        type: 'error',
        text: getErrorMessage(error, 'Não foi possível importar o backup.'),
      });
    } finally {
      setImportingBackup(false);
      if (importBackupRef.current) importBackupRef.current.value = '';
    }
  }

  async function handleResetWorkspace() {
    setResetting(true);
    setSectionFeedback('data', null);

    try {
      await settingsService.resetWorkspace();
      usePagesStore.getState().reset();
      useNotesStore.getState().reset();
      useGoalsStore.getState().reset();
      useFslStore.getState().reset();
      setResetModalOpen(false);
      setSectionFeedback('data', {
        type: 'success',
        text: 'Espaço de trabalho limpo. Páginas, metas, anotações e FSL foram removidos.',
      });
    } catch (error) {
      setSectionFeedback('data', {
        type: 'error',
        text: getErrorMessage(error, 'Não foi possível limpar o espaço de trabalho.'),
      });
    } finally {
      setResetting(false);
    }
  }

  async function handleDeleteAccount() {
    if (!deletePassword) {
      setSectionFeedback('account', { type: 'error', text: 'Informe sua senha para continuar.' });
      return;
    }

    setDeletingAccount(true);
    setSectionFeedback('account', null);

    try {
      await settingsService.deleteAccount(deletePassword);
      usePagesStore.getState().reset();
      useNotesStore.getState().reset();
      useGoalsStore.getState().reset();
      useFslStore.getState().reset();
      logout();
      navigate('/login', { replace: true });
    } catch (error) {
      setSectionFeedback('account', {
        type: 'error',
        text: getErrorMessage(error, 'Não foi possível excluir a conta.'),
      });
      setDeletingAccount(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl animate-fade-in px-5 py-8 sm:px-8 lg:py-12">
        <div className="h-3 w-32 animate-pulse rounded bg-line" />
        <div className="mt-4 h-9 w-64 animate-pulse rounded-lg bg-line" />
        <div className="mt-10 grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
          <div className="h-64 animate-pulse rounded-xl border border-line bg-surface" />
          <div className="h-96 animate-pulse rounded-xl border border-line bg-surface" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex min-h-[70dvh] flex-col items-center justify-center px-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10 text-red-500">
          <CircleAlert className="h-5 w-5" />
        </div>
        <h1 className="mt-5 text-xl font-semibold tracking-tight">
          Não foi possível abrir as configurações
        </h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{loadError}</p>
        <Button className="mt-6" onClick={() => void loadSettings()}>
          Tentar novamente
        </Button>
      </div>
    );
  }

  if (!settings || !preferences || !notifications) return null;

  const activeSection = SECTIONS.find((item) => item.id === section) ?? SECTIONS[0];

  return (
    <div className="mx-auto max-w-6xl animate-fade-in px-5 py-8 sm:px-8 lg:py-12">
      <header>
        <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-faint">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Seu espaço, do seu jeito
        </div>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em]">Configurações</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
          Gerencie seu perfil, segurança, aparência e preferências do seu espaço de trabalho em um só lugar.
        </p>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Seções de configuração" className="lg:sticky lg:top-6 lg:self-start">
          <ul className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
            {SECTIONS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <li key={item.id} className="shrink-0 lg:shrink">
                  <button
                    type="button"
                    onClick={() => setSection(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex w-full items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
                      active
                        ? 'bg-line/50 text-ink'
                        : 'text-muted hover:bg-line/30 hover:text-ink',
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="min-w-0 space-y-5">
          <div className="lg:hidden">
            <h2 className="text-sm font-semibold tracking-tight">{activeSection.label}</h2>
          </div>

          {section === 'profile' ? (
            <SectionCard
              icon={UserRound}
              title="Perfil"
              description="Como você aparece dentro do LifeOS."
            >
              <form onSubmit={handleProfileSubmit} className="space-y-5">
                <div className="flex items-center gap-4">
                  <Avatar
                    name={profileName || settings.profile.name}
                    className="h-14 w-14 text-base"
                  />
                  <div>
                    <p className="text-sm font-medium text-ink">{settings.profile.name}</p>
                    <p className="text-xs text-faint">
                      Conta criada em {formatDate(settings.profile.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="profile-name" className="field-label">
                      Nome
                    </label>
                    <input
                      id="profile-name"
                      className="field"
                      value={profileName}
                      onChange={(event) => setProfileName(event.target.value)}
                      minLength={2}
                      maxLength={80}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-email" className="field-label">
                      E-mail
                    </label>
                    <input
                      id="profile-email"
                      type="email"
                      className="field"
                      value={profileEmail}
                      onChange={(event) => setProfileEmail(event.target.value)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="profile-bio" className="field-label">
                    Bio
                  </label>
                  <textarea
                    id="profile-bio"
                    className="field min-h-[84px] resize-y"
                    value={profileBio}
                    onChange={(event) => setProfileBio(event.target.value)}
                    maxLength={280}
                    placeholder="Uma frase curta sobre você ou seu foco atual."
                  />
                  <p className="mt-1 text-right text-[10px] tabular-nums text-faint">
                    {profileBio.length}/280
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                  <Feedback state={feedback.profile ?? null} />
                  <Button type="submit" loading={savingProfile}>
                    {!savingProfile ? <Save className="h-4 w-4" /> : null}
                    Salvar perfil
                  </Button>
                </div>
              </form>
            </SectionCard>
          ) : null}

          {section === 'account' ? (
            <div className="space-y-5">
              <SectionCard
                icon={KeyRound}
                title="Alterar senha"
                description="Use pelo menos 6 caracteres e evite senhas reutilizadas."
              >
                <form onSubmit={handlePasswordSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="current-password" className="field-label">
                      Senha atual
                    </label>
                    <input
                      id="current-password"
                      type="password"
                      className="field"
                      value={currentPassword}
                      onChange={(event) => setCurrentPassword(event.target.value)}
                      autoComplete="current-password"
                      required
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="new-password" className="field-label">
                        Nova senha
                      </label>
                      <input
                        id="new-password"
                        type="password"
                        className="field"
                        value={newPassword}
                        onChange={(event) => setNewPassword(event.target.value)}
                        autoComplete="new-password"
                        minLength={6}
                        required
                      />
                    </div>
                    <div>
                      <label htmlFor="confirm-password" className="field-label">
                        Confirmar nova senha
                      </label>
                      <input
                        id="confirm-password"
                        type="password"
                        className="field"
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        autoComplete="new-password"
                        minLength={6}
                        required
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                    <Feedback state={feedback.account ?? null} />
                    <Button type="submit" loading={savingPassword}>
                      {!savingPassword ? <KeyRound className="h-4 w-4" /> : null}
                      Atualizar senha
                    </Button>
                  </div>
                </form>
              </SectionCard>

              <SectionCard
                icon={ShieldCheck}
                title="Sessão atual"
                description="Informações sobre o acesso ativo neste dispositivo."
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-canvas text-muted">
                      <Mail className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[13px] font-medium text-ink">{settings.profile.email}</p>
                      <p className="text-[11px] text-faint">
                        Conectado como {settings.profile.name}
                      </p>
                    </div>
                  </div>
                  <Button variant="secondary" onClick={logout}>
                    <LogOut className="h-4 w-4" />
                    Sair da conta
                  </Button>
                </div>
              </SectionCard>

              <SectionCard
                icon={Trash2}
                title="Zona de perigo"
                description="Ações permanentes que não podem ser desfeitas."
                tone="danger"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-[13px] font-medium text-ink">Excluir minha conta</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-faint">
                      Remove sua conta e todos os dados associados de forma permanente.
                    </p>
                  </div>
                  <Button
                    variant="danger"
                    onClick={() => {
                      setDeletePassword('');
                      setDeleteModalOpen(true);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                    Excluir conta
                  </Button>
                </div>
              </SectionCard>
            </div>
          ) : null}

          {section === 'appearance' ? (
            <SectionCard
              icon={Palette}
              title="Aparência"
              description="Escolha o tema que deixa o LifeOS mais confortável para você."
            >
              <div className="grid gap-3 sm:grid-cols-2">
                {(
                  [
                    {
                      value: 'light',
                      label: 'Claro',
                      description: 'Superfícies claras e contraste suave.',
                      icon: Sun,
                    },
                    {
                      value: 'dark',
                      label: 'Escuro',
                      description: 'Menos brilho para ambientes com pouca luz.',
                      icon: Moon,
                    },
                  ] as const
                ).map((option) => {
                  const Icon = option.icon;
                  const active = theme === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setTheme(option.value)}
                      aria-pressed={active}
                      className={cn(
                        'group relative overflow-hidden rounded-xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
                        active
                          ? 'border-accent/60 bg-accent/[0.06]'
                          : 'border-line bg-canvas/40 hover:border-line/80 hover:bg-elevated',
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={cn(
                            'flex h-9 w-9 items-center justify-center rounded-lg border',
                            active
                              ? 'border-accent/40 bg-accent/10 text-accent'
                              : 'border-line bg-surface text-muted',
                          )}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        {active ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-medium text-accent">
                            <CheckCircle2 className="h-3 w-3" />
                            Ativo
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-3 text-[13px] font-semibold text-ink">{option.label}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-faint">
                        {option.description}
                      </p>
                      <div className="mt-3 flex gap-1.5" aria-hidden="true">
                        <span
                          className={cn(
                            'h-5 flex-1 rounded-md border',
                            option.value === 'light'
                              ? 'border-neutral-200 bg-white'
                              : 'border-neutral-700 bg-neutral-900',
                          )}
                        />
                        <span
                          className={cn(
                            'h-5 flex-1 rounded-md border',
                            option.value === 'light'
                              ? 'border-neutral-200 bg-neutral-100'
                              : 'border-neutral-700 bg-neutral-800',
                          )}
                        />
                        <span
                          className={cn(
                            'h-5 flex-1 rounded-md border',
                            option.value === 'light'
                              ? 'border-neutral-200 bg-neutral-50'
                              : 'border-neutral-700 bg-neutral-700',
                          )}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              <p className="mt-4 text-[11px] leading-relaxed text-faint">
                A preferência de tema é salva neste navegador e aplicada imediatamente.
              </p>
            </SectionCard>
          ) : null}

          {section === 'preferences' ? (
            <SectionCard
              icon={SlidersHorizontal}
              title="Preferências"
              description="Ajuste como datas, idioma e horários aparecem no seu espaço de trabalho."
            >
              <form onSubmit={handlePreferencesSubmit} className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="pref-locale" className="field-label">
                      Idioma
                    </label>
                    <select
                      id="pref-locale"
                      className="field"
                      value={preferences.locale}
                      onChange={(event) =>
                        updatePreference('locale', event.target.value as Locale)
                      }
                    >
                      {LOCALES.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="pref-timezone" className="field-label">
                      Fuso horário
                    </label>
                    <select
                      id="pref-timezone"
                      className="field"
                      value={preferences.timezone}
                      onChange={(event) => updatePreference('timezone', event.target.value)}
                    >
                      {TIMEZONES.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="pref-week-start" className="field-label">
                      Primeiro dia da semana
                    </label>
                    <select
                      id="pref-week-start"
                      className="field"
                      value={preferences.weekStart}
                      onChange={(event) =>
                        updatePreference('weekStart', event.target.value as WeekStart)
                      }
                    >
                      {WEEK_STARTS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="pref-date-format" className="field-label">
                      Formato de data
                    </label>
                    <select
                      id="pref-date-format"
                      className="field"
                      value={preferences.dateFormat}
                      onChange={(event) =>
                        updatePreference('dateFormat', event.target.value as DateFormat)
                      }
                    >
                      {DATE_FORMATS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label} · {option.example}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                  <Feedback state={feedback.preferences ?? null} />
                  <Button type="submit" loading={savingPreferences}>
                    {!savingPreferences ? <Save className="h-4 w-4" /> : null}
                    Salvar preferências
                  </Button>
                </div>
              </form>
            </SectionCard>
          ) : null}

          {section === 'notifications' ? (
            <SectionCard
              icon={Bell}
              title="Notificações"
              description="Escolha quais avisos você quer receber sobre sua conta e seu progresso."
            >
              <form onSubmit={handleNotificationsSubmit}>
                <div className="divide-y divide-line">
                  <ToggleRow
                    title="Resumo por e-mail"
                    description="Receba um panorama das suas metas e páginas no seu e-mail."
                    checked={notifications.emailNotifications}
                    onChange={(value) => updateNotification('emailNotifications', value)}
                  />
                  <ToggleRow
                    title="Lembretes de metas"
                    description="Avisos quando uma meta estiver perto do prazo ou atrasada."
                    checked={notifications.goalReminders}
                    onChange={(value) => updateNotification('goalReminders', value)}
                  />
                  <ToggleRow
                    title="Resumo semanal"
                    description="Um e-mail semanal com seu progresso e próximos passos."
                    checked={notifications.weeklyDigest}
                    onChange={(value) => updateNotification('weeklyDigest', value)}
                  />
                  <ToggleRow
                    title="Novidades e dicas"
                    description="Comunicações ocasionais sobre novos recursos do LifeOS."
                    checked={notifications.productUpdates}
                    onChange={(value) => updateNotification('productUpdates', value)}
                  />
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                  <Feedback state={feedback.notifications ?? null} />
                  <Button type="submit" loading={savingNotifications}>
                    {!savingNotifications ? <Save className="h-4 w-4" /> : null}
                    Salvar notificações
                  </Button>
                </div>
              </form>
            </SectionCard>
          ) : null}

          {section === 'data' ? (
            <div className="space-y-5">
              <SectionCard
                icon={Download}
                title="Exportar seus dados"
                description="Baixe uma cópia de todas as suas páginas, metas, anotações e FSL em JSON."
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="text-xs leading-relaxed text-faint">
                    <p className="font-medium text-muted">Backup completo</p>
                    <p className="mt-0.5">
                      O arquivo inclui dados da conta, páginas, metas, anotações e FSL.
                    </p>
                  </div>
                  <Button variant="secondary" onClick={handleExport} loading={exporting}>
                    {!exporting ? <Download className="h-4 w-4" /> : null}
                    Exportar JSON
                  </Button>
                </div>
                <div className="mt-3">
                  <Feedback state={feedback.data ?? null} />
                </div>
              </SectionCard>

              <SectionCard
                icon={Upload}
                title="Importar backup"
                description="Restaure um backup JSON exportado pelo LifeOS."
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="text-xs leading-relaxed text-faint">
                      <p className="font-medium text-muted">Backup JSON</p>
                      <p className="mt-0.5">
                        Importa páginas, metas, anotações e FSL de um arquivo <code className="rounded bg-black/5 px-1 py-0.5 dark:bg-white/10">.json</code> exportado aqui.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={importMode}
                        onChange={(e) => setImportMode(e.target.value as 'merge' | 'replace')}
                        className="field h-9 w-auto py-0 text-xs"
                        aria-label="Modo de importação"
                        disabled={importingBackup}
                      >
                        <option value="merge">Mesclar</option>
                        <option value="replace">Substituir tudo</option>
                      </select>
                      <Button
                        variant="secondary"
                        onClick={() => importBackupRef.current?.click()}
                        loading={importingBackup}
                      >
                        {!importingBackup ? <Upload className="h-4 w-4" /> : null}
                        Importar JSON
                      </Button>
                    </div>
                  </div>
                  <p className="text-[11px] leading-relaxed text-faint">
                    {importMode === 'replace'
                      ? 'Substituir tudo remove páginas, metas, anotações e FSL atuais antes de importar.'
                      : 'Mesclar mantém seus dados atuais e adiciona o conteúdo do backup.'}
                  </p>
                  <input
                    ref={importBackupRef}
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={async (event) => {
                      const file = event.target.files?.[0];
                      event.target.value = '';
                      if (!file) return;
                      await handleImportBackup(file);
                    }}
                  />
                  <Feedback state={feedback.data ?? null} />
                </div>
              </SectionCard>

              <SectionCard
                icon={Database}
                title="Armazenamento e privacidade"
                description="Como seus dados são tratados dentro do LifeOS."
              >
                <ul className="space-y-3 text-xs leading-relaxed text-muted">
                  <li className="flex gap-2.5">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    Seus dados ficam vinculados apenas à sua conta e não são compartilhados.
                  </li>
                  <li className="flex gap-2.5">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    Páginas, metas e anotações são armazenadas no banco do seu espaço de trabalho.
                  </li>
                  <li className="flex gap-2.5">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    Você pode exportar, importar ou remover seus dados a qualquer momento.
                  </li>
                </ul>
              </SectionCard>

              <SectionCard
                icon={RotateCcw}
                title="Repor espa�o de trabalho"
                description="Remove todas as páginas, metas, anotações e FSL, mantendo sua conta."
                tone="danger"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <p className="max-w-md text-xs leading-relaxed text-faint">
                    Útil para começar do zero. Seu perfil, senha e preferências permanecem
                    intactos. Esta ação não pode ser desfeita.
                  </p>
                  <Button variant="danger" onClick={() => setResetModalOpen(true)}>
                    <RotateCcw className="h-4 w-4" />
                    Limpar espa�o de trabalho
                  </Button>
                </div>
              </SectionCard>
            </div>
          ) : null}

          {section === 'about' ? (
            <div className="space-y-5">
              <SectionCard
                icon={Info}
                title="Sobre o LifeOS"
                description="Um sistema operacional pessoal para escrever, planejar e acompanhar o que importa."
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-indigo-600 text-accent-fg shadow-sm">
                    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden="true">
                      <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="2" />
                      <circle cx="12" cy="12" r="2.4" fill="currentColor" />
                    </svg>
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">LifeOS</p>
                    <p className="text-[11px] text-faint">Versão 1.0.0</p>
                  </div>
                </div>

                <dl className="mt-5 divide-y divide-line text-xs">
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="text-faint">Status da API</dt>
                    <dd className="flex items-center gap-1.5 font-medium">
                      <span
                        className={cn(
                          'h-2 w-2 rounded-full',
                          apiStatus === 'online'
                            ? 'bg-emerald-500'
                            : apiStatus === 'offline'
                              ? 'bg-red-500'
                              : 'bg-amber-400',
                        )}
                      />
                      <span
                        className={cn(
                          apiStatus === 'online'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : apiStatus === 'offline'
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-amber-600 dark:text-amber-400',
                        )}
                      >
                        {apiStatus === 'online'
                          ? 'Online'
                          : apiStatus === 'offline'
                            ? 'Offline'
                            : 'Verificando…'}
                      </span>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="text-faint">Interface</dt>
                    <dd className="font-medium text-muted">React + Vite + Tailwind</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="text-faint">API</dt>
                    <dd className="font-medium text-muted">Node + Express</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="text-faint">Banco de dados</dt>
                    <dd className="font-medium text-muted">SQLite + Prisma</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="text-faint">Conta</dt>
                    <dd className="font-medium text-muted">{settings.profile.email}</dd>
                  </div>
                </dl>
              </SectionCard>

              <SectionCard
                icon={ShieldCheck}
                title="Atalhos de suporte"
                description="Recursos rápidos para cuidar da sua conta."
              >
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => setSection('data')}>
                    <Download className="h-4 w-4" />
                    Exportar dados
                  </Button>
                  <Button variant="secondary" onClick={() => setSection('account')}>
                    <KeyRound className="h-4 w-4" />
                    Alterar senha
                  </Button>
                  <Button variant="ghost" onClick={() => setSection('appearance')}>
                    <Palette className="h-4 w-4" />
                    Aparência
                  </Button>
                </div>
              </SectionCard>
            </div>
          ) : null}
        </div>
      </div>

      <Modal
        open={resetModalOpen}
        onClose={() => (resetting ? undefined : setResetModalOpen(false))}
        title="Limpar espa�o de trabalho?"
        description="Todas as páginas, metas, anotações e FSL serão removidos permanentemente."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setResetModalOpen(false)}
              disabled={resetting}
            >
              Cancelar
            </Button>
            <Button variant="danger" onClick={handleResetWorkspace} loading={resetting}>
              {!resetting ? <RotateCcw className="h-4 w-4" /> : null}
              Limpar espa�o de trabalho
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-2.5 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-xs leading-relaxed text-red-600 dark:text-red-400">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Seu perfil, senha e preferências serão mantidos. Considere exportar seus dados antes de
            continuar.
          </p>
        </div>
      </Modal>

      <Modal
        open={deleteModalOpen}
        onClose={() => (deletingAccount ? undefined : setDeleteModalOpen(false))}
        title="Excluir conta"
        description="Esta ação é permanente e não pode ser desfeita."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setDeleteModalOpen(false)}
              disabled={deletingAccount}
            >
              Cancelar
            </Button>
            <Button variant="danger" onClick={handleDeleteAccount} loading={deletingAccount}>
              {!deletingAccount ? <Trash2 className="h-4 w-4" /> : null}
              Excluir definitivamente
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-xs leading-relaxed text-red-600 dark:text-red-400">
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Todas as suas páginas, metas, anotações e FSL serão apagados junto com a conta. Não há como
              recuperar depois.
            </p>
          </div>

          <div>
            <label htmlFor="delete-password" className="field-label">
              Confirme sua senha
            </label>
            <input
              id="delete-password"
              type="password"
              className="field"
              value={deletePassword}
              onChange={(event) => setDeletePassword(event.target.value)}
              autoComplete="current-password"
              placeholder="Digite sua senha"
            />
          </div>

          {feedback.account?.type === 'error' ? (
            <Feedback state={feedback.account} />
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
