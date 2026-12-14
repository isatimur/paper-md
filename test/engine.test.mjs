// Engine tests: validation, geometry, rendering, direction, schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, LIMITS, REQUIRED, NUMBERS } from '../skills/paper-md/scripts/lib/validate.mjs';
import { renderPaper, renderPreview } from '../skills/paper-md/scripts/lib/render.mjs';
import { layout } from '../skills/paper-md/scripts/lib/layout.mjs';
import { textDir, langDir, esc } from '../skills/paper-md/scripts/lib/text.mjs';
import { PAPERS, PAPER_IDS, sheet } from '../skills/paper-md/scripts/lib/papers.mjs';
import { KINDS, KIND_IDS } from '../skills/paper-md/scripts/lib/kinds.mjs';
import { THEMES, THEME_IDS } from '../skills/paper-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const examples = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json'));
const load = (f) => JSON.parse(fs.readFileSync(path.join(root, 'examples', f), 'utf8'));
const base = { kind: 'graph-5mm' };

/** Numbers that follow `M` in a path, grouped by axis attribute. */
const coords = (html, axis, i) => {
  const out = new Set();
  for (const p of html.matchAll(new RegExp(`<path d="([^"]*)" data-axis="${axis}"`, 'g'))) {
    for (const t of p[1].matchAll(/M(-?[\d.]+) (-?[\d.]+)/g)) out.add(Number(t[i]));
  }
  return [...out].sort((a, b) => a - b);
};
const minGap = (v) => Math.min(...v.slice(1).map((x, i) => x - v[i]));

test('there are examples, every kind appears, and every example is valid', () => {
  assert.ok(examples.length >= 5);
  for (const f of examples) assert.deepEqual(validate(load(f)).errors, [], f);
  const used = new Set(examples.map((f) => load(f).kind));
  for (const k of ['lined-college', 'graph-5mm', 'dots', 'staff', 'calligraphy', 'cornell', 'storyboard', 'planner']) assert.ok(used.has(k), k);
});

test('validate: required fields, unknown fields, ranges, enums', () => {
  assert.deepEqual(validate(base), { errors: [], warnings: [] });
  assert.match(validate({}).errors.join(), /"kind" is required/);
  assert.match(validate({ kind: 'lined' }).errors.join(), /"kind" is "lined"/);
  assert.match(validate({ ...base, colour: 'red' }).errors.join(), /unknown field "colour"/);
  assert.match(validate({ ...base, title: 'x'.repeat(81) }).errors.join(), /81 characters; the limit is 80/);
  assert.match(validate({ ...base, theme: 'neon' }).errors.join(), /"theme" is "neon"/);
  assert.match(validate({ ...base, paper: 'a2' }).errors.join(), /"paper" is "a2"/);
  assert.match(validate({ ...base, orientation: 'tilted' }).errors.join(), /"orientation"/);
  assert.match(validate({ ...base, pages: 0 }).errors.join(), /"pages" is 0/);
  assert.match(validate({ ...base, pages: 1.5 }).errors.join(), /whole number/);
  assert.match(validate({ ...base, margin: 90 }).errors.join(), /"margin"/);
  assert.match(validate({ ...base, weight: 'thick' }).errors.join(), /must be a number/);
  assert.match(validate({ ...base, color: 'red' }).errors.join(), /hex colour/);
  assert.match(validate({ ...base, lang: 'english!' }).errors.join(), /"lang"/);
  assert.match(validate({ ...base, header: 'Name' }).errors.join(), /list of field names/);
  assert.match(validate({ ...base, header: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] }).errors.join(), /limit is 6/);
  assert.match(validate({ kind: 'cornell', margin: 40, paper: 'a6' }).errors.join(), /no room/);
  assert.match(validate([]).errors.join(), /one JSON object/);
  assert.match(validate({ ...base, angle: 55 }).warnings.join(), /only applies to calligraphy/);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/paper-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/paper-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/paper-md.schema.json to skills/paper-md/schema.json');
  const schema = JSON.parse(a);
  assert.deepEqual(schema.properties.kind.enum, KIND_IDS);
  assert.deepEqual(schema.properties.theme.enum, THEME_IDS);
  assert.deepEqual(schema.properties.paper.enum, PAPER_IDS);
  assert.deepEqual(schema.required, REQUIRED);
  assert.equal(schema.properties.title.maxLength, LIMITS.title);
  for (const [k, r] of Object.entries(NUMBERS)) {
    assert.equal(schema.properties[k].minimum, r.min, `${k} minimum`);
    assert.equal(schema.properties[k].maximum, r.max, `${k} maximum`);
  }
});

