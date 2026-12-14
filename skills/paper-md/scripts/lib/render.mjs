// Render a paper document to one self-contained HTML file.
// Each page is one SVG in millimetres, so a 5 mm square prints as 5 mm.
// @page matches the sheet, and a small script marks the page ready (data-fit="ok").

import { esc, langDir } from './text.mjs';
import { PAPERS, DEFAULT_PAPER } from './papers.mjs';
import { KINDS } from './kinds.mjs';
import { layout, headerHeight, ROW_MM, FIELDS_PER_ROW } from './layout.mjs';
import { n3 } from './geometry.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#dcddd9;min-height:100vh;display:flex;flex-wrap:wrap;gap:28px;justify-content:center;align-items:flex-start;padding:32px 16px}
.page{position:relative;flex:none;width:var(--w);height:var(--h);overflow:hidden;background:var(--bg);color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,.08),0 14px 36px rgba(0,0,0,.14)}
.page svg{position:absolute;left:0;top:0;width:var(--w);height:var(--h);display:block}
.hdr{position:absolute;left:var(--m);right:var(--m);top:var(--m);display:flex;flex-direction:column;overflow:hidden}
.ttl{height:${ROW_MM}mm;line-height:${ROW_MM}mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.flds{display:grid;grid-template-columns:repeat(var(--cols),1fr);gap:0 6mm}
.fld{height:${ROW_MM}mm;display:flex;align-items:flex-end;gap:1.6mm;padding-bottom:1.2mm;min-width:0}
.lab{flex:none;max-width:60%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1}
.ul{flex:1;height:.1mm;min-width:3mm}
.preview{display:flex;flex-direction:column;align-items:center;gap:12px}
.preview figcaption{font:500 14px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#26282c}
.preview figcaption span{color:#5f6368;font-weight:400}
@media print{
  html,body{width:var(--page-w);height:auto}
  body{background:none;padding:0;display:block;min-height:0}
  .page{box-shadow:none;break-after:page}
  .page:last-child{break-after:auto}
}`;

// Mark the document ready once the fonts have loaded. Nothing shrinks: every page is exact.
const READY_SCRIPT = `(function(){function ok(){document.documentElement.setAttribute('data-fit','ok');}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(ok,ok);else ok();addEventListener('load',ok);})();`;

function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function pickPaper(id) {
  if (!PAPERS[id]) throw new Error(`unknown paper "${id}"; use one of: ${Object.keys(PAPERS).join(', ')}`);
  return id;
}

function fontLink(themes) {
  const families = [...new Set(themes.flatMap((t) => t.fonts || []))];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

const TIER_COLOR = (c, tier) => ({ minor: c.line, mid: c.line, major: c.major, accent: c.rule }[tier]);

function svgFor(doc, L, theme) {
  const { W, H, lw, built } = L;
  const c = theme.colors;
  const color = (tier) => doc.color || TIER_COLOR(c, tier);
  const attrs = [`class="sheet"`, `xmlns="http://www.w3.org/2000/svg"`, `viewBox="0 0 ${n3(W)} ${n3(H)}"`, `width="${n3(W)}mm"`, `height="${n3(H)}mm"`, `data-kind="${esc(doc.kind)}"`, `data-w="${n3(W)}"`, `data-h="${n3(H)}"`];
  if (built.meta.measure) attrs.push(`data-measure="${esc(built.meta.measure)}"`);
  if (built.meta.angle !== undefined) attrs.push(`data-angle="${n3(built.meta.angle)}"`);
  const defs = [];
  const body = built.groups.map((g, gi) => {
    let clip = '';
    if (g.clip) {
      defs.push(`<clipPath id="clip${gi}"><rect x="${n3(g.clip.x)}" y="${n3(g.clip.y)}" width="${n3(g.clip.w)}" height="${n3(g.clip.h)}"/></clipPath>`);
      clip = ` clip-path="url(#clip${gi})"`;
    }
    const paths = g.paths
      .filter((p) => p.d)
      .map((p) => `<path d="${p.d}"${p.axis ? ` data-axis="${p.axis}"` : ''}${p.slant ? ' data-slant' : ''}/>`)
      .join('');
    return `<g fill="none" stroke="${color(g.tier)}" stroke-width="${n3(lw * g.wMul)}" stroke-linecap="${g.cap || 'butt'}" stroke-linejoin="round"${g.dash ? ` stroke-dasharray="${g.dash}"` : ''}${clip}>${paths}</g>`;
  });
  if (built.raw) body.push(`<g stroke="${color(built.raw.tier)}">${built.raw.svg}</g>`);
  const texts = built.texts
    .map((t) => `<text x="${n3(t.x)}" y="${n3(t.y)}" font-size="${n3(t.size)}" text-anchor="${t.anchor}" font-weight="${t.weight || 400}" dir="auto">${esc(t.text)}</text>`)
    .join('');
  return `<svg ${attrs.join(' ')}>${defs.length ? `<defs>${defs.join('')}</defs>` : ''}${body.join('')}${texts}</svg>`;
}

function headerFor(doc, L) {
  if (!L.hh) return '';
  const fields = doc.header || [];
  const cols = Math.min(fields.length, FIELDS_PER_ROW) || 1;
  const title = doc.title ? `<h1 class="ttl" dir="auto">${esc(doc.title)}</h1>` : '';
  const flds = fields.length
    ? `<div class="flds" style="--cols:${cols}">${fields.map((f) => `<div class="fld"><span class="lab" dir="auto">${esc(f)}</span><i class="ul"></i></div>`).join('')}</div>`
    : '';
  return `<header class="hdr" style="height:${n3(L.hh - 2)}mm">${title}${flds}</header>`;
}

/** One page. Every user string is escaped here or in svgFor. */
function pageHtml(doc, theme, L) {
  const c = theme.colors;
  return `<section class="page theme-${theme.id}" style="--w:${n3(L.W)}mm;--h:${n3(L.H)}mm;--m:${n3(L.m)}mm;--bg:${c.bg};--ink:${c.ink}">${svgFor(doc, L, theme)}${headerFor(doc, L)}</section>`;
}

function document_({ doc, themes, sheetMm, body, webfonts }) {
  const lang = doc.lang || 'en';
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${langDir(lang)}" data-fit="pending">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(doc.title || KINDS[doc.kind].label)}</title>
${webfonts ? fontLink(themes) : ''}
<style>
@page{size:${n3(sheetMm.W)}mm ${n3(sheetMm.H)}mm;margin:0}
:root{--page-w:${n3(sheetMm.W)}mm}
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
</style>
</head>
<body>
${body}
<script>${READY_SCRIPT}</script>
</body>
</html>
`;
}

function build(doc, themeId, paper) {
  const theme = pickTheme(themeId || doc.theme || DEFAULT_THEME);
  const p = pickPaper(paper || doc.paper || DEFAULT_PAPER);
  const L = layout(doc, { theme: theme.id, paper: p });
  if (!L) throw new Error(`the margins leave no room for ${KINDS[doc.kind].label} on ${PAPERS[p].label}`);
  return { theme, L };
}

/** Render the document: every page, one theme. Options override the document's theme and paper. */
export function renderPaper(doc, { theme, paper, webfonts = true } = {}) {
  const b = build(doc, theme, paper);
  const pages = Array.from({ length: doc.pages ?? 1 }, () => pageHtml(doc, b.theme, b.L)).join('\n');
  return document_({ doc, themes: [b.theme], sheetMm: b.L, body: pages, webfonts });
}

/** Render page one in several themes side by side, for the user to pick one. */
export function renderPreview(doc, { themes = THEME_IDS.slice(0, 3), paper, webfonts = true } = {}) {
  const list = themes.map((t) => build(doc, t, paper));
  const body = list
    .map((b) => `<figure class="preview">${pageHtml(doc, b.theme, b.L)}<figcaption>${esc(b.theme.id)} <span>· ${esc(b.theme.label)}</span></figcaption></figure>`)
    .join('\n');
  return document_({ doc, themes: list.map((b) => b.theme), sheetMm: list[0].L, body, webfonts });
}
