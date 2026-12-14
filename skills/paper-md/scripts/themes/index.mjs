// Theme registry. A theme is a line colour set plus a header style.
// To add one: copy a theme file, give it a new id, import it here,
// and add the id to the "theme" enum in both schema files.

import bluebook from './bluebook.mjs';
import engineer from './engineer.mjs';
import graphite from './graphite.mjs';
import rosewood from './rosewood.mjs';
import legal from './legal.mjs';

export const THEMES = Object.fromEntries([bluebook, engineer, graphite, rosewood, legal].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'bluebook';
