// What `npm run print-check` prints. The kit (skill-kit) does the rest:
// it opens each case in Chromium, prints it to PDF, and checks the page count.
// Every example x theme x (its own paper, and the other of A4 / US Letter) prints exactly `pages` pages.
// `measure` then reads the real geometry: the physical size of the sheet, the pitch of the lines
// (5 mm squares must be 5 mm), and the angle of the calligraphy slants.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderPaper } from '../skills/paper-md/scripts/lib/render.mjs';
import { validate } from '../skills/paper-md/scripts/lib/validate.mjs';
import { THEME_IDS } from '../skills/paper-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function* cases() {
  const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
  for (const file of examples) {
    const doc = JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8'));
    const { errors } = validate(doc);
    if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
    const own = doc.paper || 'a4';
    const other = own === 'letter' ? 'a4' : own === 'a4' ? 'letter' : 'a4';
    for (const theme of THEME_IDS) {
      for (const paper of [own, other]) {
        yield { name: `${path.basename(file, '.json')}-${theme}-${paper}`, html: renderPaper(doc, { theme, paper }), pages: doc.pages ?? 1 };
      }
    }
  }
}

export const minScale = 0.7;

export async function measure(page) {
  const r = await page.evaluate(() => {
    const MM = 25.4 / 96;
    const out = [];
    for (const svg of document.querySelectorAll('svg.sheet')) {
      const ctm = svg.getScreenCTM();
      const mmPerUnit = ctm.a * MM;
      const w = svg.getBoundingClientRect().width * MM;
      if (Math.abs(mmPerUnit - 1) > 0.002) out.push(`1 unit is ${mmPerUnit.toFixed(4)} mm`);
      if (Math.abs(w - Number(svg.dataset.w)) > 0.2) out.push(`sheet is ${w.toFixed(2)} mm wide, expected ${svg.dataset.w}`);
      const m = (svg.dataset.measure || '').match(/^([xy]):([\d.]+)$/);
      if (m) {
        const vals = new Set();
        for (const p of svg.querySelectorAll(`path[data-axis="${m[1]}"]`)) {
          for (const t of p.getAttribute('d').matchAll(/M(-?[\d.]+) (-?[\d.]+)/g)) vals.add(Number(t[m[1] === 'x' ? 1 : 2]));
        }
        const v = [...vals].sort((a, b) => a - b);
        let min = Infinity;
        for (let i = 1; i < v.length; i++) min = Math.min(min, v[i] - v[i - 1]);
        const mm = min * mmPerUnit;
        if (Math.abs(mm - Number(m[2])) > 0.01) out.push(`pitch ${mm.toFixed(3)} mm, expected ${m[2]}`);
      }
      if (svg.dataset.angle) {
        const s = svg.querySelector('path[data-slant]').getAttribute('d').match(/M(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+) (-?[\d.]+)/);
        const ang = (Math.atan2(-(s[4] - s[2]), s[3] - s[1]) * 180) / Math.PI;
        const a = Math.abs(((ang % 180) + 180) % 180);
        if (Math.abs(a - Number(svg.dataset.angle)) > 0.05) out.push(`slant ${a.toFixed(2)} deg, expected ${svg.dataset.angle}`);
      }
    }
    return out;
  });
  return { ok: r.length === 0, note: r.length ? r.join('; ') : 'sheet size, pitch and angle measured' };
}
