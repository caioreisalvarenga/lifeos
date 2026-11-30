import { Link } from 'react-router-dom';
import { ArrowUpRight, Pin, StickyNote, Trash2 } from 'lucide-react';
import type { Note } from '../types';
import { NOTE_COLOR_META, cn, timeAgo } from '../lib/utils';

interface NoteCardProps {
  note: Note;
  onDelete?: (note: Note) => void;
  compact?: boolean;
  showPage?: boolean;
}

export function NoteCard({ note, onDelete, compact = false, showPage = true }: NoteCardProps) {
  const meta = NOTE_COLOR_META[note.color] ?? NOTE_COLOR_META.yellow;
  const preview = note.content.trim().replace(/\s+/g, ' ');

  if (compact) {
    return (
      <div className="group relative">
        <Link
          to={`/notes/${note.id}`}
          onKeyDown={(event) => {
            if ((event.key === 'Delete' || event.key === 'Backspace') && onDelete) {
              event.preventDefault();
              onDelete(note);
            }
          }}
          className="flex items-start gap-2 rounded-lg border border-line/70 bg-canvas/40 px-2.5 py-2 pr-7 transition-colors hover:bg-line/30"
          title={note.title}
        >
          <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', meta.dot)} />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1">
              <span className="truncate text-[12px] font-medium text-ink">{note.title}</span>
              {note.pinned ? (
                <Pin className="h-2.5 w-2.5 shrink-0 fill-current text-accent" />
              ) : null}
            </span>
            <span className="mt-0.5 block truncate text-[10px] text-faint">
              {showPage ? (note.page ? `${note.page.icon} ${note.page.title}` : 'Avulsa') : 'Anotação'}
              {` · ${timeAgo(note.updatedAt)}`}
            </span>
          </span>
          <ArrowUpRight className="mt-0.5 h-3 w-3 shrink-0 text-faint opacity-0 transition-opacity group-hover:opacity-100" />
        </Link>

        {onDelete ? (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              onDelete(note);
            }}
            className="absolute right-1 top-1 inline-flex h-8 w-8 items-center justify-center rounded-md text-faint opacity-100 transition-all hover:bg-red-500/10 hover:text-red-500 focus-visible:opacity-100 sm:h-7 sm:w-7 sm:opacity-0 sm:group-hover:opacity-100"
            aria-label={`Excluir anotação ${note.title}`}
            title="Excluir anotação"
          >
            <Trash2 className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="group relative h-full">
      <Link
        to={`/notes/${note.id}`}
        onKeyDown={(event) => {
          if ((event.key === 'Delete' || event.key === 'Backspace') && onDelete) {
            event.preventDefault();
            onDelete(note);
          }
        }}
        className={cn(
          'flex h-full flex-col rounded-xl border p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
          meta.card,
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-canvas/70 text-muted shadow-sm">
            <StickyNote className="h-5 w-5" />
          </span>
          <div className="flex items-center gap-1.5">
            {note.pinned ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-1.5 py-0.5 text-[10px] font-medium text-accent">
                <Pin className="h-2.5 w-2.5 fill-current" />
                Fixada
              </span>
            ) : null}
            <ArrowUpRight className="mt-1 hidden h-4 w-4 text-faint transition-opacity group-hover:opacity-100 sm:block sm:opacity-0" />
          </div>
        </div>

        <h3 className="mt-4 line-clamp-2 text-[15px] font-semibold leading-snug tracking-tight text-ink">
          {note.title}
        </h3>

        <p className="mt-1 text-xs text-faint">Editada {timeAgo(note.updatedAt)}</p>

        {preview ? (
          <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-muted">{preview}</p>
        ) : (
          <p className="mt-3 text-[11px] italic text-faint">Sem conteúdo</p>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-5">
          {note.page ? (
            <span
              className={cn(
                'inline-flex max-w-full items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium',
                meta.chip,
              )}
              title={`Página: ${note.page.title}`}
            >
              <span>{note.page.icon}</span>
              <span className="truncate">{note.page.title}</span>
            </span>
          ) : (
            <span className="rounded bg-black/5 px-1.5 py-0.5 text-[10px] font-medium text-muted dark:bg-white/10">
              Avulsa
            </span>
          )}
        </div>
      </Link>

      {onDelete ? (
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            onDelete(note);
          }}
          className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-lg text-faint opacity-100 transition-all hover:bg-red-500/10 hover:text-red-500 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 sm:h-8 sm:w-8 sm:opacity-0 sm:group-hover:opacity-100"
          aria-label={`Excluir anotação ${note.title}`}
          title="Excluir anotação"
        >
          <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
        </button>
      ) : null}
    </div>
  );
}
