import { ChatMessage, MessageRole } from '../types';
import jsPDF from 'jspdf';

export const downloadFile = (filename: string, content: string | Blob, mimeType: string) => {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';

  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const formatMarkdown = (messages: ChatMessage[], title: string, includeThinking: boolean): string => {
  const now = new Date().toLocaleString();
  let md = `# ${title}\n\n*Exported via AI Studio Obsidian*\n*Date: ${now}*\n\n---\n\n`;

  messages.forEach(msg => {
    const roleTitle = msg.role === MessageRole.USER ? '**User**' : '**Model**';
    const time = msg.timestamp ? ` · ${msg.timestamp}` : '';
    md += `### ${roleTitle}${time}\n\n`;

    if (includeThinking && msg.thinking) {
      // Obsidian callout, folded by default; renders as a plain blockquote elsewhere.
      md += `> [!abstract]- Thinking\n`;
      const thinkingLines = msg.thinking.split('\n').map(line => (line ? `> ${line}` : '>')).join('\n');
      md += `${thinkingLines}\n\n`;
    }

    if (msg.content) md += `${msg.content}\n\n`;
    md += `---\n\n`;
  });

  return md;
};

export const formatTxt = (messages: ChatMessage[], title: string, includeThinking: boolean): string => {
  const now = new Date().toLocaleString();
  let txt = `CHAT LOG: ${title}\nDate: ${now}\n========================================\n\n`;

  messages.forEach(msg => {
    const roleTitle = msg.role === MessageRole.USER ? 'USER' : 'MODEL';
    txt += msg.timestamp ? `[${roleTitle}] (${msg.timestamp})\n` : `[${roleTitle}]\n`;

    if (includeThinking && msg.thinking) {
      txt += `\n--- START THINKING ---\n${msg.thinking}\n--- END THINKING ---\n\n`;
    }

    txt += `${msg.content}\n\n----------------------------------------\n\n`;
  });

  return txt;
};

/* ------------------------------------------------------------------------ */
/* File names                                                                */
/* ------------------------------------------------------------------------ */

/** One safe file name for every format: letters and digits in any script, words joined by "_". */
export const fileSafeName = (title: string, fallback = 'chat_export'): string =>
  title
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}]+/gu, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase()
    .slice(0, 60)
    .replace(/_+$/, '') || fallback;

/* ------------------------------------------------------------------------ */
/* PDF                                                                       */
/* ------------------------------------------------------------------------ */

// jsPDF's built-in fonts (Helvetica, Courier) only cover Windows-1252. Anything
// else prints as garbage like "Ø=Ü:", so it is mapped, dropped or replaced first.
const WIN_ANSI_EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
const UNSUPPORTED = `[^\\t\\n\\x20-\\x7E\\xA0-\\xFF${WIN_ANSI_EXTRA}]`;
const UNSUPPORTED_RUN = new RegExp(`${UNSUPPORTED}(?:[\\s\\p{P}\\d]*${UNSUPPORTED})*`, 'gu');
const EMOJI_RUN = / ?(?:(?![\u00A9\u00AE\u2122])[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u200D\uFE0E\uFE0F\u20E3])+/gu;
const SYMBOL_MAP: Record<string, string> = {
  '\u202F': ' ', '\u2009': ' ', '\u2007': ' ', '\u2002': ' ', '\u2003': ' ',
  '\u200B': '', '\u200C': '', '\u200E': '', '\u200F': '', '\u2060': '',
  '\u2192': '->', '\u2190': '<-', '\u2194': '<->', '\u21D2': '=>', '\u21D0': '<=',
  '\u2264': '<=', '\u2265': '>=', '\u2260': '!=', '\u2248': '~', '\u2212': '-',
  '\u2010': '-', '\u2011': '-', '\u2012': '-', '\u2032': "'", '\u2033': '"',
  '\u2713': 'v', '\u2715': 'x', '\u2717': 'x', '\u221E': 'infinity'
};
const NON_LATIN_NOTE = '[non-Latin text: see the Markdown, TXT or JSON export]';

export const toPdfText = (text: string): string =>
  text
    .replace(/[\u2000-\u2BFF\u200B-\u200F\u202F\u2060]/g, ch => SYMBOL_MAP[ch] ?? ch)
    .replace(EMOJI_RUN, '')
    .replace(UNSUPPORTED_RUN, run => (/\p{L}/u.test(run) ? NON_LATIN_NOTE : '?'));

