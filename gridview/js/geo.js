// Räkning på kartan. Punkter är [lat, lon]. Små områden räknas som plana, i meter från en mittpunkt.
const R = 6371008.8;
const RAD = Math.PI / 180;

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function plane([lat0, lon0]) {
  const k = Math.cos(lat0 * RAD);
  return {
    to: ([lat, lon]) => [(lon - lon0) * RAD * R * k, (lat - lat0) * RAD * R],
    from: ([x, y]) => [lat0 + y / R / RAD, lon0 + x / (R * k) / RAD],
  };
}

export function dist(a, b) {
  const s = Math.sin((b[0] - a[0]) * RAD / 2) ** 2
    + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * Math.sin((b[1] - a[1]) * RAD / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

export function bearing(a, b) {
  const [x, y] = plane(a).to(b);
  return (Math.atan2(x, y) / RAD + 360) % 360;
}

export const center = (pts) => [
  pts.reduce((s, p) => s + p[0], 0) / pts.length,
  pts.reduce((s, p) => s + p[1], 0) / pts.length,
];

/** Ytan i kvadratmeter. */
export function size(pts) {
  const p = pts.map(plane(pts[0]).to);
  let sum = 0;
  p.forEach((a, i) => { const b = p[(i + 1) % p.length]; sum += a[0] * b[1] - b[0] * a[1]; });
  return Math.abs(sum) / 2;
}

export function length(path) {
  let sum = 0;
  for (let i = 1; i < path.length; i++) sum += Math.hypot(dist(path[i - 1], path[i]), (path[i][2] || 0) - (path[i - 1][2] || 0));
  return sum;
}

/** Glesar ut en linje till högst max punkter, så att formen ändras så lite som möjligt. */
export function thin(pts, max) {
  const good = pts.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon));
  if (good.length <= max) return good;
  const flat = good.map((p) => plane([good[0].lat, good[0].lon]).to([p.lat, p.lon]));
  const off = (i, a, b) => {
    const [dx, dy] = [flat[b][0] - flat[a][0], flat[b][1] - flat[a][1]];
    const t = clamp(((flat[i][0] - flat[a][0]) * dx + (flat[i][1] - flat[a][1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return Math.hypot(flat[i][0] - flat[a][0] - t * dx, flat[i][1] - flat[a][1] - t * dy);
  };
  for (let limit = 0.5; ; limit *= 1.6) {
    const keep = new Set([0, good.length - 1]);
    const work = [[0, good.length - 1]];
    while (work.length) {
      const [a, b] = work.pop();
      let [far, at] = [limit, -1];
      for (let i = a + 1; i < b; i++) { const d = off(i, a, b); if (d > far) { far = d; at = i; } }
      if (at > 0) { keep.add(at); work.push([a, at], [at, b]); }
    }
    if (keep.size <= max) return good.filter((_, i) => keep.has(i));
  }
}
