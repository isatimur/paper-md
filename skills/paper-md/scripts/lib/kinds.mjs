// The paper kinds. Each builder turns a content area (mm) into SVG groups.
//
// builder(a, o) -> { groups, texts, meta } | null
//   a = { x, y, w, h }                  the content area in mm
//   o = { spacing, lw, doc, rtl }       main pitch in mm, line weight in mm, the document, text direction
//   groups: [{ tier, wMul, dash?, cap?, paths: [{ d, axis?, slant? }] }]
//     tier picks the colour: minor | mid | major | accent
//   texts:  [{ x, y, size, anchor, text, weight? }]
//   meta:   { measure: 'x:5' | 'y:7.1', angle? }   what print-check measures
//
// Lines sit on exact multiples of the pitch, so 5 mm squares print as 5 mm squares.

import { n3, hLines, vLines, segs, family, clipLine } from './geometry.mjs';
import { TREBLE_PATH } from './clef.mjs';

const SQRT3_2 = Math.sqrt(3) / 2;

/** Positions a, a+p, ... that fit in the length, centred; returns { start, count }. */
function snap(origin, length, pitch) {
  const count = Math.floor(length / pitch + 1e-9);
  return { start: origin + (length - count * pitch) / 2, count };
}

const range = (count, f) => Array.from({ length: count + 1 }, (_, i) => f(i));

function lined(pitch) {
  return {
    group: 'Lined',
    pitch,
    lw: 0.18,
    build(a, o) {
      const p = o.spacing;
      const rows = Math.floor(a.h / p + 1e-9);
      if (rows < 3) return null;
      const ys = Array.from({ length: rows }, (_, i) => a.y + p * (i + 1));
      const groups = [{ tier: 'minor', wMul: 1, paths: [{ d: hLines(ys, a.x, a.x + a.w), axis: 'y' }] }];
      if (o.marginRule) {
        const mx = o.rtl ? a.x + a.w - 22 : a.x + 22;
        groups.push({ tier: 'accent', wMul: 1.1, paths: [{ d: vLines([mx - 0.6, mx + 0.6], a.y, ys[rows - 1]) }] });
      }
      return { groups, texts: [], meta: { measure: `y:${n3(p)}` } };
    },
  };
}

function graph(pitch, mid, major, lw) {
  return {
    group: 'Graph',
    pitch,
    lw,
    build(a, o) {
      const p = o.spacing;
      const gx = snap(a.x, a.w, p);
      const gy = snap(a.y, a.h, p);
      if (gx.count < 4 || gy.count < 4) return null;
      const xs = range(gx.count, (i) => gx.start + i * p);
      const ys = range(gy.count, (i) => gy.start + i * p);
      const tiers = { minor: [[], []], mid: [[], []], major: [[], []] };
      const tierOf = (i) => (major && i % major === 0 ? 'major' : mid && i % mid === 0 ? 'mid' : 'minor');
      xs.forEach((x, i) => tiers[tierOf(i)][0].push(x));
      ys.forEach((y, i) => tiers[tierOf(i)][1].push(y));
      const x0 = xs[0];
      const x1 = xs[xs.length - 1];
      const y0 = ys[0];
      const y1 = ys[ys.length - 1];
      const mul = { minor: 1, mid: 1.8, major: 2.8 };
      const groups = ['minor', 'mid', 'major']
        .filter((t) => tiers[t][0].length || tiers[t][1].length)
        .map((t) => ({
          tier: t,
          wMul: mul[t],
          paths: [{ d: vLines(tiers[t][0], y0, y1), axis: 'x' }, { d: hLines(tiers[t][1], x0, x1), axis: 'y' }],
        }));
      return { groups, texts: [], meta: { measure: `x:${n3(p)}` } };
    },
  };
}

const DOTS = {
  group: 'Grid',
  pitch: 5,
  lw: 0.17,
  build(a, o) {
    const p = o.spacing;
    const gx = snap(a.x, a.w, p);
    const gy = snap(a.y, a.h, p);
    if (gx.count < 4 || gy.count < 4) return null;
    const xs = range(gx.count, (i) => gx.start + i * p);
    const ys = range(gy.count, (i) => gy.start + i * p);
    let d = '';
    for (const y of ys) for (const x of xs) d += `M${n3(x)} ${n3(y)}h0`;
    const dia = Math.max(o.lw * 2.6, 0.35);
    return { groups: [{ tier: 'major', wMul: dia / o.lw, cap: 'round', paths: [{ d, axis: 'x' }] }], texts: [], meta: { measure: `x:${n3(p)}` } };
  },
};

