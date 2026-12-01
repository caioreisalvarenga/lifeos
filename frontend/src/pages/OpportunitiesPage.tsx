import { Plus, TrendingUp } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { Button } from '../components/Button';

export function OpportunitiesPage() {
  return (
    <div className="mx-auto max-w-6xl animate-fade-in px-5 py-8 sm:px-8 lg:py-12">
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-faint">
            <TrendingUp className="h-3.5 w-3.5" />
            Oportunidades de renda
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em]">Oportunidades</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Acompanhe oportunidades de ganhar dinheiro, avalie ideias e transforme-as em ação.
          </p>
        </div>
        <Button disabled title="Em breve">
          <Plus className="h-4 w-4" />
          Nova oportunidade
        </Button>
      </header>

      <section className="mt-8">
        <EmptyState
          icon={TrendingUp}
          title="Nenhuma oportunidade ainda"
          description="Use este espaço para registrar formas de ganhar dinheiro — freelas, projetos paralelos, negócios ou ideias que valem explorar."
          className="py-16"
        />
      </section>
    </div>
  );
}
