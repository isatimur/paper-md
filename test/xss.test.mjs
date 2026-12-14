// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every field, theme and paper;
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderPaper, renderPreview } from '../skills/paper-md/scripts/lib/render.mjs';
import { validate } from '../skills/paper-md/scripts/lib/validate.mjs';
import { THEME_IDS } from '../skills/paper-md/scripts/themes/index.mjs';
import { PAPER_IDS } from '../skills/paper-md/scripts/lib/papers.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '- <b onmouseover=alert(1)>list item</b>',
  '&lt;script&gt; already escaped &amp; stays text',
];


/** The only <script> in a page is the fit script; no tag carries an on* handler. */
function assertSafe(html, label) {
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  // Look at attribute names only: drop quoted values, which hold escaped text.
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    assert.doesNotMatch(tag.replace(/"[^"]*"/g, '""'), /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
  }
  assert.equal((html.match(/<svg\b/gi) || []).length, (html.match(/class="sheet"/g) || []).length, `${label}: injected svg`);
  assert.doesNotMatch(html, /<(img|iframe|b)\b/i, `${label}: injected tag`);
  assert.doesNotMatch(html, /<[^>]*javascript:/i, `${label}: javascript: URL in a tag`);
}

const KINDS_WITH_TEXT = ['lined-college', 'cornell', 'planner', 'staff', 'storyboard'];

test('attack strings in every text field, theme and paper are escaped', () => {
  for (const attack of ATTACKS) {
    const docs = [
      { kind: 'lined-college', title: attack },
      { kind: 'lined-college', header: [attack, 'Date'] },
      { kind: 'cornell', labels: { cues: attack, notes: attack, summary: attack } },
      { kind: 'planner', labels: { notes: attack } },
    ];
    for (const doc of docs) {
      for (const theme of THEME_IDS) {
        for (const paper of PAPER_IDS) assertSafe(renderPaper(doc, { theme, paper }), `${doc.kind}/${theme}/${paper}: ${attack}`);
      }
    }
  }
});

test('a hostile colour is rejected before it can reach an attribute', () => {
  assert.match(validate({ kind: 'dots', color: '#fff" onload="alert(1)' }).errors.join(), /"color"/);
  for (const k of KINDS_WITH_TEXT) assert.deepEqual(validate({ kind: k }).errors, []);
});

test('the lang attribute cannot break out of its quotes', () => {
  const html = renderPaper({ kind: 'dots', lang: 'en" onload="alert(1)' });
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assertSafe(html, 'lang');
});

test('preview escapes too', () => {
  assertSafe(renderPreview({ kind: 'cornell', title: ATTACKS[0], header: [ATTACKS[1], ATTACKS[2]], labels: { cues: ATTACKS[3] } }), 'preview');
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '\n', '\n\n', '- ', 'مرحبا', 'שלום', '種', '🌱', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261202;
  const CASES = 300;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const doc = { kind: 'cornell', title: text(12), header: [text(6), text(6)], labels: { cues: text(5), notes: text(5), summary: text(5) } };
    const theme = THEME_IDS[i % THEME_IDS.length];
    try {
      assertSafe(renderPaper(doc, { theme }), `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});