test('graph: 5 mm squares are exactly 5 mm apart, on every paper', () => {
  for (const paper of PAPER_IDS) {
    const html = renderPaper({ kind: 'graph-5mm' }, { paper, webfonts: false });
    const xs = coords(html, 'x', 1);
    const ys = coords(html, 'y', 2);
    assert.ok(xs.length > 10 && ys.length > 10, paper);
    for (const v of [...xs.slice(1).map((x, i) => x - xs[i]), ...ys.slice(1).map((y, i) => y - ys[i])]) assert.ok(Math.abs(v - 5) < 1e-6, `${paper}: ${v}`);
    const { w } = sheet(paper);
    assert.ok(xs[0] >= 10 - 1e-6 && xs.at(-1) <= w - 10 + 1e-6, `${paper}: grid inside the margins`);
  }
});

test('graph: mm, inch and quarter-inch pitches', () => {
  const pitch = (kind) => minGap(coords(renderPaper({ kind }, { webfonts: false }), 'x', 1));
  assert.ok(Math.abs(pitch('graph-mm') - 1) < 1e-6);
  assert.ok(Math.abs(pitch('graph-inch') - 2.54) < 1e-6);
  assert.ok(Math.abs(pitch('graph-quarter') - 6.35) < 1e-6);
});

test('lined: wide, college and narrow rules', () => {
  for (const [kind, p] of [['lined-wide', 8.7], ['lined-college', 7.1], ['lined-narrow', 6.35]]) {
    const ys = coords(renderPaper({ kind }, { webfonts: false }), 'y', 2);
    assert.ok(Math.abs(minGap(ys) - p) < 1e-6, kind);
    assert.ok(Math.abs(ys.at(-1) - (297 - 10)) < p, `${kind}: last rule near the margin`);
  }
});

test('staff: five lines, 1.75 mm apart, a 7 mm staff, twelve staves on A4', () => {
  const html = renderPaper({ kind: 'staff' }, { webfonts: false });
  const ys = coords(html, 'y', 2);
  assert.equal(ys.length, 60);
  assert.ok(Math.abs(minGap(ys) - 1.75) < 1e-6);
  assert.ok(Math.abs(ys[4] - ys[0] - 7) < 1e-6);
  assert.match(html, /scale\(1.75 -1.75\)/);
  assert.doesNotMatch(renderPaper({ kind: 'staff', clef: 'none' }, { webfonts: false }), /scale\(1.75/);
});

test('tab: six lines per staff', () => {
  const ys = coords(renderPaper({ kind: 'tab' }, { webfonts: false }), 'y', 2);
  assert.equal(ys.length % 6, 0);
  assert.ok(Math.abs(minGap(ys) - 2.4) < 1e-6);
});

test('calligraphy: slant lines run at the requested angle; the x-height is the requested nib widths', () => {
  for (const angle of [30, 45, 55, 70, 90]) {
    const html = renderPaper({ kind: 'calligraphy', angle }, { webfonts: false });
    const d = html.match(/<path d="([^"]*)" data-slant/)[1];
    const segs = [...d.matchAll(/M(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+) (-?[\d.]+)/g)];
    assert.ok(segs.length > 20);
    for (const s of segs) {
      const [x1, y1, x2, y2] = s.slice(1).map(Number);
      const deg = (Math.atan2(y1 - y2, x2 - x1) * 180) / Math.PI;
      assert.ok(Math.abs(deg - angle) < 0.05, `${angle}: got ${deg}`);
    }
  }
  const L = layout({ kind: 'calligraphy', nib: 2, xheight: 5 });
  assert.equal(L.built.meta.xh * L.built.meta.nib, 10);
  assert.ok(Math.abs(Number(L.built.meta.rowH) - (4 + 5 + 4) * 2) < 1e-6);
});

test('isometric: the three line families meet at 30, 90 and 150 degrees', () => {
  const html = renderPaper({ kind: 'isometric' }, { webfonts: false });
  assert.ok(Math.abs(minGap(coords(html, 'x', 1)) - 5 * Math.sqrt(3) / 2) < 1e-3);
  const d = html.match(/data-axis="x"\/><path d="([^"]*)"/)[1];
  for (const s of [...d.matchAll(/M(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+) (-?[\d.]+)/g)].slice(0, 40)) {
    const [x1, y1, x2, y2] = s.slice(1).map(Number);
    const deg = Math.abs((Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI);
    assert.ok(Math.abs(deg - 30) < 0.1 || Math.abs(deg - 150) < 0.1, `got ${deg}`);
  }
});

test('hex: the first hexagon has equal sides of the requested length', () => {
  const html = renderPaper({ kind: 'hex', spacing: 6 }, { webfonts: false });
  const d = html.match(/<path d="M([^"]*)"/)[1].split('M')[0];
  const pts = d.split('L').map((p) => p.split(' ').map(Number));
  for (let i = 1; i < pts.length; i++) assert.ok(Math.abs(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) - 6) < 0.01);
});

