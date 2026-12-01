import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as pdfjsLib from 'pdfjs-dist';
import PdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?worker';
import type { Goal, Note, PageDetail, PageSummary } from '../types';
import { GOAL_STATUS_META, NOTE_COLOR_META } from './utils';

let pdfWorker: Worker | null = null;

function getPdfWorker() {
  if (!pdfWorker) {
    pdfWorker = new PdfWorker();
  }
  return pdfWorker;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function escapeCsv(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r;]/.test(text) || /^\s|\s$/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function toCsv(rows: Record<string, unknown>[], columns: { key: string; label: string }[]) {
  const header = columns.map((c) => escapeCsv(c.label)).join(',');
  const body = rows.map((row) => columns.map((c) => escapeCsv(row[c.key])).join(',')).join('\n');
  return '\uFEFF' + header + '\n' + body;
}

function detectCsvDelimiter(input: string): ',' | ';' | '\t' {
  const firstLine = input.split('\n').find((line) => line.trim().length > 0) ?? '';
  const candidates: Array<',' | ';' | '\t'> = [',', ';', '\t'];
  let best: ',' | ';' | '\t' = ',';
  let bestScore = -1;

  for (const delimiter of candidates) {
    let inQuotes = false;
    let count = 0;
    for (let i = 0; i < firstLine.length; i++) {
      const ch = firstLine[i];
      const next = firstLine[i + 1];
      if (ch === '"' && inQuotes && next === '"') {
        i++;
        continue;
      }
      if (ch === '"') {
        inQuotes = !inQuotes;
        continue;
      }
      if (!inQuotes && ch === delimiter) count++;
    }
    if (count > bestScore) {
      bestScore = count;
      best = delimiter;
    }
  }

  return best;
}

export function parseCsv(text: string): Record<string, string>[] {
  let input = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  // Excel sometimes adds a "sep=;" or "sep=," first line
  const sepMatch = input.match(/^sep=(.)\n/i);
  let forcedDelimiter: ',' | ';' | '\t' | null = null;
  if (sepMatch) {
    const sep = sepMatch[1];
    if (sep === ',' || sep === ';' || sep === '\t') forcedDelimiter = sep;
    input = input.slice(sepMatch[0].length);
  }
  const delimiter = forcedDelimiter ?? detectCsvDelimiter(input);
  const rows: string[][] = [];
  let current = '';
  let row: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(current);
      current = '';
    } else if (ch === '\n') {
      row.push(current);
      if (row.some((cell) => cell.trim() !== '')) rows.push(row);
      row = [];
      current = '';
    } else {
      current += ch;
    }
  }

  row.push(current);
  if (row.some((cell) => cell.trim() !== '')) rows.push(row);
  if (rows.length === 0) return [];

  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((values) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = (values[idx] ?? '').trim();
    });
    return obj;
  });
}

function stamp() {
  return new Date().toISOString().slice(0, 10);
}

function extractTextFromTipTap(content: string): string {
  if (!content) return '';
  try {
    const doc = JSON.parse(content);
    const parts: string[] = [];
    const walk = (node: any) => {
      if (!node) return;
      if (typeof node.text === 'string') parts.push(node.text);
      if (Array.isArray(node.content)) node.content.forEach(walk);
      if (node.type === 'paragraph' || node.type === 'heading' || node.type === 'listItem') {
        parts.push('\n');
      }
    };
    walk(doc);
    return parts.join('').replace(/\n{3,}/g, '\n\n').trim();
  } catch {
    return content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
}

export function textToTipTap(text: string): string {
  const raw = text ?? '';
  if (!raw.trim()) return '';
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.type === 'doc') return raw;
  } catch {
    // plain text, convert below
  }
  const paragraphs = raw
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (paragraphs.length === 0) return '';
  return JSON.stringify({
    type: 'doc',
    content: paragraphs.map((p) => ({
      type: 'paragraph',
      content: [{ type: 'text', text: p }],
    })),
  });
}

