import { Navigate } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, Loader2, LockKeyhole, Mail, Sparkles, Target, UserRound } from 'lucide-react';
import { ThemeToggle } from '../components/ThemeToggle';
import { useLoginController } from '../controllers/useLoginController';

const highlights = [
  { icon: BookOpen, title: 'Páginas que pensam com você', description: 'Escreva, organize e conecte metas sem trocar de ferramenta.' },
  { icon: Target, title: 'Metas com contexto', description: 'Cada objetivo vive dentro do plano que o justifica.' },
  { icon: CheckCircle2, title: 'Progresso visível', description: 'Um painel enxuto para decidir o próximo passo com clareza.' },
];

export function LoginPage() {
  const c = useLoginController();
  if (c.token) return <Navigate to="/" replace />;

  return (
    <div className="relative flex min-h-dvh bg-canvas">
      <div className="absolute right-4 top-4 z-20"><div className="rounded-lg border border-line bg-canvas/80 p-1 backdrop-blur"><ThemeToggle compact /></div></div>
      <div className="relative hidden w-[52%] flex-col justify-between overflow-hidden border-r border-line bg-sidebar p-12 lg:flex">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.35]" />
        <div className="pointer-events-none absolute -left-28 top-1/4 h-80 w-80 rounded-full bg-accent/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-0 h-72 w-72 rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="relative"><div className="flex items-center gap-2.5"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-indigo-600 text-accent-fg shadow-sm"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="12" r="2.4" fill="currentColor" /></svg></span><span className="text-lg font-semibold tracking-tight">LifeOS</span></div></div>
        <div className="relative max-w-md">
          <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">Clareza antes de velocidade</p>
          <h1 className="text-[2.6rem] font-semibold leading-[1.08] tracking-[-0.045em] text-ink">Menos abas.<br />Mais direção.</h1>
          <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-muted">Um sistema operacional pessoal para escrever com liberdade, organizar metas e acompanhar o que realmente importa.</p>
          <div className="mt-10 space-y-4">{highlights.map((item) => { const Icon = item.icon; return <div key={item.title} className="flex items-start gap-3.5"><span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-canvas/70 text-muted"><Icon className="h-4 w-4" /></span><div><p className="text-sm font-medium text-ink">{item.title}</p><p className="mt-0.5 text-xs leading-relaxed text-faint">{item.description}</p></div></div>; })}</div>
        </div>
        <div className="relative"><p className="text-xs text-faint">“O que é medido, melhora. O que é conectado a um propósito, transforma.”</p></div>
      </div>

      <div className="flex w-full flex-col items-center justify-center px-5 py-12 sm:px-10 lg:w-[48%]">
        <div className="w-full max-w-[380px] animate-fade-in">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-indigo-600 text-accent-fg"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="12" r="2.4" fill="currentColor" /></svg></span><span className="text-base font-semibold tracking-tight">LifeOS</span></div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em]">{c.mode === 'login' ? 'Bem-vindo de volta' : 'Crie seu espaço'}</h2>
          <p className="mt-1.5 text-sm text-muted">{c.mode === 'login' ? 'Entre para continuar de onde parou.' : 'Leva menos de um minuto para começar.'}</p>

          <form onSubmit={c.handleSubmit} className="mt-7 space-y-4">
            {c.mode === 'register' ? <div><label htmlFor="name" className="field-label">Seu nome</label><div className="relative"><UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" /><input id="name" className="field pl-9" value={c.name} onChange={(e) => c.setName(e.target.value)} placeholder="Como podemos te chamar?" autoComplete="name" required minLength={2} /></div></div> : null}
            <div><label htmlFor="email" className="field-label">E-mail</label><div className="relative"><Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" /><input id="email" type="email" className="field pl-9" value={c.email} onChange={(e) => c.setEmail(e.target.value)} placeholder="voce@email.com" autoComplete="email" required /></div></div>
            <div><label htmlFor="password" className="field-label">Senha</label><div className="relative"><LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" /><input id="password" type="password" className="field pl-9" value={c.password} onChange={(e) => c.setPassword(e.target.value)} placeholder={c.mode === 'register' ? 'Mínimo de 6 caracteres' : 'Sua senha'} autoComplete={c.mode === 'login' ? 'current-password' : 'new-password'} required minLength={c.mode === 'register' ? 6 : 1} /></div></div>
            {c.error ? <p className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-xs leading-relaxed text-red-600 dark:text-red-400">{c.error}</p> : null}
            <button type="submit" disabled={c.submitting} className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-fg shadow-sm transition-all hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-60">{c.submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{c.mode === 'login' ? 'Entrar' : 'Criar conta'}{!c.submitting ? <ArrowRight className="h-4 w-4" /> : null}</button>
          </form>

          <div className="my-5 flex items-center gap-3"><span className="h-px flex-1 bg-line" /><span className="text-[10px] font-medium uppercase tracking-wider text-faint">ou</span><span className="h-px flex-1 bg-line" /></div>
          <button type="button" onClick={c.handleDemo} disabled={c.submitting} className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-line bg-elevated text-sm font-medium text-ink transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:opacity-60"><Sparkles className="h-4 w-4 text-accent" />Explorar com a conta demo</button>
          <p className="mt-2 text-center text-[11px] text-faint">{c.DEMO_EMAIL} · {c.DEMO_PASSWORD}</p>
          <p className="mt-8 text-center text-xs text-muted">{c.mode === 'login' ? 'Ainda não tem uma conta?' : 'Já tem uma conta?'}{' '}<button type="button" onClick={c.switchMode} className="font-medium text-accent transition-opacity hover:opacity-80">{c.mode === 'login' ? 'Criar agora' : 'Entrar'}</button></p>
        </div>
      </div>
    </div>
  );
}
