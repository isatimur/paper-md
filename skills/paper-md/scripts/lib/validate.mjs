// Validate a paper document. Zero dependencies: this mirrors schema/paper-md.schema.json,
// and test/engine.test.mjs keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { PAPER_IDS, ORIENTATIONS } from './papers.mjs';
import { KINDS, KIND_IDS, KIND_FIELDS, ASPECT_IDS } from './kinds.mjs';
import { charCount, esc } from './text.mjs';
import { layout } from './layout.mjs';

export const LIMITS = { title: 80 };
export const REQUIRED = ['kind'];
export const NUMBERS = {
  pages: { min: 1, max: 50, integer: true },
  margin: { min: 0, max: 40 },
  weight: { min: 0.03, max: 1 },
  spacing: { min: 0.8, max: 40 },
  nib: { min: 0.5, max: 6 },
  xheight: { min: 3, max: 8 },
  angle: { min: 30, max: 90 },
};
const FIELDS = ['$schema', 'kind', 'title', 'header', 'paper', 'orientation', 'pages', 'margin', 'color', 'weight', 'spacing', 'theme', 'lang', 'nib', 'xheight', 'angle', 'clef', 'aspect', 'labels'];
export const HEADER_MAX = 6;
export const HEADER_LABEL_MAX = 30;
export const LABEL_MAX = 30;
const LABEL_KEYS = ['cues', 'notes', 'summary'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
export const COLOR = /^#[0-9a-fA-F]{6}$/;

/** Check a document. Returns { errors, warnings }; errors block rendering. */
export function validate(doc) {
  const errors = [];
  const warnings = [];
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    return { errors: ['the file must hold one JSON object'], warnings };
  }
  for (const key of Object.keys(doc)) {
    if (!FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${FIELDS.slice(1).join(', ')})`);
  }
  if (typeof doc.kind !== 'string' || doc.kind === '') errors.push(`"kind" is required; use one of: ${KIND_IDS.join(', ')}`);
  else if (!KIND_IDS.includes(doc.kind)) errors.push(`"kind" is "${doc.kind}"; use one of: ${KIND_IDS.join(', ')}`);
  for (const key of ['$schema', 'title', 'theme', 'paper', 'orientation', 'lang', 'color', 'clef', 'aspect']) {
    if (doc[key] !== undefined && typeof doc[key] !== 'string') errors.push(`"${key}" must be text`);
  }
  if (typeof doc.title === 'string' && charCount(doc.title) > LIMITS.title) {
    errors.push(`"title" has ${charCount(doc.title)} characters; the limit is ${LIMITS.title}`);
  }
  for (const [key, r] of Object.entries(NUMBERS)) {
    if (doc[key] === undefined) continue;
    const v = doc[key];
    if (typeof v !== 'number' || !Number.isFinite(v)) errors.push(`"${key}" must be a number`);
    else if (r.integer && !Number.isInteger(v)) errors.push(`"${key}" must be a whole number`);
    else if (v < r.min || v > r.max) errors.push(`"${key}" is ${v}; use a number from ${r.min} to ${r.max}`);
  }
  if (typeof doc.theme === 'string' && !THEME_IDS.includes(doc.theme)) errors.push(`"theme" is "${doc.theme}"; use one of: ${THEME_IDS.join(', ')}`);
  if (typeof doc.paper === 'string' && !PAPER_IDS.includes(doc.paper)) errors.push(`"paper" is "${doc.paper}"; use one of: ${PAPER_IDS.join(', ')}`);
  if (typeof doc.orientation === 'string' && !ORIENTATIONS.includes(doc.orientation)) errors.push(`"orientation" is "${doc.orientation}"; use portrait or landscape`);
  if (typeof doc.lang === 'string' && !LANG.test(doc.lang)) errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "pt-BR" or "ar"`);
  if (typeof doc.color === 'string' && !COLOR.test(doc.color)) errors.push(`"color" is "${esc(doc.color).slice(0, 40)}"; use a hex colour such as "#4a7fd0"`);
  if (typeof doc.clef === 'string' && !['treble', 'none'].includes(doc.clef)) errors.push(`"clef" is "${doc.clef}"; use treble or none`);
  if (typeof doc.aspect === 'string' && !ASPECT_IDS.includes(doc.aspect)) errors.push(`"aspect" is "${doc.aspect}"; use one of: ${ASPECT_IDS.join(', ')}`);
  if (doc.header !== undefined) {
    if (!Array.isArray(doc.header)) errors.push('"header" must be a list of field names, such as ["Name", "Date"]');
    else {
      if (doc.header.length > HEADER_MAX) errors.push(`"header" has ${doc.header.length} fields; the limit is ${HEADER_MAX}`);
      doc.header.forEach((h, i) => {
        if (typeof h !== 'string' || h.trim() === '') errors.push(`"header" item ${i + 1} must be non-empty text`);
        else if (charCount(h) > HEADER_LABEL_MAX) errors.push(`"header" item ${i + 1} has ${charCount(h)} characters; the limit is ${HEADER_LABEL_MAX}`);
      });
    }
  }
  if (doc.labels !== undefined) {
    if (!doc.labels || typeof doc.labels !== 'object' || Array.isArray(doc.labels)) errors.push('"labels" must be an object, such as {"cues": "Questions"}');
    else {
      for (const [k, v] of Object.entries(doc.labels)) {
        if (!LABEL_KEYS.includes(k)) errors.push(`unknown label "${k}" (allowed: ${LABEL_KEYS.join(', ')})`);
        else if (typeof v !== 'string' || charCount(v) > LABEL_MAX) errors.push(`label "${k}" must be text of at most ${LABEL_MAX} characters`);
      }
    }
  }
  if (!errors.length) {
    for (const [field, kinds] of Object.entries(KIND_FIELDS)) {
      if (doc[field] !== undefined && !kinds.includes(doc.kind)) warnings.push(`"${field}" only applies to ${kinds.join(', ')}; ignored for ${doc.kind}`);
    }
    if (doc.spacing !== undefined && doc.nib !== undefined) warnings.push('"nib" and "spacing" both set the nib width; "spacing" wins');
    if (!layout(doc)) errors.push(`the margins leave no room for ${KINDS[doc.kind].label}; use a smaller "margin", a larger "paper", or a smaller "spacing"`);
  }
  return { errors, warnings };
}