const ISOMETRIC = {
  group: 'Grid',
  pitch: 5,
  lw: 0.12,
  // The pitch is the side of one triangle. Vertical lines sit side x cos 30 apart.
  build(a, o) {
    const s = o.spacing;
    const d = s * SQRT3_2;
    const gx = snap(a.x, a.w, d);
    const gy = snap(a.y, a.h, s);
    if (gx.count < 4 || gy.count < 4) return null;
    const rect = { x0: gx.start, y0: gy.start, x1: gx.start + gx.count * d, y1: gy.start + gy.count * s };
    const origin = [rect.x0, rect.y0];
    const verticals = vLines(range(gx.count, (i) => rect.x0 + i * d), rect.y0, rect.y1);
    const slopes = [30, 150].flatMap((th) => family(th, d, origin, rect));
    return {
      groups: [{ tier: 'minor', wMul: 1, paths: [{ d: verticals, axis: 'x' }, { d: segs(slopes) }] }],
      texts: [],
      meta: { measure: `x:${n3(d)}` },
    };
  },
};

const HEX = {
  group: 'Grid',
  pitch: 6,
  lw: 0.16,
  // The pitch is the side of one hexagon. Pointy-top cells; every edge is drawn once.
  build(a, o) {
    const s = o.spacing;
    const w = s * Math.sqrt(3);
    const rowH = s * 1.5;
    if (a.w < w * 4 || a.h < rowH * 4) return null;
    const cols = Math.floor(a.w / w) + 2;
    const rows = Math.floor(a.h / rowH) + 2;
    const ox = a.x + (a.w - Math.floor(a.w / w) * w) / 2;
    const oy = a.y + (a.h - Math.floor(a.h / rowH) * rowH) / 2;
    let d = '';
    for (let r = -1; r < rows; r++) {
      for (let c = -1; c < cols; c++) {
        const cx = ox + c * w + (r % 2 ? w / 2 : 0) + w / 2;
        const cy = oy + r * rowH + s;
        const pts = [
          [cx - w / 2, cy + s / 2],
          [cx - w / 2, cy - s / 2],
          [cx, cy - s],
          [cx + w / 2, cy - s / 2],
          [cx + w / 2, cy + s / 2],
        ];
        d += `M${pts.map(([x, y]) => `${n3(x)} ${n3(y)}`).join('L')}`;
      }
    }
    return { groups: [{ tier: 'minor', wMul: 1, clip: a, paths: [{ d }] }], texts: [], meta: { side: s } };
  },
};

const STAFF = {
  group: 'Music',
  pitch: 1.75,
  lw: 0.2,
  // The pitch is the space between two staff lines. 1.75 mm gives the 7 mm staff of standard manuscript paper.
  build(a, o) {
    const sp = o.spacing;
    const staffH = 4 * sp;
    const base = 13 * sp; // staff + gap, 22.75 mm at the default: twelve staves on A4
    const n = Math.floor((a.h + (base - staffH)) / base + 1e-9);
    if (n < 1) return null;
    const extra = n > 1 ? (a.h - n * staffH - (n - 1) * (base - staffH)) / (n - 1) : 0;
    const x1 = a.x + a.w;
    const ys = [];
    const bars = [];
    let clefs = '';
    for (let i = 0; i < n; i++) {
      const top = a.y + i * (base + extra);
      for (let j = 0; j < 5; j++) ys.push(top + j * sp);
      bars.push([a.x, top, a.x, top + staffH], [x1, top, x1, top + staffH]);
      if (o.doc.clef !== 'none') {
        const bottom = top + staffH;
        const cx = o.rtl ? x1 - 1.4 * sp : a.x + 1.2 * sp;
        clefs += `<path d="${TREBLE_PATH}" transform="translate(${n3(cx)} ${n3(bottom)}) scale(${n3(sp)} ${n3(-sp)})" fill="none" stroke-width="${n3(0.2)}" stroke-linecap="round" stroke-linejoin="round" vector-effect="none"/>`;
      }
    }
    return {
      groups: [
        { tier: 'minor', wMul: 1.2, paths: [{ d: hLines(ys, a.x, x1), axis: 'y' }, { d: segs(bars) }] },
      ],
      raw: clefs ? { tier: 'major', svg: clefs } : null,
      texts: [],
      meta: { measure: `y:${n3(sp)}` },
    };
  },
};