/** Inline Markdown to plain text: the PDF can't style inside a line. */
const plainInline = (text: string): string =>
  text
    .replace(/\[\^([^\]]+)\]:?/g, '[$1]')                      // footnotes
    .replace(/!?\[([^\]]*)\]\((\S+?)\)/g, (_m, label, url) => (label && label !== url ? `${label} (${url})` : url))
    .replace(/\*\*|~~|`/g, '')
    .replace(/(^|[\s(])\*(\S[^*]*?)\*/g, '$1$2')               // italics
    .replace(/\\([\\`*_{}[\]()#+\-.!|>~])/g, '$1');            // Markdown escapes

interface PdfStyle {
  font: 'helvetica' | 'courier';
  style: 'normal' | 'bold' | 'italic' | 'bolditalic';
  size: number;
  color: number;
  indent: number;
  bar: boolean;
}

export const buildPdf = (messages: ChatMessage[], title: string, includeThinking: boolean): jsPDF => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const maxLineWidth = pageWidth - margin * 2;
  let y = 20;

  const ensureSpace = (height: number) => {
    if (y + height > pageHeight - margin) {
      doc.addPage();
      y = 20;
    }
  };

  /** Wraps and writes one paragraph, breaking pages line by line. */
  const write = (text: string, s: PdfStyle) => {
    doc.setFont(s.font, s.style);
    doc.setFontSize(s.size);
    doc.setTextColor(s.color);
    const lineHeight = s.size * 0.48;
    const lines: string[] = doc.splitTextToSize(toPdfText(text), maxLineWidth - s.indent);
    for (const line of lines) {
      ensureSpace(lineHeight);
      if (s.bar) {
        doc.setDrawColor(215);
        doc.setLineWidth(0.8);
        doc.line(margin + 1.5, y - lineHeight * 0.75, margin + 1.5, y + lineHeight * 0.25);
      }
      doc.text(line, margin + s.indent, y);
      y += lineHeight;
    }
  };

  /** Renders a Markdown message block by block. `muted` is used for thinking. */
  const renderMarkdown = (md: string, muted: boolean) => {
    const baseIndent = muted ? 5 : 0;
    const base: PdfStyle = {
      font: 'helvetica', style: muted ? 'italic' : 'normal', size: muted ? 9 : 10,
      color: muted ? 105 : 20, indent: baseIndent, bar: muted
    };
    let inCode = false;
    let tableRows: string[][] = [];

    /** Draws the buffered Markdown table as a bordered grid with a bold header row. */
    const flushTable = () => {
      if (!tableRows.length) return;
      const rows = tableRows;
      tableRows = [];
      const cols = Math.max(...rows.map(r => r.length));
      const avail = maxLineWidth - baseIndent;
      const size = muted ? 8 : 8.5;
      const lineHeight = size * 0.45;
      const pad = 1.6;
      // Column widths follow each column's longest cell, with a floor so short columns stay readable.
      const longest = Array.from({ length: cols }, (_, c) =>
        Math.max(4, ...rows.map(r => toPdfText(plainInline(r[c] ?? '')).length)));
      const raw = longest.map(len => Math.max(avail * 0.1, len));
      const sum = raw.reduce((a, b) => a + b, 0);
      const widths = raw.map(w => (w / sum) * avail);

      y += 1;
      rows.forEach((row, rowIndex) => {
        const header = rowIndex === 0;
        doc.setFontSize(size);
        const cells = widths.map((w, c) => {
          const source = (row[c] ?? '').trim();
          const bold = header || /^\*\*[^*].*\*\*$/.test(source);
          doc.setFont('helvetica', bold ? 'bold' : 'normal');
          return { bold, lines: doc.splitTextToSize(toPdfText(plainInline(source)), w - pad * 2) as string[] };
        });
        const height = Math.max(1, ...cells.map(c => c.lines.length)) * lineHeight + pad * 2;
        let top = y - lineHeight * 0.75;
        if (top + height > pageHeight - margin) {
          doc.addPage();
          y = 20;
          top = y - lineHeight * 0.75;
        }
        let x = margin + baseIndent;
        cells.forEach((cell, c) => {
          doc.setDrawColor(205);
          doc.setLineWidth(0.2);
          if (header) {
            doc.setFillColor(240, 240, 240);
            doc.rect(x, top, widths[c], height, 'FD');
          } else {
            doc.rect(x, top, widths[c], height);
          }
          doc.setFont('helvetica', cell.bold ? 'bold' : 'normal');
          doc.setFontSize(size);
          doc.setTextColor(muted ? 90 : 20);
          cell.lines.forEach((line, i) => doc.text(line, x + pad, top + pad + lineHeight * (0.8 + i)));
          x += widths[c];
        });
        y = top + height + lineHeight * 0.75;
      });
      y += 2;
    };

    for (const raw of md.split('\n')) {
      if (!inCode && /^\s*\|.*\|\s*$/.test(raw)) {
        if (/^\s*\|?(\s*:?-{3,}:?\s*\|)+\s*(:?-{3,}:?)?\s*$/.test(raw)) continue; // separator row
        tableRows.push(raw.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map(cell => cell.trim()));
        continue;
      }
      flushTable();

      if (/^\s*(`{3,}|~{3,})/.test(raw)) {
        inCode = !inCode;
        y += 1.5;
        continue;
      }
      if (inCode) {
        write(raw.replace(/\t/g, '    ') || ' ', {
          font: 'courier', style: 'normal', size: 8.5, color: 55, indent: baseIndent + 4, bar: true
        });
        continue;
      }
      if (!raw.trim()) {
        y += 2.5;
        continue;
      }
      if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(raw)) {                              // horizontal rule
        ensureSpace(6);
        doc.setDrawColor(200);
        doc.setLineWidth(0.3);
        doc.line(margin + baseIndent, y - 1, pageWidth - margin, y - 1);
        y += 5;
        continue;
      }

      const heading = raw.match(/^(#{1,6})\s+(.*)$/);
      if (heading) {
        const level = heading[1].length;
        y += level <= 2 ? 3 : 1.5;
        write(plainInline(heading[2]), {
          ...base, style: muted ? 'bolditalic' : 'bold', size: muted ? 9.5 : [16, 13.5, 12, 11, 10.5, 10][level - 1]
        });
        y += 1;
        continue;
      }

      let text = raw;
      const style: PdfStyle = { ...base };

      const quote = text.match(/^\s*((?:>\s?)+)(.*)$/);
      if (quote) {
        const depth = (quote[1].match(/>/g) || []).length;
        text = quote[2];
        style.indent += depth * 5;
        style.style = 'italic';
        style.color = 80;
        style.bar = true;
        if (!text.trim()) {
          y += 2;
          continue;
        }
      }

      const item = text.match(/^(\s*)([-*+]|\d+[.)])\s+(\[[ xX]\]\s+)?(.*)$/);
      if (item) {
        const level = Math.floor(item[1].length / 2);
        const marker = /\d/.test(item[2]) ? item[2] : '•';
        const box = item[3] ? (/x/i.test(item[3]) ? '[x] ' : '[ ] ') : '';
        text = `${marker} ${box}${item[4]}`;
        style.indent += 3 + level * 5;
      }

      const wholeLineBold = /^\*\*[^*].*\*\*$/.test(text.trim());
      if (wholeLineBold) style.style = muted ? 'bolditalic' : 'bold';
      write(plainInline(text), style);
    }
    flushTable();
  };

  // Header
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0);
  const cleanTitle = toPdfText(title);
  const headerTitle = cleanTitle.length > 60 ? `${cleanTitle.substring(0, 60)}...` : cleanTitle;
  doc.text(headerTitle, margin, y);
  y += 8;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100);
  doc.text(`Exported: ${toPdfText(new Date().toLocaleString())}`, margin, y);
  y += 6;

  doc.setDrawColor(200);
  doc.setLineWidth(0.3);
  doc.line(margin, y, pageWidth - margin, y);
  y += 10;

  messages.forEach(msg => {
    const isUser = msg.role === MessageRole.USER;

    // Role label (kept with at least two lines of its message)
    ensureSpace(18);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(isUser ? 0 : 41, 128, 185);
    const label = isUser ? 'USER' : 'MODEL';
    doc.text(label, margin, y);
    const labelWidth = doc.getTextWidth(label);
    if (msg.timestamp) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(140);
      doc.text(toPdfText(msg.timestamp), margin + labelWidth + 3, y);
    }
    y += 7;

    if (includeThinking && msg.thinking) {
      write('Thinking', { font: 'helvetica', style: 'bold', size: 9, color: 120, indent: 5, bar: true });
      y += 1;
      renderMarkdown(msg.thinking, true);
      y += 5;
    }

    renderMarkdown(msg.content, false);
    y += 10;
  });

  return doc;
};

export const generatePdf = (
  messages: ChatMessage[],
  title: string,
  includeThinking: boolean,
  fileName = fileSafeName(title)
) => {
  buildPdf(messages, title, includeThinking).save(`${fileName}.pdf`);
};
