import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '../components/Button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-6 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface text-muted">
        <Compass className="h-5 w-5" />
      </div>
      <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-faint">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Esta página não existe.</h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
        O caminho pode ter mudado ou a página foi removida. Volte para o seu painel e continue de
        lá.
      </p>
      <Link to="/" className="mt-6">
        <Button>Voltar para o Dashboard</Button>
      </Link>
    </div>
  );
}