const TAB = {
  group: 'Music',
  pitch: 2.4,
  lw: 0.2,
  // Six lines. The pitch is the distance between two strings.
  build(a, o) {
    const sp = o.spacing;
    const staffH = 5 * sp;
    const base = 10 * sp;
    const n = Math.floor((a.h + (base - staffH)) / base + 1e-9);
    if (n < 1) return null;
    const extra = n > 1 ? (a.h - n * staffH - (n - 1) * (base - staffH)) / (n - 1) : 0;
    const x1 = a.x + a.w;
    const ys = [];
    const bars = [];
    const texts = [];
    const lx = o.rtl ? x1 - 4 * sp : a.x + 3.2 * sp;
    for (let i = 0; i < n; i++) {
      const top = a.y + i * (base + extra);
      for (let j = 0; j < 6; j++) ys.push(top + j * sp);
      bars.push([a.x, top, a.x, top + staffH], [x1, top, x1, top + staffH]);
      ['T', 'A', 'B'].forEach((ch, k) => texts.push({ x: lx, y: top + (1.0 + k * 1.5) * sp + 0.55 * sp, size: 1.7 * sp, anchor: 'middle', text: ch, weight: 700 }));
    }
    return {
      groups: [{ tier: 'minor', wMul: 1.2, paths: [{ d: hLines(ys, a.x, x1), axis: 'y' }, { d: segs(bars) }] }],
      texts,
      meta: { measure: `y:${n3(sp)}` },
    };
  },
};

const CALLIGRAPHY = {
  group: 'Hand',
  pitch: 2,
  lw: 0.15,
  // The pitch is the nib width. The x-height is `xheight` nib widths; ascender and descender are 0.8 of it.
  build(a, o) {
    const nib = o.spacing;
    const xh = o.doc.xheight ?? 5;
    const ad = Math.max(2, Math.round(xh * 0.8 * 2) / 2);
    const angle = o.doc.angle ?? 55;
    const rowH = (ad + xh + ad) * nib;
    const baseGap = 1.6 * nib;
    const rows = Math.floor((a.h + baseGap) / (rowH + baseGap) + 1e-9);
    if (rows < 1 || a.w < rowH) return null;
    const gap = rows > 1 ? (a.h - rows * rowH) / (rows - 1) : 0;
    const x1 = a.x + a.w;
    const solid = [];
    const dashed = [];
    const slants = [];
    const th = (angle * Math.PI) / 180;
    const run = rowH / Math.tan(th);
    const step = Math.min(20, Math.max(8, 4 * nib));
    for (let i = 0; i < rows; i++) {
      const top = a.y + i * (rowH + gap);
      dashed.push(top, top + rowH);
      solid.push(top + ad * nib, top + (ad + xh) * nib);
      const rect = { x0: a.x, y0: top, x1, y1: top + rowH };
      const kMin = -Math.ceil(Math.max(run, 0) / step);
      for (let k = kMin; a.x + k * step < x1 + 1e-9; k++) {
        const sx = a.x + k * step;
        const s = clipLine(sx, top + rowH, sx + run, top, rect);
        if (s) slants.push(s);
      }
    }
    return {
      groups: [
        { tier: 'minor', wMul: 0.8, paths: [{ d: segs(slants), slant: true }] },
        { tier: 'mid', wMul: 1.3, dash: '1.4 1.1', paths: [{ d: hLines(dashed, a.x, x1), axis: 'y' }] },
        { tier: 'major', wMul: 1.5, paths: [{ d: hLines(solid, a.x, x1), axis: 'y' }] },
      ],
      texts: [],
      meta: { measure: null, angle, nib, xh, rowH: n3(rowH) },
    };
  },
};