function createPdf(title: string, subtitle: string) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 40;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(title, margin, 48);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(110);
  doc.text(subtitle, margin, 66);
  doc.setTextColor(30);
  return { doc, margin };
}

// ---------------- Goals ----------------

const GOAL_COLUMNS = [
  { key: 'title', label: 'Titulo' },
  { key: 'description', label: 'Descricao' },
  { key: 'status', label: 'Status' },
  { key: 'progress', label: 'Progresso' },
  { key: 'dueDate', label: 'Prazo' },
  { key: 'page', label: 'Pagina' },
  { key: 'createdAt', label: 'CriadoEm' },
];

function goalToRow(goal: Goal) {
  return {
    title: goal.title,
    description: goal.description || '',
    status: GOAL_STATUS_META[goal.status]?.label ?? goal.status,
    progress: `${goal.progress}%`,
    dueDate: goal.dueDate ? goal.dueDate.slice(0, 10) : '',
    page: goal.page?.title ?? '',
    createdAt: goal.createdAt.slice(0, 10),
  };
}

export function exportGoalsCsv(goals: Goal[]) {
  const csv = toCsv(goals.map(goalToRow), GOAL_COLUMNS);
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `metas-${stamp()}.csv`);
}

export function exportGoalsPdf(goals: Goal[]) {
  const { doc, margin } = createPdf('Goals - LifeOS', `Exportado em ${new Date().toLocaleDateString('pt-BR')} · ${goals.length} meta(s)`);
  autoTable(doc, {
    startY: 84,
    margin: { left: margin, right: margin },
    head: [GOAL_COLUMNS.map((c) => c.label)],
    body: goals.map((g) => GOAL_COLUMNS.map((c) => String((goalToRow(g) as any)[c.key] ?? ''))),
    styles: { fontSize: 9, cellPadding: 5, overflow: 'linebreak' },
    headStyles: { fillColor: [79, 94, 235] },
  });
  doc.save(`metas-${stamp()}.pdf`);
}

export interface ImportedGoal {
  title: string;
  description: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'DONE';
  progress: number;
  dueDate: string | null;
  pageTitle: string;
}

function normalizeStatus(value: string): ImportedGoal['status'] {
  const v = value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
  if (v.includes('conclu') || v === 'done') return 'DONE';
  if (v.includes('progres') || v === 'in_progress' || v === 'in progress') return 'IN_PROGRESS';
  return 'PENDING';
}

export function parseGoalsCsv(text: string): ImportedGoal[] {
  const rows = parseCsv(text);
  return rows
    .map((r) => {
      const title = r['Titulo'] || r['Título'] || r['title'] || r['Title'] || '';
      if (!title.trim()) return null;
      const rawProgress = (r['Progresso'] || r['progress'] || r['Progress'] || '0').replace('%', '');
      const progress = Math.min(100, Math.max(0, Number(rawProgress) || 0));
      const rawDate = r['Prazo'] || r['dueDate'] || r['Due Date'] || r['Data'] || '';
      const dueDate = rawDate ? new Date(rawDate.length === 10 ? `${rawDate}T12:00:00` : rawDate).toISOString() : null;
      return {
        title: title.trim(),
        description: (r['Descricao'] || r['Descrição'] || r['description'] || r['Description'] || '').trim(),
        status: normalizeStatus(r['Status'] || r['status'] || ''),
        progress,
        dueDate: dueDate && !Number.isNaN(new Date(dueDate).getTime()) ? dueDate : null,
        pageTitle: (r['Pagina'] || r['Página'] || r['page'] || r['Page'] || '').trim(),
      } as ImportedGoal;
    })
    .filter(Boolean) as ImportedGoal[];
}

// ---------------- Notes ----------------

const NOTE_COLUMNS = [
  { key: 'title', label: 'Titulo' },
  { key: 'content', label: 'Conteudo' },
  { key: 'color', label: 'Cor' },
  { key: 'pinned', label: 'Fixada' },
  { key: 'page', label: 'Pagina' },
  { key: 'createdAt', label: 'CriadoEm' },
];

