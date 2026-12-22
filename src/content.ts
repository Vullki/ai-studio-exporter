declare const chrome: any;

/**
 * AI Studio Exporter: content script (v1.4.0 engine)
 *
 * Reads the conversation from AI Studio's own chat components and converts the
 * rendered DOM back into Markdown. Self-contained on purpose: MV3 content
 * scripts are classic scripts, so this file must not import anything.
 *
 * DOM map (verified on aistudio.google.com, 2026-12-22):
 *   ms-chat-turn > .chat-turn-container.(user|model)[.activity-trace-turn]
 *     .turn-content > .author-label .timestamp
 *                   > ms-prompt-chunk > ms-text-chunk            (the message)
 *                   > ms-prompt-chunk > ms-agent-activity-steps  (collapsed "Thought" row)
 *                   > ms-prompt-chunk > ms-thought-chunk         (the same, before December 2026)
 *                   > ms-prompt-chunk > ms-code-execution-chunk  (a program Gemini ran, or its output)
 *     .turn-action-strip-meta                                    (date and time)
 *   Turns are virtualized: a turn's content only exists while it is near the
 *   viewport, so each turn is scrolled into view before it is read. The text of
 *   an activity step only exists once its row has been opened.
 */

enum MessageRole {
  USER = 'user',
  MODEL = 'model',
  SYSTEM = 'system'
}

interface ChatMessage {
  role: MessageRole;
  content: string;
  thinking?: string;
  timestamp: string;
}

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/* ------------------------------------------------------------------------ */
/* DOM -> Markdown                                                           */
/* ------------------------------------------------------------------------ */

const SKIP_TAGS = new Set([
  'BUTTON', 'SVG', 'STYLE', 'SCRIPT', 'TEMPLATE', 'MAT-ICON', 'NOSCRIPT',
  'MS-CHAT-TURN-OPTIONS', 'INPUT', 'TEXTAREA'
]);

const BLOCK_TAGS = new Set([
  'P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'UL', 'OL', 'LI', 'BLOCKQUOTE',
  'TABLE', 'PRE', 'HR', 'MS-CODE-BLOCK'
]);

const BLOCK_SELECTOR =
  'p, h1, h2, h3, h4, h5, h6, ul, ol, li, blockquote, table, pre, hr, ' +
  'ms-code-block, ms-katex.display, .footnote-container';

const tagOf = (el: Element) => el.tagName.toUpperCase();