const CORNELL = {
  group: 'Notes',
  pitch: 7.1,
  lw: 0.18,
  build(a, o) {
    const p = o.spacing;
    const labels = { cues: 'Cues', notes: 'Notes', summary: 'Summary', ...(o.doc.labels || {}) };
    const cueW = Math.round(a.w * 0.3);
    const sumH = Math.round(Math.min(46, a.h * 0.2) / p) * p;
    const bodyH = a.h - sumH;
    const labelH = 6;
    const rtl = o.rtl;
    const split = rtl ? a.x + a.w - cueW : a.x + cueW;
    const nx0 = rtl ? a.x : split;
    const nx1 = rtl ? split : a.x + a.w;
    const rows = Math.floor((bodyH - labelH) / p + 1e-9);
    if (rows < 3 || sumH < 3 * p) return null;
    const ys = Array.from({ length: rows }, (_, i) => a.y + bodyH - (i + 0) * p).filter((y) => y > a.y + labelH);
    const sumRows = Math.floor((sumH - labelH) / p + 1e-9);
    const sys = Array.from({ length: sumRows }, (_, i) => a.y + bodyH + labelH + (i + 1) * p - 0).filter((y) => y < a.y + a.h);
    const frame = [
      [a.x, a.y, a.x + a.w, a.y],
      [a.x, a.y, a.x, a.y + a.h],
      [a.x + a.w, a.y, a.x + a.w, a.y + a.h],
      [a.x, a.y + a.h, a.x + a.w, a.y + a.h],
      [split, a.y, split, a.y + bodyH],
      [a.x, a.y + bodyH, a.x + a.w, a.y + bodyH],
      [nx0, a.y + labelH, nx1, a.y + labelH],
    ];
    const cueX = rtl ? a.x + a.w - 2 : a.x + 2;
    const noteX = rtl ? split - 2 : split + 2;
    const anchor = rtl ? 'end' : 'start';
    return {
      groups: [
        { tier: 'minor', wMul: 1, paths: [{ d: hLines(ys.map((y) => y), nx0, nx1), axis: 'y' }, { d: hLines(sys, a.x, a.x + a.w) }] },
        { tier: 'major', wMul: 2, paths: [{ d: segs(frame) }] },
      ],
      texts: [
        { x: cueX, y: a.y + 4.2, size: 2.8, anchor, text: labels.cues, weight: 600, label: true },
        { x: noteX, y: a.y + 4.2, size: 2.8, anchor, text: labels.notes, weight: 600, label: true },
        { x: cueX, y: a.y + bodyH + 4.2, size: 2.8, anchor, text: labels.summary, weight: 600, label: true },
      ],
      meta: { measure: `y:${n3(p)}` },
    };
  },
};

const ASPECTS = { '16:9': 16 / 9, '4:3': 4 / 3, '2.39:1': 2.39, '1:1': 1 };
export const ASPECT_IDS = Object.keys(ASPECTS);

const STORYBOARD = {
  group: 'Layout',
  pitch: 6.5,
  lw: 0.18,
  // The pitch is the spacing of the caption lines under each frame.
  build(a, o) {
    const p = o.spacing;
    const ar = ASPECTS[o.doc.aspect || '16:9'];
    const cols = a.w > a.h ? 3 : 2;
    const gx = 6;
    const gy = 6;
    const fw = (a.w - (cols - 1) * gx) / cols;
    const fh = fw / ar;
    const capLines = 3;
    const cellH = fh + 2 + capLines * p;
    const rows = Math.floor((a.h + gy) / (cellH + gy) + 1e-9);
    if (rows < 1) return null;
    const slack = rows > 1 ? (a.h - rows * cellH) / (rows - 1) : 0;
    const frames = [];
    const lines = [];
    const texts = [];
    let n = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        n++;
        const col = o.rtl ? cols - 1 - c : c;
        const x = a.x + col * (fw + gx);
        const y = a.y + r * (cellH + slack);
        frames.push([x, y, x + fw, y], [x + fw, y, x + fw, y + fh], [x + fw, y + fh, x, y + fh], [x, y + fh, x, y]);
        for (let k = 1; k <= capLines; k++) lines.push([x, y + fh + 2 + k * p - 1.2, x + fw, y + fh + 2 + k * p - 1.2]);
        texts.push({ x: x + 1.6, y: y + 4.2, size: 2.8, anchor: 'start', text: String(n), weight: 700, label: true });
      }
    }
    return {
      groups: [
        { tier: 'minor', wMul: 1, paths: [{ d: segs(lines) }] },
        { tier: 'major', wMul: 2, paths: [{ d: segs(frames) }] },
      ],
      texts,
      meta: { measure: null, frames: n },
    };
  },
};

