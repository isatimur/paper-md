// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>-<theme>.html  every example in every theme
//   site/shots/<example>.jpg               page one of every example in the default theme
//   site/shots/theme-<theme>.jpg           one example in every theme
//   site/sitemap.xml                       the home page plus every example page
// Run: npm run site            (shots need Playwright and skill-kit; skip them with --no-shots)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderPaper } from '../skills/paper-md/scripts/lib/render.mjs';
import { validate } from '../skills/paper-md/scripts/lib/validate.mjs';
import { THEME_IDS } from '../skills/paper-md/scripts/themes/index.mjs';

const SITE_URL = 'https://isatimur.github.io/paper-md/';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
rmSync(exDir, { recursive: true, force: true });
for (const d of [exDir, shotDir]) mkdirSync(d, { recursive: true });

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
const pages = [];
for (const file of examples) {
  const name = path.basename(file, '.json');
  const doc = JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  for (const theme of THEME_IDS) {
    const out = path.join(exDir, `${name}-${theme}.html`);
    writeFileSync(out, renderPaper(doc, { theme }));
    pages.push({ out, name, theme });
  }
}
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`]
  .concat(pages.map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p.out)}</loc></url>`));
writeFileSync(
  path.join(site, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { withBrowser } = await import('skill-kit');
  const tmp = path.join(root, '.cache', 'site-build');
  mkdirSync(tmp, { recursive: true });
  const jobs = [];
  for (const file of examples) {
    const name = path.basename(file, '.json');
    const doc = JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8'));
    jobs.push({ html: path.join(tmp, `${name}.html`), doc, theme: 'bluebook', target: path.join(shotDir, `${name}.jpg`) });
  }
  const demo = JSON.parse(readFileSync(path.join(root, 'examples', 'lecture-cornell.json'), 'utf8'));
  for (const theme of THEME_IDS) jobs.push({ html: path.join(tmp, `theme-${theme}.html`), doc: demo, theme, target: path.join(shotDir, `theme-${theme}.jpg`) });
  await withBrowser(async ({ page, open }) => {
    for (const j of jobs) {
      writeFileSync(j.html, renderPaper({ ...j.doc, pages: 1 }, { theme: j.theme }));
      await open(j.html);
      await (await page.$('.page')).screenshot({ path: j.target, type: 'jpeg', quality: 84 });
      console.log(`shot ${path.relative(root, j.target)}`);
    }
  }, { viewport: { width: 1400, height: 1400 }, deviceScaleFactor: 1.5 });
}
