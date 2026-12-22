// Runs the real src/content.ts against saved copies of AI Studio's markup.
// When Google changes the page: save the new structure in fixtures/ (made-up text only) and add it here.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { transformWithEsbuild } from 'vite';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const { code: script } = await transformWithEsbuild(await read('../src/content.ts'), 'content.ts', { target: 'es2022' });
const NEW = await read('./fixtures/ai-studio-2026-12.html');
const OLD = await read('./fixtures/ai-studio-2026-11.html');

/**
 * Loads a fixture the way AI Studio shows it: a turn is empty until it is scrolled to, and the
 * thinking only exists once its row is open. `turns` bends one turn, by index:
 * { after: ms }, { textAfter: ms more until its text is there }, { never: true },
 * { onVisit: nth scroll that draws it }, for when AI Studio jumps back to the end of the chat.
 */
function openChat(html, { turns = {}, edit } = {}) {
  const { window } = new JSDOM(html, { url: 'https://aistudio.google.com/prompts/test', runScripts: 'outside-only' });
  const { document } = window;
  edit?.(document);
  const page = { document, clicks: 0, visits: [] };

  for (const row of document.querySelectorAll('.steps-header, .tool-summary-row, ms-thought-chunk mat-expansion-panel-header')) {
    const panel = row.closest('mat-expansion-panel');
    const box = panel ? panel.querySelector('.mat-expansion-panel-content') : null;
    const isOpen = () => (panel ? panel.classList.contains('mat-expanded') : row.getAttribute('aria-expanded') === 'true');
    const holder = panel ? box : row.closest('ms-agent-activity-steps');
    const texts = [...holder.querySelectorAll(panel ? 'ms-text-chunk' : '.thought-detail-text')].map(el => [el, el.parentElement]);
    if (!isOpen()) texts.forEach(([el]) => el.remove());
    row.addEventListener('click', () => {
      page.clicks++;
      if (panel) panel.classList.toggle('mat-expanded');
      else row.setAttribute('aria-expanded', String(!isOpen()));
      if (isOpen()) window.setTimeout(() => texts.forEach(([el, parent]) => parent.append(el)), 40);
    });
  }

  document.querySelectorAll('ms-chat-turn').forEach((turn, index) => {
    const { after = 10, textAfter = 0, onVisit = 1, never = false } = turns[index] ?? {};
    const content = turn.querySelector('.turn-content');
    const strip = turn.querySelector('.turn-action-strip');
    const drawn = [...content.childNodes];
    content.replaceChildren();
    strip?.remove();
    page.visits[index] = 0;
    turn.scrollIntoView = () => {
      if (++page.visits[index] !== onVisit || never) return;
      window.setTimeout(() => {
        content.append(...drawn);
        if (textAfter) {
          const chunk = content.querySelector('ms-text-chunk');
          const text = [...chunk.childNodes];
          chunk.replaceChildren();
          window.setTimeout(() => chunk.append(...text), textAfter);
        }
        if (strip) turn.querySelector('.chat-turn-container').append(strip);
      }, after);
    };
  });

  let listener;
  window.chrome = { runtime: { onMessage: { addListener: fn => { listener = fn; } } } };
  window.eval(script);
  page.export = async includeThinking => {
    const reply = await new Promise(resolve => listener({ type: 'EXTRACT_CHAT', includeThinking }, {}, resolve));
    return JSON.parse(JSON.stringify(reply)); // as Chrome passes it to the popup
  };
  return page;
}

const TEXT = [
  ['user', 'How do I bake **bread**?'],
  ['model', '## Steps\n\n1. Mix\n2. Bake\n\n| Item | g |\n| --- | --- |\n| Flour | 500 |'],
  ['user', '[Attachment: oven.pdf]\n\nIs this oven fine?'],
  ['model', 'Yes.']
];
// Only in the December layout: Gemini ran a program.
const RUN = [
  ['user', 'Add up the flour.'],
  ['model', '**Executable code**\n\n```\nflour = [500, 250]\nif sum(flour) > 700:\n    print(sum(flour))\n```'],
  ['model', '**Code execution result**\n\n```\n750\n```']
];
const THINKING = '**Defined the Loaf**\n\nStart with flour.\n\n**Checking the Oven**\n\nIt must be `hot`.';
const text = reply => reply.data.map(m => [m.role, m.content]);
const thinking = reply => reply.data.map(m => m.thinking);