const PLANNER = {
  group: 'Layout',
  pitch: 7,
  lw: 0.18,
  build(a, o) {
    const p = o.spacing;
    const landscape = a.w > a.h;
    const cols = landscape ? 4 : 2;
    const rows = 8 / cols;
    const cw = a.w / cols;
    const ch = a.h / rows;
    let locale = o.doc.lang || 'en';
    try {
      Intl.DateTimeFormat.supportedLocalesOf([locale]);
    } catch {
      locale = 'en';
    }
    const fmt = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' });
    const days = Array.from({ length: 7 }, (_, i) => fmt.format(new Date(Date.UTC(2024, 0, 1 + i))));
    const names = [...days, o.doc.labels?.notes || 'Notes'];
    const frame = [];
    const lines = [];
    const texts = [];
    names.forEach((name, i) => {
      const r = Math.floor(i / cols);
      const c = o.rtl ? cols - 1 - (i % cols) : i % cols;
      const x = a.x + c * cw;
      const y = a.y + r * ch;
      frame.push([x, y, x + cw, y], [x, y + ch, x + cw, y + ch], [x, y, x, y + ch], [x + cw, y, x + cw, y + ch]);
      frame.push([x, y + 8, x + cw, y + 8]);
      for (let yy = y + 8 + p; yy < y + ch - 1; yy += p) lines.push([x + 2, yy, x + cw - 2, yy]);
      texts.push({ x: o.rtl ? x + cw - 2.2 : x + 2.2, y: y + 5.6, size: 3.1, anchor: o.rtl ? 'end' : 'start', text: name, weight: 700, label: true });
    });
    return {
      groups: [
        { tier: 'minor', wMul: 1, paths: [{ d: segs(lines) }] },
        { tier: 'major', wMul: 1.8, paths: [{ d: segs(frame) }] },
      ],
      texts,
      meta: { measure: null },
    };
  },
};

export const KINDS = {
  'lined-wide': { ...lined(8.7), label: 'Wide ruled', blurb: 'Wide ruled lines, 8.7 mm apart.' },
  'lined-college': { ...lined(7.1), label: 'College ruled', blurb: 'College ruled lines, 7.1 mm apart.' },
  'lined-narrow': { ...lined(6.35), label: 'Narrow ruled', blurb: 'Narrow ruled lines, 6.35 mm (1/4 inch) apart.' },
  'graph-mm': { ...graph(1, 5, 10, 0.1), label: 'Millimetre graph', blurb: '1 mm squares with bolder lines every 5 and 10 mm.' },
  'graph-5mm': { ...graph(5, 0, 2, 0.15), label: '5 mm graph', blurb: '5 mm squares with a bolder line every centimetre.' },
  'graph-inch': { ...graph(2.54, 5, 10, 0.12), label: 'Inch graph', blurb: 'Tenths of an inch, with a bolder line at every half and whole inch.' },
  'graph-quarter': { ...graph(6.35, 0, 4, 0.15), label: 'Quarter-inch graph', blurb: '1/4 inch squares with a bolder line every inch.' },
  dots: { ...DOTS, label: 'Dot grid', blurb: 'A dot every 5 mm.' },
  isometric: { ...ISOMETRIC, label: 'Isometric grid', blurb: 'Triangles with 5 mm sides, lines at 30, 90 and 150 degrees.' },
  hex: { ...HEX, label: 'Hex grid', blurb: 'Hexagons with 6 mm sides, pointy side up.' },
  staff: { ...STAFF, label: 'Music staff', blurb: 'Five-line staves, 1.75 mm between lines, with a treble clef.' },
  tab: { ...TAB, label: 'Guitar tab', blurb: 'Six-line tab staves, 2.4 mm between strings.' },
  calligraphy: { ...CALLIGRAPHY, label: 'Calligraphy guides', blurb: 'Slant lines at your angle and rows sized in nib widths.' },
  cornell: { ...CORNELL, label: 'Cornell notes', blurb: 'A cue column, a notes column and a summary box.' },
  storyboard: { ...STORYBOARD, label: 'Storyboard', blurb: 'Film frames with caption lines.' },
  planner: { ...PLANNER, label: 'Weekly planner', blurb: 'Seven day boxes and a notes box.' },
};
export const KIND_IDS = Object.keys(KINDS);

/** Kind-specific fields, to warn when one is set on the wrong kind. */
export const KIND_FIELDS = {
  angle: ['calligraphy'],
  nib: ['calligraphy'],
  xheight: ['calligraphy'],
  clef: ['staff'],
  aspect: ['storyboard'],
  labels: ['cornell', 'planner'],
};