function noteToRow(note: Note) {
  return {
    title: note.title,
    content: note.content,
    color: NOTE_COLOR_META[note.color]?.label ?? note.color,
    pinned: note.pinned ? 'Sim' : 'Nao',
    page: note.page?.title ?? '',
    createdAt: note.createdAt.slice(0, 10),
  };
}

export function exportNotesCsv(notes: Note[]) {
  const csv = toCsv(notes.map(noteToRow), NOTE_COLUMNS);
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `anotacoes-${stamp()}.csv`);
}

export function exportNotesPdf(notes: Note[]) {
  const { doc, margin } = createPdf('Anotacoes - LifeOS', `Exportado em ${new Date().toLocaleDateString('pt-BR')} · ${notes.length} anotacao(oes)`);
  autoTable(doc, {
    startY: 84,
    margin: { left: margin, right: margin },
    head: [NOTE_COLUMNS.map((c) => c.label)],
    body: notes.map((n) => NOTE_COLUMNS.map((c) => String((noteToRow(n) as any)[c.key] ?? ''))),
    styles: { fontSize: 9, cellPadding: 5, overflow: 'linebreak' },
    headStyles: { fillColor: [79, 94, 235] },
    columnStyles: { 1: { cellWidth: 180 } },
  });
  doc.save(`anotacoes-${stamp()}.pdf`);
}

export interface ImportedNote {
  title: string;
  content: string;
  color: Note['color'];
  pinned: boolean;
  pageTitle: string;
}

function normalizeNoteColor(value: string): Note['color'] {
  const v = value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
  if (v.includes('azul') || v === 'blue') return 'blue';
  if (v.includes('verd') || v === 'green') return 'green';
  if (v.includes('rosa') || v === 'pink') return 'pink';
  if (v.includes('rox') || v === 'purple') return 'purple';
  if (v.includes('cinza') || v === 'slate' || v.includes('gray')) return 'slate';
  return 'yellow';
}

export function parseNotesCsv(text: string): ImportedNote[] {
  const rows = parseCsv(text);
  return rows
    .map((r) => {
      const title = r['Titulo'] || r['Título'] || r['title'] || r['Title'] || '';
      const content = r['Conteudo'] || r['Conteúdo'] || r['content'] || r['Content'] || '';
      if (!title.trim() && !content.trim()) return null;
      const pinnedRaw = (r['Fixada'] || r['pinned'] || r['Pinned'] || '').toLowerCase();
      return {
        title: title.trim() || 'Anotação importada',
        content: content,
        color: normalizeNoteColor(r['Cor'] || r['color'] || r['Color'] || ''),
        pinned: ['sim', 'yes', 'true', '1'].includes(pinnedRaw),
        pageTitle: (r['Pagina'] || r['Página'] || r['page'] || r['Page'] || '').trim(),
      } as ImportedNote;
    })
    .filter(Boolean) as ImportedNote[];
}

// ---------------- Pages ----------------

const PAGE_COLUMNS = [
  { key: 'title', label: 'Titulo' },
  { key: 'icon', label: 'Icone' },
  { key: 'content', label: 'Conteudo' },
  { key: 'createdAt', label: 'CriadoEm' },
];

function pageToRow(page: PageSummary | PageDetail) {
  const content = 'content' in page ? extractTextFromTipTap(page.content) : '';
  return {
    title: page.title,
    icon: page.icon,
    content,
    createdAt: page.createdAt.slice(0, 10),
  };
}

export function exportPagesCsv(pages: (PageSummary | PageDetail)[]) {
  const csv = toCsv(pages.map(pageToRow), PAGE_COLUMNS);
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `paginas-${stamp()}.csv`);
}

