function collapseWhitespace(value: string): string {
  return value.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

function capitalizeFirst(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function formatTitle(value: string): string {
  return capitalizeFirst(collapseWhitespace(value));
}

export function formatPlainText(value: string): string {
  const normalized = value
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return normalized;
}

export function formatNoteFields(input: { title: string; content: string }) {
  return {
    title: formatTitle(input.title || 'Nova anotação'),
    content: formatPlainText(input.content),
  };
}

export function formatGoalFields(input: { title: string; description: string }) {
  return {
    title: formatTitle(input.title || 'Nova meta'),
    description: formatPlainText(input.description),
  };
}

type TipTapNode = {
  type?: string;
  text?: string;
  content?: TipTapNode[];
  attrs?: Record<string, unknown>;
  marks?: unknown[];
  [key: string]: unknown;
};

function isTextBlock(type?: string) {
  return type === 'paragraph' || type === 'heading' || type === 'blockquote';
}

function cleanText(text: string): string {
  return text.replace(/\u00A0/g, ' ').replace(/[ \t]{2,}/g, ' ');
}

function formatTipTapNode(node: TipTapNode): TipTapNode | null {
  if (!node || typeof node !== 'object') return null;

  if (node.type === 'text') {
    const text = cleanText(typeof node.text === 'string' ? node.text : '');
    if (!text) return null;
    return { ...node, text };
  }

  const content = Array.isArray(node.content)
    ? node.content
        .map(formatTipTapNode)
        .filter((child): child is TipTapNode => Boolean(child))
    : undefined;

  const next: TipTapNode = { ...node };
  if (content) next.content = content;

  if (next.type === 'paragraph' || next.type === 'heading') {
    const textContent = (next.content ?? [])
      .filter((c) => c.type === 'text' && typeof c.text === 'string')
      .map((c) => c.text as string)
      .join('');
    if (textContent.trim() === '' && (next.content ?? []).every((c) => c.type === 'text')) {
      next.content = [];
    }
  }

  return next;
}

function trimTrailingEmptyParagraphs(nodes: TipTapNode[]): TipTapNode[] {
  const result = [...nodes];
  while (result.length > 0) {
    const last = result[result.length - 1];
    if (last.type === 'paragraph' && (!last.content || last.content.length === 0)) {
      result.pop();
      continue;
    }
    break;
  }
  return result;
}

export function formatPageContent(content: string): string {
  if (!content) return content;
  let doc: TipTapNode | null = null;
  try {
    const parsed = JSON.parse(content);
    if (parsed && typeof parsed === 'object' && parsed.type === 'doc') doc = parsed as TipTapNode;
  } catch {
    return formatPlainText(content);
  }
  if (!doc) return formatPlainText(content);

  const formatted = formatTipTapNode(doc);
  if (!formatted || formatted.type !== 'doc') return content;

  const contentNodes = trimTrailingEmptyParagraphs(Array.isArray(formatted.content) ? formatted.content : []);
  formatted.content = contentNodes.length > 0 ? contentNodes : [{ type: 'paragraph' }];
  return JSON.stringify(formatted);
}