test('dots: a dot every 5 mm', () => {
  const xs = coords(renderPaper({ kind: 'dots' }, { webfonts: false }), 'x', 1);
  assert.ok(Math.abs(minGap(xs) - 5) < 1e-6);
});

test('storyboard frames keep their aspect ratio; cornell and planner draw their labels', () => {
  assert.equal(layout({ kind: 'storyboard', aspect: '4:3' }).built.meta.frames, 4);
  assert.match(renderPaper({ kind: 'cornell', labels: { cues: 'Questions' } }), />Questions</);
  const ar = renderPaper({ kind: 'planner', lang: 'ar' });
  assert.match(ar, /الاثنين/);
  assert.match(renderPaper({ kind: 'planner', lang: 'pt' }), /segunda-feira/);
});

test('render: pages, orientation, line colour and weight, header', () => {
  const html = renderPaper({ kind: 'dots', pages: 3, orientation: 'landscape', color: '#112233', weight: 0.4, title: 'Dot book', header: ['Name', 'Date'] }, { paper: 'letter' });
  assert.equal((html.match(/<section class="page /g) || []).length, 3);
  assert.match(html, /@page\{size:279.4mm 215.9mm;margin:0\}/);
  assert.match(html, /stroke="#112233"/);
  assert.match(html, /<h1 class="ttl" dir="auto">Dot book<\/h1>/);
  assert.equal((html.match(/class="fld"/g) || []).length, 6);
  assert.match(html, /data-fit="pending"/);
});

test('render: every kind, theme and paper draws; options override the document; unknown theme throws', () => {
  for (const kind of KIND_IDS) {
    for (const theme of THEME_IDS) {
      for (const paper of ['a4', 'letter']) assert.match(renderPaper({ kind }, { theme, paper, webfonts: false }), /<svg class="sheet"/, `${kind}/${theme}/${paper}`);
    }
  }
  assert.match(renderPaper({ ...base, theme: 'legal' }), /theme-legal/);
  assert.match(renderPaper({ ...base, theme: 'legal' }, { theme: 'engineer' }), /page theme-engineer/);
  assert.throws(() => renderPaper(base, { theme: 'neon' }), /unknown theme/);
  assert.throws(() => renderPaper(base, { paper: 'a2' }), /unknown paper/);
  assert.doesNotMatch(renderPaper(base, { webfonts: false }), /fonts\.googleapis/);
  assert.match(renderPaper(base), /fonts\.googleapis/);
});

test('preview: page one in three themes by default', () => {
  const html = renderPreview({ ...base, pages: 4 });
  assert.equal((html.match(/<figure class="preview">/g) || []).length, 3);
  for (const id of THEME_IDS.slice(0, 3)) assert.match(html, new RegExp(`${id} <span>· ${esc(THEMES[id].label)}`));
  assert.equal((renderPreview(base, { themes: ['legal'] }).match(/<figure/g) || []).length, 1);
});

test('right-to-left and non-Latin text', () => {
  assert.equal(textDir('مرحبا'), 'rtl');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('pt-BR'), 'ltr');
  const doc = { kind: 'lined-wide', title: 'دفتر الملاحظات', header: ['الاسم', 'التاريخ'], lang: 'ar' };
  assert.deepEqual(validate(doc).errors, []);
  const html = renderPaper(doc);
  assert.match(html, /<html lang="ar" dir="rtl"/);
  assert.match(html, /<h1 class="ttl" dir="auto">دفتر الملاحظات<\/h1>/);
  assert.match(renderPaper({ kind: 'dots', title: '方眼ノート', header: ['名前', 'Имя', 'Nome'] }), /方眼ノート/);
});

test('every theme has an id, label, mood, fonts, colours and scoped CSS', () => {
  assert.equal(THEME_IDS.length, 5);
  for (const [id, t] of Object.entries(THEMES)) {
    assert.equal(t.id, id);
    for (const k of ['label', 'mood', 'css']) assert.equal(typeof t[k], 'string', `${id}.${k}`);
    assert.ok(Array.isArray(t.fonts));
    for (const k of ['bg', 'ink', 'line', 'major', 'accent', 'rule']) assert.match(t.colors[k], /^#[0-9a-f]{6}$/i, `${id}.${k}`);
    for (const rule of t.css.split('}').map((r) => r.trim()).filter(Boolean)) {
      assert.match(rule, new RegExp(`^\\.theme-${id}`), `${id}: scope every rule to .theme-${id}: ${rule.slice(0, 60)}`);
    }
  }
});