/** AI Studio routes every link through google.com/url?q=<target>; export the real target. */
const realHref = (href: string): string => {
  try {
    const url = new URL(href, location.href);
    if (/(^|\.)google\.[a-z.]+$/i.test(url.hostname) && url.pathname === '/url') {
      const target = url.searchParams.get('q') || url.searchParams.get('url');
      if (target && /^https?:\/\//i.test(target)) return target;
    }
  } catch {
    /* not a parseable URL: keep it as written */
  }
  return href;
};

const isSkipped = (el: Element): boolean =>
  SKIP_TAGS.has(tagOf(el)) ||
  el.classList.contains('material-symbols-outlined') ||
  el.classList.contains('mdc-checkbox') ||
  (el.getAttribute('aria-hidden') === 'true' && !el.closest('ms-katex'));

const isBlock = (node: Node): boolean => {
  if (node.nodeType !== Node.ELEMENT_NODE) return false;
  const el = node as Element;
  if (isSkipped(el)) return false;
  const tag = tagOf(el);
  if (BLOCK_TAGS.has(tag)) return true;
  if (tag === 'MS-KATEX') return el.classList.contains('display');
  if (el.classList.contains('footnote-container')) return true;
  // Wrappers (ms-cmark-node, div, span...) count as blocks when they hold blocks.
  return el.querySelector(BLOCK_SELECTOR) !== null;
};

const wrap = (marker: string, inner: string): string => {
  const trimmed = inner.trim();
  if (!trimmed) return inner;
  const lead = inner.match(/^\s*/)?.[0] ?? '';
  const trail = inner.match(/\s*$/)?.[0] ?? '';
  return `${lead}${marker}${trimmed}${marker}${trail}`;
};

const inlineCode = (text: string): string => {
  const runs: string[] = text.match(/`+/g) ?? [];
  const longest = runs.reduce((max, run) => Math.max(max, run.length), 0);
  const fence = '`'.repeat(longest + 1);
  const pad = text.startsWith('`') || text.endsWith('`') ? ' ' : '';
  return `${fence}${pad}${text}${pad}${fence}`;
};

const katexSource = (el: Element): string => {
  const annotation = el.querySelector('annotation[encoding="application/x-tex"]');
  return (annotation?.textContent ?? el.textContent ?? '').trim();
};

const checkboxLine = (el: Element): string => {
  const input = el.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
  const checked = input ? input.checked : el.className.includes('checkbox-checked');
  const label = el.querySelector('label') ?? el;
  return `[${checked ? 'x' : ' '}] ${renderInlineChildren(label).trim()}`;
};

const renderInlineChildren = (el: Element): string =>
  Array.from(el.childNodes).map(renderInline).join('');

const renderInline = (node: Node): string => {
  if (node.nodeType === Node.TEXT_NODE) {
    return (node.textContent ?? '').replace(/​/g, '').replace(/\s+/g, ' ');
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return '';
  const el = node as HTMLElement;
  if (isSkipped(el)) return '';
  const tag = tagOf(el);

  switch (tag) {
    case 'MS-KATEX': {
      const tex = katexSource(el);
      return el.classList.contains('display') ? `\n$$\n${tex}\n$$\n` : `$${tex}$`;
    }
    case 'CODE':
      return inlineCode(el.textContent ?? '');
    case 'STRONG':
    case 'B':
      return wrap('**', renderInlineChildren(el));
    case 'EM':
    case 'I':
      return wrap('*', renderInlineChildren(el));
    case 'S':
    case 'DEL':
    case 'STRIKE':
      return wrap('~~', renderInlineChildren(el));
    case 'A': {
      const label = renderInlineChildren(el).trim();
      const raw = el.getAttribute('href') ?? '';
      if (!raw || raw.startsWith('javascript:')) return label;
      const href = realHref(raw);
      const text = !label || label === raw ? href : label;
      return `[${text}](${href})`;
    }
    case 'SUP': {
      const text = (el.textContent ?? '').trim();
      return /^\d+$/.test(text) ? `[^${text}]` : `<sup>${text}</sup>`;
    }
    case 'SUB':
      return `<sub>${(el.textContent ?? '').trim()}</sub>`;
    case 'BR':
      return '  \n';
    case 'IMG': {
      const img = el as HTMLImageElement;
      const alt = img.alt || 'image';
      const src = img.getAttribute('src') ?? '';
      return src.startsWith('http') ? `![${alt}](${src})` : `[Image: ${alt}]`;
    }
    case 'MAT-CHECKBOX':
      return checkboxLine(el);
  }

  if (el.classList.contains('inline-code')) return inlineCode(el.textContent ?? '');
  if (el.style && el.style.fontStyle === 'italic') return wrap('*', renderInlineChildren(el));

  return renderInlineChildren(el);
};

/** Renders an element's children as a sequence of Markdown blocks. */
const renderContainer = (el: Element, separator = '\n\n'): string => {
  const out: string[] = [];
  let buffer = '';
  const flush = () => {
    // Drop trailing spaces, but keep a Markdown hard break (two or more spaces before a newline).
    const text = buffer.replace(/[ \t]+\n/g, m => (m.length >= 3 ? '  \n' : '\n')).trim();
    if (text) out.push(text);
    buffer = '';
  };

  for (const child of Array.from(el.childNodes)) {
    if (isBlock(child)) {
      flush();
      // Inside a list item, wrapper blocks stay tight so nested lists don't make the list "loose".
      const block = renderBlock(child as HTMLElement, separator === '\n' ? '\n' : '\n\n');
      if (block.trim()) out.push(block);
    } else {
      buffer += renderInline(child);
    }
  }
  flush();
  return out.join(separator);
};

const listItemsOf = (list: Element): Element[] => {
  const items: Element[] = [];
  const walk = (el: Element) => {
    for (const child of Array.from(el.children)) {
      const tag = tagOf(child);
      if (tag === 'LI' || tag === 'MAT-CHECKBOX') items.push(child);
      else if (tag === 'MS-CMARK-NODE' || tag === 'DIV') walk(child);
    }
  };
  walk(list);
  return items;
};

const indent = (text: string, spaces: number): string => {
  const pad = ' '.repeat(spaces);
  return text.split('\n').map((line, i) => (i === 0 || !line ? line : pad + line)).join('\n');
};

const renderList = (list: Element, ordered: boolean): string => {
  const start = parseInt(list.getAttribute('start') ?? '1', 10) || 1;
  return listItemsOf(list).map((item, i) => {
    const marker = ordered ? `${start + i}.` : '-';
    const body = tagOf(item) === 'MAT-CHECKBOX' ? checkboxLine(item) : renderContainer(item, '\n');
    return `${marker} ${indent(body, marker.length + 1)}`;
  }).join('\n');
};

const renderTable = (table: Element): string => {
  const rows = Array.from(table.querySelectorAll('tr')).map(row =>
    Array.from(row.querySelectorAll('th, td')).map(cell =>
      renderContainer(cell, ' ').replace(/\n+/g, '<br>').replace(/\|/g, '\\|').trim()
    )
  ).filter(row => row.length > 0);
  if (rows.length === 0) return '';

  const cols = Math.max(...rows.map(r => r.length));
  const line = (cells: string[]) =>
    `| ${Array.from({ length: cols }, (_, i) => cells[i] ?? '').join(' | ')} |`;
  const [header, ...body] = rows;
  return [line(header), `| ${Array(cols).fill('---').join(' | ')} |`, ...body.map(line)].join('\n');
};

const fenced = (code: string, lang: string): string => {
  const runs: string[] = code.match(/`{3,}/g) ?? [];
  const longest = runs.reduce((max, run) => Math.max(max, run.length), 0);
  const fence = '`'.repeat(Math.max(3, longest + 1));
  return `${fence}${lang}\n${code.replace(/\n+$/, '')}\n${fence}`;
};

const renderCodeBlock = (el: Element): string => {
  const title = el.querySelector('.title-text')?.textContent?.trim() ?? '';
  const lang = title.toLowerCase().replace(/[^a-z0-9+#._-]/g, '');
  const pre = el.querySelector('pre code') ?? el.querySelector('pre');
  return fenced(pre?.textContent ?? '', lang);
};

const renderBlock = (el: HTMLElement, separator = '\n\n'): string => {
  const tag = tagOf(el);
  switch (tag) {
    case 'P':
      return renderInlineChildren(el).trim();
    case 'H1': case 'H2': case 'H3': case 'H4': case 'H5': case 'H6':
      return `${'#'.repeat(Number(tag[1]))} ${renderInlineChildren(el).trim()}`;
    case 'HR':
      return '---';
    case 'BLOCKQUOTE':
      return renderContainer(el).split('\n').map(line => (line ? `> ${line}` : '>')).join('\n');
    case 'UL':
      return renderList(el, false);
    case 'OL':
      return renderList(el, true);
    case 'LI':
      return `- ${indent(renderContainer(el, '\n'), 2)}`;
    case 'TABLE':
      return renderTable(el);
    case 'MS-CODE-BLOCK':
      return renderCodeBlock(el);
    case 'PRE':
      return fenced(el.textContent ?? '', '');
    case 'MS-KATEX':
      return `$$\n${katexSource(el)}\n$$`;
  }
  if (el.classList.contains('footnote-container')) {
    const sup = el.querySelector('sup');
    const id = (sup?.textContent ?? '').trim();
    const clone = el.cloneNode(true) as HTMLElement;
    clone.querySelector('sup')?.remove();
    const text = renderContainer(clone, ' ').trim();
    return /^\d+$/.test(id) ? `[^${id}]: ${text}` : text;
  }
  return renderContainer(el, separator);
};

const toMarkdown = (root: Element): string =>
  renderContainer(root)
    .replace(/\n{3,}/g, '\n\n')
    .trim();

/* ------------------------------------------------------------------------ */
/* Turn reading                                                              */
/* ------------------------------------------------------------------------ */

const joinText = (...parts: (string | undefined)[]): string | undefined =>
  parts.filter(Boolean).join('\n\n') || undefined;

const turnContent = (turn: Element) => turn.querySelector('.turn-content');

const isRendered = (turn: Element): boolean => {
  const content = turnContent(turn);
  if (!content) return false;
  return Array.from(content.children).some(child =>
    !child.classList.contains('author-label') && (child.textContent ?? '').trim().length > 0 ||
    child.querySelector('img, ms-katex, ms-code-block') !== null
  );
};

/** AI Studio leaves a turn completely empty until it draws it. */
const isDrawn = (turn: Element): boolean => (turnContent(turn)?.childElementCount ?? 0) > 0;

/**
 * Scrolls a virtualized turn into view and waits until its content is rendered and stable.
 * A chat that has just opened can jump back to its end, so an empty turn is scrolled to again
 * every half second. It gets 10 seconds to be drawn, then 3 for its text to settle.
 * Returns false if AI Studio never drew it.
 */
const renderTurn = async (turn: HTMLElement): Promise<boolean> => {
  let deadline = Date.now() + 10000;
  let scrolledAt = 0;
  let drawn = false;
  let lastLength = -1;
  while (Date.now() < deadline) {
    if (!drawn && Date.now() - scrolledAt > 500) {
      turn.scrollIntoView({ block: 'start' });
      scrolledAt = Date.now();
    }
    await sleep(75);
    if (!drawn && isDrawn(turn)) {
      drawn = true;
      deadline = Date.now() + 3000;
    }
    if (!isRendered(turn)) continue;
    const length = (turnContent(turn)?.textContent ?? '').length;
    if (length === lastLength) return true;
    lastLength = length;
  }
  return isDrawn(turn);
};

/** Reads the older "Thoughts" panel. Null means the text never loaded. */
const readThinking = async (thought: Element): Promise<string | null> => {
  const panel = thought.querySelector('mat-expansion-panel');
  const header = panel?.querySelector('mat-expansion-panel-header') as HTMLElement | null;
  if (!panel || !header) return null;

  const wasExpanded = panel.classList.contains('mat-expanded');
  if (!wasExpanded) header.click();

  let text: string | null = null;
  for (let i = 0; i < 40; i++) {
    const chunk = panel.querySelector('ms-text-chunk');
    if (chunk && (chunk.textContent ?? '').trim()) {
      await sleep(100);
      text = toMarkdown(chunk);
      break;
    }
    await sleep(75);
  }

  if (!wasExpanded) header.click();
  return text;
};

/** Reads an activity block's steps, then closes the rows it had to open. Null means the text never loaded. */
const readActivity = async (block: Element): Promise<string | null> => {
  const opened: HTMLElement[] = [];
  const openRows = (selector: string) =>
    block.querySelectorAll<HTMLElement>(`${selector}[aria-expanded="false"]`).forEach(row => {
      if (opened.includes(row)) return;
      row.click();
      opened.push(row);
    });
  const details = () => Array.from(block.querySelectorAll('.step-detail-container'));

  openRows('.steps-header');
  let lastLength = 0;
  let stable = 0;
  for (let i = 0; i < 40; i++) {
    openRows('.tool-summary-row');
    await sleep(75);
    const lengths = details().map(detail => (detail.textContent ?? '').trim().length);
    const total = lengths.reduce((sum, length) => sum + length, 0);
    stable = total === lastLength ? stable + 1 : 0;
    lastLength = total;
    // A step can have no text of its own, so don't wait the full time for it.
    if (total > 0 && stable >= (lengths.every(Boolean) ? 1 : 10)) break;
  }

  const loaded = lastLength > 0 || details().length === 0;
  const text = Array.from(block.querySelectorAll('.step-item')).map(step => {
    const title = step.querySelector('.tool-primary')?.textContent?.trim();
    const detail = step.querySelector('.step-detail-container');
    return joinText(title && `**${title}**`, detail ? toMarkdown(detail) : '');
  }).filter(Boolean).join('\n\n');

  opened.reverse().forEach(row => row.click());
  return loaded ? text : null;
};

/** Expands collapsed code blocks so their source is in the DOM. Returns a function that restores them. */
const expandCodeBlocks = async (turn: Element): Promise<() => void> => {
  const opened: HTMLElement[] = [];
  turn.querySelectorAll('ms-code-block mat-expansion-panel:not(.mat-expanded)').forEach(panel => {
    const header = panel.querySelector('mat-expansion-panel-header') as HTMLElement | null;
    if (header) {
      header.click();
      opened.push(header);
    }
  });
  if (opened.length) await sleep(300);
  return () => opened.forEach(header => header.click());
};

const describeAttachment = (chunk: Element): string => {
  const img = chunk.querySelector('img') as HTMLImageElement | null;
  const label = (chunk.textContent ?? '').replace(/\s+/g, ' ').trim() ||
    img?.alt || chunk.getAttribute('aria-label') || 'file';
  return `[Attachment: ${label.slice(0, 200)}]`;
};

/** A program Gemini ran, or what it printed: the title says which. */
const readCodeRun = (run: Element): string =>
  Array.from(run.querySelectorAll('ms-code-block')).map(block => {
    const title = block.querySelector('.title-text')?.textContent?.trim();
    const code = block.querySelector('pre')?.textContent ?? '';
    return joinText(title && `**${title}**`, code.trim() && fenced(code, ''));
  }).filter(Boolean).join('\n\n');

const MESSAGE_MISSING = '[This message did not load in AI Studio, so it is missing from this export.]';
const THINKING_MISSING = '[The thinking did not load in AI Studio, so it is missing from this export.]';

/** The action strip has the date and time; the label above the message only has the time, and not always. */
const readTime = (turn: Element): string => {
  // The strip can also say how long the answer took ("8:18 AM · 20.2s"); only its first part is the time.
  const strip = turn.querySelector('.turn-action-strip-meta')?.textContent?.split('·')[0].trim() ?? '';
  if (/\d{1,2}[:.]\d{2}/.test(strip)) return strip;
  return turnContent(turn)?.querySelector('.author-label .timestamp')?.textContent?.trim() ?? '';
};

const readTurn = async (
  turn: HTMLElement,
  includeThinking: boolean,
  report: { missing: number }
): Promise<ChatMessage | null> => {
  const container = turn.querySelector('.chat-turn-container');
  const role = container?.classList.contains('user') ? MessageRole.USER : MessageRole.MODEL;

  const drawn = await renderTurn(turn);
  const content = turnContent(turn);
  if (!content) return null;
  if (!drawn) {
    const thoughtOnly = !!container?.classList.contains('activity-trace-turn');
    if (thoughtOnly && !includeThinking) return null;
    report.missing++;
    return thoughtOnly
      ? { role, content: '', thinking: THINKING_MISSING, timestamp: '' }
      : { role, content: MESSAGE_MISSING, timestamp: '' };
  }

  const restoreCode = await expandCodeBlocks(turn);
  const timestamp = readTime(turn);
  const parts: string[] = [];
  const thoughts: string[] = [];
  let hasThinking = false;

  for (const child of Array.from(content.children)) {
    if (child.classList.contains('author-label')) continue;

    const chunks = tagOf(child) === 'MS-PROMPT-CHUNK' ? [child] : Array.from(child.querySelectorAll('ms-prompt-chunk'));
    if (chunks.length === 0) {
      const text = toMarkdown(child);
      if (text) parts.push(text);
      continue;
    }

    for (const chunk of chunks) {
      const activity = chunk.querySelector('ms-agent-activity-steps');
      const thought = activity ?? chunk.querySelector('ms-thought-chunk');
      if (thought) {
        hasThinking = true;
        if (includeThinking) {
          const text = await (activity ? readActivity(activity) : readThinking(thought));
          if (text === null) report.missing++;
          const thinking = text ?? THINKING_MISSING;
          if (thinking) thoughts.push(thinking);
        }
        continue;
      }
      const textChunk = chunk.querySelector('ms-text-chunk');
      const codeRun = chunk.querySelector('ms-code-execution-chunk');
      const text = textChunk ? toMarkdown(textChunk) : codeRun ? readCodeRun(codeRun) : describeAttachment(chunk);
      if (text) parts.push(text);
    }
  }

  restoreCode();

  let body = parts.join('\n\n').trim();
  if (!body && !hasThinking) {
    report.missing++;
    body = MESSAGE_MISSING;
  }
  const thinking = thoughts.join('\n\n').trim();

  // Empty turns are kept here so their timestamp can be carried; foldThoughtTurns drops them.
  return {
    role,
    content: body,
    thinking: includeThinking && thinking ? thinking : undefined,
    timestamp
  };
};

/**
 * AI Studio shows a model's thoughts as their own turn (which carries the timestamp),
 * followed by the answer turn. Fold the thought turn into the answer that follows,
 * and drop turns that ended up empty.
 */
const foldThoughtTurns = (messages: ChatMessage[]): ChatMessage[] => {
  const result: ChatMessage[] = [];
  let carry: ChatMessage | null = null;

  for (const msg of messages) {
    if (msg.role === MessageRole.MODEL && !msg.content) {
      if (carry) {
        carry.thinking = joinText(carry.thinking, msg.thinking);
        carry.timestamp = carry.timestamp || msg.timestamp;
      } else {
        carry = { ...msg };
      }
      continue;
    }
    if (carry) {
      if (msg.role === MessageRole.MODEL) {
        msg.thinking = joinText(carry.thinking, msg.thinking);
        msg.timestamp = msg.timestamp || carry.timestamp;
      } else if (carry.thinking) {
        result.push(carry);
      }
      carry = null;
    }
    if (msg.content || msg.thinking) result.push(msg);
  }
  if (carry?.thinking) result.push(carry);
  return result;
};

const scrapeChat = async (includeThinking: boolean): Promise<{ messages: ChatMessage[]; missing: number }> => {
  const turns = Array.from(document.querySelectorAll('ms-chat-turn')) as HTMLElement[];
  const report = { missing: 0 };

  const scroller = document.querySelector('ms-autoscroll-container') as HTMLElement | null;
  const savedScroll = scroller?.scrollTop ?? null;

  const messages: ChatMessage[] = [];
  try {
    for (const turn of turns) {
      const msg = await readTurn(turn, includeThinking, report);
      if (msg) messages.push(msg);
    }
  } finally {
    if (scroller && savedScroll !== null) scroller.scrollTop = savedScroll;
  }
  return { messages: foldThoughtTurns(messages), missing: report.missing };
};

/** What AI Studio shows while the heading or the tab doesn't carry the chat's own name. */
const NOT_A_NAME = /^(playground|google ai studio)$/i;

const getTitle = (): string => {
  const selectors = ['h1.mode-title', '.page-title', 'input[aria-label="Rename prompt"]', 'header h1'];
  for (const selector of selectors) {
    const el = document.querySelector(selector) as HTMLInputElement | HTMLElement | null;
    if (!el) continue;
    const raw = 'value' in el && typeof el.value === 'string' && el.value ? el.value : el.textContent ?? '';
    const text = raw.replace(/\bedit\b\s*$/, '').trim();
    if (text && !NOT_A_NAME.test(text)) return text;
  }
  const tabName = document.title.replace(/\s*[|-]\s*Google AI Studio\s*$/, '').trim();
  return tabName && !NOT_A_NAME.test(tabName) ? tabName : 'AI Studio Chat';
};

let busy = false;

chrome.runtime.onMessage.addListener((request: any, _sender: any, sendResponse: any) => {
  if (request?.type !== 'EXTRACT_CHAT') return false;
  if (busy) {
    sendResponse({ success: false, error: 'An export is already running in this tab.' });
    return false;
  }
  busy = true;
  (async () => {
    try {
      const { messages, missing } = await scrapeChat(!!request.includeThinking);
      if (messages.length === 0) {
        sendResponse({ success: false, error: 'No conversation found. Open a chat in AI Studio and try again.' });
      } else {
        sendResponse({ success: true, data: messages, title: getTitle(), missing });
      }
    } catch (e) {
      sendResponse({ success: false, error: (e as Error).message });
    } finally {
      busy = false;
    }
  })();
  return true; // keep the channel open for the async reply
});
