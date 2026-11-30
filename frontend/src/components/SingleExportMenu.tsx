import { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { cn } from '../lib/utils';

interface SingleExportMenuProps {
  onExportCsv: () => void | Promise<void>;
  onExportPdf: () => void | Promise<void>;
  className?: string;
}

export function SingleExportMenu({ onExportCsv, onExportPdf, className }: SingleExportMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  return (
    <div ref={ref} className={cn('relative', className)}>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className="rounded-md p-1.5 text-faint transition-all hover:bg-accent/10 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
        aria-label="Exportar"
        title="Exportar"
      >
        <Download className="h-3.5 w-3.5" />
      </button>
      {open ? (
        <div className="absolute right-0 top-full z-30 mt-1 w-36 overflow-hidden rounded-lg border border-line bg-elevated p-1 shadow-float">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setOpen(false);
              void onExportCsv();
            }}
            className="flex w-full rounded-md px-2 py-1.5 text-left text-[11px] text-muted hover:bg-line/30 hover:text-ink"
          >
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setOpen(false);
              void onExportPdf();
            }}
            className="flex w-full rounded-md px-2 py-1.5 text-left text-[11px] text-muted hover:bg-line/30 hover:text-ink"
          >
            Exportar PDF
          </button>
        </div>
      ) : null}
    </div>
  );
}
