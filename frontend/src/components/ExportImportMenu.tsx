import { useEffect, useRef, useState } from 'react';
import { Download, FileDown, FileUp, Upload } from 'lucide-react';
import { cn } from '../lib/utils';
import { toast } from '../store/toast';

interface ExportImportMenuProps {
  onExportCsv?: () => void | Promise<void>;
  onExportPdf?: () => void | Promise<void>;
  onImportFile: (file: File) => void | Promise<void>;
  label?: string;
  disabled?: boolean;
  exportCsvLabel?: string;
  exportPdfLabel?: string;
  importLabel?: string;
}

export function ExportImportMenu({
  onExportCsv,
  onExportPdf,
  onImportFile,
  label,
  disabled,
  exportCsvLabel = 'Exportar CSV',
  exportPdfLabel = 'Exportar PDF',
  importLabel = 'Importar CSV/PDF',
}: ExportImportMenuProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const hasExport = !!onExportCsv || !!onExportPdf;
  const importOnly = !hasExport;
  const buttonLabel = label ?? (importOnly ? 'Importar CSV/PDF' : 'Importar / Exportar');

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  async function run(key: string, action: () => void | Promise<void>) {
    setBusy(key);
    try {
      await action();
      setOpen(false);
      if (key === 'csv-out' || key === 'pdf-out') {
        toast.success('Arquivo exportado com sucesso.');
      }
    } catch (error) {
      console.error('[export-import]', error);
      toast.error(error instanceof Error ? error.message : 'Não foi possível concluir a ação.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        disabled={disabled || busy !== null}
        onClick={() => (importOnly ? fileRef.current?.click() : setOpen((v) => !v))}
        className={cn(
          'inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-elevated px-3 text-sm font-medium text-ink transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:opacity-60',
        )}
        aria-haspopup={importOnly ? undefined : 'menu'}
        aria-expanded={importOnly ? undefined : open}
      >
        {importOnly ? <Upload className="h-4 w-4" /> : <Download className="h-4 w-4" />}
        {busy === 'csv-in' ? 'Importando…' : buttonLabel}
      </button>

      {open && hasExport ? (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-2 w-52 animate-scale-in overflow-hidden rounded-xl border border-line bg-elevated p-1 shadow-float"
        >
          {onExportCsv ? (
            <button
              type="button"
              role="menuitem"
              disabled={busy !== null}
              onClick={() => void run('csv-out', onExportCsv)}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] text-muted transition-colors hover:bg-line/30 hover:text-ink disabled:opacity-60"
            >
              <FileDown className="h-4 w-4" />
              {busy === 'csv-out' ? 'Exportando…' : exportCsvLabel}
            </button>
          ) : null}
          {onExportPdf ? (
            <button
              type="button"
              role="menuitem"
              disabled={busy !== null}
              onClick={() => void run('pdf-out', onExportPdf)}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] text-muted transition-colors hover:bg-line/30 hover:text-ink disabled:opacity-60"
            >
              <FileUp className="h-4 w-4" />
              {busy === 'pdf-out' ? 'Exportando…' : exportPdfLabel}
            </button>
          ) : null}
          <div className="my-1 h-px bg-line" />
          <button
            type="button"
            role="menuitem"
            disabled={busy !== null}
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] text-muted transition-colors hover:bg-line/30 hover:text-ink disabled:opacity-60"
          >
            <Upload className="h-4 w-4" />
            {busy === 'csv-in' ? 'Importando…' : importLabel}
          </button>
        </div>
      ) : null}

      <input
        ref={fileRef}
        type="file"
        accept=".csv,text/csv,.pdf,application/pdf"
        className="hidden"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          await run('csv-in', () => onImportFile(file));
        }}
      />
    </div>
  );
}
