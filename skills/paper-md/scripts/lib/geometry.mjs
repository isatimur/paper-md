// Small geometry helpers. Every unit is a millimetre; one SVG user unit is 1 mm.

/** Round to 3 decimals (1 micrometre) and print without trailing zeros. */
export const n3 = (v) => String(Math.round(v * 1000) / 1000);

/** Clip the segment (x1,y1)-(x2,y2) to rect {x0,y0,x1,y1}. Liang-Barsky. Returns null when outside. */
export function clipLine(ax, ay, bx, by, r) {
  const dx = bx - ax;
  const dy = by - ay;
  const p = [-dx, dx, -dy, dy];
  const q = [ax - r.x0, r.x1 - ax, ay - r.y0, r.y1 - ay];
  let t0 = 0;
  let t1 = 1;
  for (let i = 0; i < 4; i++) {
    if (Math.abs(p[i]) < 1e-12) {
      if (q[i] < -1e-9) return null;
    } else {
      const t = q[i] / p[i];
      if (p[i] < 0) {
        if (t > t1) return null;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return null;
        if (t < t1) t1 = t;
      }
    }
  }
  if (t1 - t0 < 1e-9) return null;
  return [ax + t0 * dx, ay + t0 * dy, ax + t1 * dx, ay + t1 * dy];
}

/** Path data for horizontal lines at the given ys, from x0 to x1. */
export const hLines = (ys, x0, x1) => ys.map((y) => `M${n3(x0)} ${n3(y)}H${n3(x1)}`).join('');
/** Path data for vertical lines at the given xs, from y0 to y1. */
export const vLines = (xs, y0, y1) => xs.map((x) => `M${n3(x)} ${n3(y0)}V${n3(y1)}`).join('');
/** Path data for a list of [x1,y1,x2,y2] segments. */
export const segs = (list) => list.map(([a, b, c, d]) => `M${n3(a)} ${n3(b)}L${n3(c)} ${n3(d)}`).join('');

/**
 * Parallel lines at angle thetaDeg (direction, y down), spaced d apart (perpendicular),
 * one of them through origin, clipped to rect. Returns segments.
 */
export function family(thetaDeg, d, origin, rect) {
  const th = (thetaDeg * Math.PI) / 180;
  const dir = [Math.cos(th), Math.sin(th)];
  const nrm = [-Math.sin(th), Math.cos(th)];
  const cs = [[rect.x0, rect.y0], [rect.x1, rect.y0], [rect.x0, rect.y1], [rect.x1, rect.y1]].map(([x, y]) => nrm[0] * x + nrm[1] * y);
  const c0 = nrm[0] * origin[0] + nrm[1] * origin[1];
  const kMin = Math.ceil((Math.min(...cs) - c0) / d - 1e-9);
  const kMax = Math.floor((Math.max(...cs) - c0) / d + 1e-9);
  const L = Math.hypot(rect.x1 - rect.x0, rect.y1 - rect.y0) * 2;
  const out = [];
  for (let k = kMin; k <= kMax; k++) {
    const px = origin[0] + nrm[0] * k * d;
    const py = origin[1] + nrm[1] * k * d;
    const s = clipLine(px - dir[0] * L, py - dir[1] * L, px + dir[0] * L, py + dir[1] * L, rect);
    if (s) out.push(s);
  }
  return out;
}