export function exportPagesPdf(pages: (PageSummary | PageDetail)[]) {
  const { doc, margin } = createPdf('Paginas - LifeOS', `Exportado em ${new Date().toLocaleDateString('pt-BR')} · ${pages.length} pagina(s)`);
  autoTable(doc, {
    startY: 84,
    margin: { left: margin, right: margin },
    head: [PAGE_COLUMNS.map((c) => c.label)],
    body: pages.map((p) => PAGE_COLUMNS.map((c) => {
      const val = String((pageToRow(p) as any)[c.key] ?? '');
      return c.key === 'content' && val.length > 300 ? val.slice(0, 297) + '...' : val;
    })),
    styles: { fontSize: 9, cellPadding: 5, overflow: 'linebreak' },
    headStyles: { fillColor: [79, 94, 235] },
    columnStyles: { 2: { cellWidth: 260 } },
  });
  doc.save(`paginas-${stamp()}.pdf`);
}

export interface ImportedPage {
  title: string;
  icon: string;
  content: string;
}

export function parsePagesCsv(text: string): ImportedPage[] {
  const rows = parseCsv(text);
  return rows
    .map((r) => {
      const title = (r['Titulo'] || r['Título'] || r['title'] || r['Title'] || '').trim();
      if (!title) return null;
      return {
        title,
        icon: (r['Icone'] || r['Ícone'] || r['icon'] || r['Icon'] || '📄').trim() || '📄',
        content: (r['Conteudo'] || r['Conteúdo'] || r['content'] || r['Content'] || '').trim(),
      } as ImportedPage;
    })
    .filter(Boolean) as ImportedPage[];
}

export async function readFileAsText(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
  // If UTF-8 produced replacement chars, try common Latin encoding used by Excel/pt-BR.
  if (utf8.includes('\uFFFD')) {
    try {
      return new TextDecoder('windows-1252').decode(buffer);
    } catch {
      return utf8;
    }
  }
  return utf8;
}

async function extractPdfText(data: Uint8Array, options: Record<string, unknown> = {}): Promise<string> {
  const pdf = await pdfjsLib.getDocument({ data, ...options }).promise;
  const parts: string[] = [];
  const maxPages = Math.min(pdf.numPages, 40);
  for (let i = 1; i <= maxPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items
      .map((item: any) => ('str' in item ? String(item.str) : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (text) parts.push(text);
  }
  return parts.join('\n\n').trim();
}

export async function extractTextFromPdf(file: File): Promise<string> {
  const data = new Uint8Array(await file.arrayBuffer());

  try {
    const worker = getPdfWorker();
    return await extractPdfText(data, {
      worker: worker ? new pdfjsLib.PDFWorker({ port: worker as any }) : undefined,
    });
  } catch (workerError) {
    console.warn('[pdf-import] worker failed, retrying in main thread', workerError);
    pdfWorker = null;
    pdfjsLib.GlobalWorkerOptions.workerSrc = '';
    return await extractPdfText(data, { isEvalSupported: false } as any);
  }
}

export async function readImportFile(file: File): Promise<{ kind: 'csv' | 'pdf'; text: string }> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    return { kind: 'pdf', text: await extractTextFromPdf(file) };
  }
  return { kind: 'csv', text: await readFileAsText(file) };
}

export function parseSinglePageFromText(text: string, filename: string): ImportedPage {
  const clean = text.replace(/\s+/g, ' ').trim();
  const title = filename.replace(/\.(csv|pdf)$/i, '').replace(/[-_]+/g, ' ').trim() || 'Página importada';
  return { title, icon: '📄', content: clean };
}

export function parseSingleNoteFromText(text: string, filename: string): ImportedNote {
  const clean = text.trim();
  const title = filename.replace(/\.(csv|pdf)$/i, '').replace(/[-_]+/g, ' ').trim() || 'Anotação importada';
  return { title, content: clean, color: 'yellow', pinned: false, pageTitle: '' };
}

export function parseSingleGoalFromText(text: string, filename: string): ImportedGoal {
  const clean = text.replace(/\s+/g, ' ').trim();
  const title = filename.replace(/\.(csv|pdf)$/i, '').replace(/[-_]+/g, ' ').trim() || clean.slice(0, 80) || 'Meta importada';
  return {
    title,
    description: clean !== title ? clean.slice(0, 500) : '',
    status: 'PENDING',
    progress: 0,
    dueDate: null,
    pageTitle: '',
  };
}
