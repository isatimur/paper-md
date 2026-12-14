// Geometry of one page: the sheet, the header band, the content area, and the kind's drawing.
import { sheet, DEFAULT_PAPER } from './papers.mjs';
import { KINDS } from './kinds.mjs';
import { langDir } from './text.mjs';
import { THEMES, DEFAULT_THEME } from '../themes/index.mjs';

export const ROW_MM = 9; // one header row: the title, or one row of fields
export const FIELDS_PER_ROW = 3;

/** Height of the header band in mm: 0 without a title and fields. */
export function headerHeight(doc) {
  const fields = Array.isArray(doc.header) ? doc.header.length : 0;
  const rows = fields === 0 ? 0 : Math.ceil(fields / FIELDS_PER_ROW);
  const total = (doc.title ? 1 : 0) + rows;
  return total ? total * ROW_MM + 2 : 0;
}

/** Compute the page. Returns null when the margins leave no room for the kind. */
export function layout(doc, opts = {}) {
  const kind = KINDS[doc.kind];
  const theme = THEMES[opts.theme || doc.theme || DEFAULT_THEME];
  const { w: W, h: H } = sheet(opts.paper || doc.paper || DEFAULT_PAPER, doc.orientation);
  const m = doc.margin ?? 10;
  const hh = headerHeight(doc);
  const area = { x: m, y: m + hh, w: W - 2 * m, h: H - 2 * m - hh };
  if (area.w < 20 || area.h < 20) return null;
  const spacing = doc.spacing ?? (doc.kind === 'calligraphy' ? doc.nib : undefined) ?? kind.pitch;
  const lw = doc.weight ?? kind.lw;
  const built = kind.build(area, { spacing, lw, doc, rtl: langDir(doc.lang) === 'rtl', marginRule: Boolean(theme.marginRule) });
  return built ? { W, H, m, hh, area, spacing, lw, built } : null;
}