for (const [layout, html, all, times] of [
  ['December 2026', NEW, [...TEXT, ...RUN], ['Nov 29, 7:01 PM', 'Nov 29, 7:02 PM', 'Nov 29, 7:05 PM', '7:05 PM', ...Array(3).fill('Nov 29, 7:06 PM')]],
  ['November 2026', OLD, TEXT, ['7:01 PM', '7:02 PM', '7:05 PM', '7:05 PM']]
]) {
  describe(`${layout} layout`, { concurrency: true }, () => {
    test('exports every message in order, thinking with its own answer', async () => {
      const page = openChat(html);
      const reply = await page.export(true);
      assert.deepEqual(text(reply), all);
      assert.deepEqual(thinking(reply), all.map((_, i) => (i === 1 ? THINKING : undefined)));
      assert.equal(reply.missing, 0);
    });

    test('leaves thinking out, and its row alone, when reasoning is off', async () => {
      const page = openChat(html);
      const reply = await page.export(false);
      assert.deepEqual(text(reply), all);
      assert.deepEqual(thinking(reply), all.map(() => undefined));
      assert.equal(page.clicks, 0);
    });

    test('closes the thinking row it opened', async () => {
      const page = openChat(html);
      await page.export(true);
      assert.equal(page.clicks, 2);
      assert.equal(page.document.querySelector('.steps-header[aria-expanded="true"], ms-thought-chunk .mat-expanded'), null);
    });

    test('marks and counts thinking whose text never arrives', async () => {
      const edit = doc => doc.querySelector('.thought-detail-text, mat-expansion-panel ms-text-chunk').replaceChildren();
      const reply = await openChat(html, { edit }).export(true);
      assert.match(reply.data[1].thinking, /^\[The thinking did not load/);
      assert.equal(reply.data[1].content, TEXT[1][1]);
      assert.equal(reply.missing, 1);
    });

    test('reads message times', async () => {
      assert.deepEqual((await openChat(html).export(true)).data.map(m => m.timestamp), times);
    });
  });
}

describe('messages AI Studio is slow to draw', { concurrency: true }, () => {
  test('waits for a slow message', async () => {
    const reply = await openChat(NEW, { turns: { 0: { after: 3500 } } }).export(true);
    assert.deepEqual(text(reply), [...TEXT, ...RUN]);
    assert.equal(reply.missing, 0);
  });

  test('waits for the text of a message that was drawn late', async () => {
    const reply = await openChat(NEW, { turns: { 0: { after: 3500, textAfter: 500 } } }).export(true);
    assert.deepEqual(text(reply), [...TEXT, ...RUN]);
    assert.equal(reply.missing, 0);
  });

  test('scrolls to a message again when AI Studio jumps away from it', async () => {
    const page = openChat(NEW, { turns: { 0: { onVisit: 2 } } });
    const start = Date.now();
    const reply = await page.export(true);
    assert.ok(Date.now() - start < 4500, 'takes a moment, not seconds');
    assert.deepEqual(text(reply), [...TEXT, ...RUN]);
    assert.equal(reply.missing, 0);
    assert.equal(page.visits[0], 2);
  });

  test('marks and counts a message that never appears', async () => {
    const reply = await openChat(NEW, { turns: { 2: { never: true } } }).export(true);
    assert.equal(reply.data.length, 7);
    assert.match(reply.data[1].content, /^\[This message did not load/);
    assert.equal(reply.data[1].thinking, THINKING);
    assert.equal(reply.missing, 1);
  });

  test('marks and counts a message whose text never arrives', async () => {
    const edit = doc => doc.querySelectorAll('ms-chat-turn')[4].querySelector('ms-text-chunk').replaceChildren();
    const reply = await openChat(NEW, { edit }).export(true);
    assert.match(reply.data[3].content, /^\[This message did not load/);
    assert.equal(reply.missing, 1);
  });

  test('marks and counts thinking that never appears, only when reasoning is on', async () => {
    const turns = { 1: { never: true } };
    const [on, off] = await Promise.all([openChat(NEW, { turns }).export(true), openChat(NEW, { turns }).export(false)]);
    assert.match(on.data[1].thinking, /^\[The thinking did not load/);
    assert.equal(on.missing, 1);
    assert.deepEqual(text(off), [...TEXT, ...RUN]);
    assert.equal(off.missing, 0);
  });

  test('an attachment without any text is not a missing message', async () => {
    const edit = doc => doc.querySelectorAll('ms-chat-turn')[4].querySelector('ms-prompt-chunk').replaceChildren(doc.createElement('ms-audio-chunk'));
    const reply = await openChat(NEW, { edit }).export(true);
    assert.equal(reply.data[3].content, '[Attachment: file]');
    assert.equal(reply.missing, 0);
  });
});

describe('chat name', { concurrency: true }, () => {
  const named = async (heading, tab) => (await openChat(NEW, { edit: doc => { doc.querySelector('h1').textContent = heading; doc.title = tab; } }).export(false)).title;
  test('uses the heading', async () => assert.equal(await named('Bread notes', 'Bread | Google AI Studio'), 'Bread notes'));
  test('uses the tab name while the heading only says "Playground"', async () => assert.equal(await named('Playground', 'Bread | Google AI Studio'), 'Bread'));
  test('has a plain name for a chat without one', async () => assert.equal(await named('Playground', 'Google AI Studio'), 'AI Studio Chat'));
});

test('a page without a chat gives a clear error', async () => {
  const reply = await openChat('<title>Google AI Studio</title><p>Welcome</p>').export(true);
  assert.equal(reply.success, false);
  assert.match(reply.error, /No conversation found/);
});
