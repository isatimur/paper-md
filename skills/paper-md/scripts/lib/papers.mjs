// Paper sizes in millimetres, portrait. Landscape swaps width and height.

export const PAPERS = {
  a3: { w: 297, h: 420, label: 'A3' },
  a4: { w: 210, h: 297, label: 'A4' },
  a5: { w: 148, h: 210, label: 'A5' },
  a6: { w: 105, h: 148, label: 'A6' },
  letter: { w: 215.9, h: 279.4, label: 'US Letter' },
  legal: { w: 215.9, h: 355.6, label: 'US Legal' },
  tabloid: { w: 279.4, h: 431.8, label: 'Tabloid' },
};
export const PAPER_IDS = Object.keys(PAPERS);
export const DEFAULT_PAPER = 'a4';
export const ORIENTATIONS = ['portrait', 'landscape'];

/** Sheet size in mm for a paper id and orientation. */
export function sheet(paperId, orientation = 'portrait') {
  const p = PAPERS[paperId];
  return orientation === 'landscape' ? { w: p.h, h: p.w } : { w: p.w, h: p.h };
}
