// Höjderna runt uppdraget: vad som behövs, uppslag i rutnätet, höjdkurvor och bilden av träden.
import { fetchTerrain } from './terrain.js';

const MARGIN = 220;   // appen kräver 200 m runt ytan och startplatsen
const SLACK = 80;     // lite till, så att små flyttar inte hämtar om
const LAT = 111320;

function box(pts, margin) {
  const lats = pts.map((p) => p[0]); const lons = pts.map((p) => p[1]);
  const [south, north] = [Math.min(...lats), Math.max(...lats)];
  const dy = margin / LAT; const dx = dy / Math.cos((south + north) / 2 * Math.PI / 180);
  return { south: south - dy, north: north + dy, west: Math.min(...lons) - dx, east: Math.max(...lons) + dx };
}

export function covers(t, pts) {
  const b = box(pts, MARGIN);
  return t.lat0 <= b.south && t.lon0 <= b.west && t.lat0 + (t.rows - 1) * t.dLat >= b.north && t.lon0 + (t.cols - 1) * t.dLon >= b.east;
}
export const fetchAround = (pts) => fetchTerrain(box(pts, MARGIN + SLACK));

/** Marken över havet och trädets höjd i en punkt, i meter. Null utanför rutnätet. */
export function at(t, [lat, lon]) {
  const y = (lat - t.lat0) / t.dLat; const x = (lon - t.lon0) / t.dLon;
  const r = Math.floor(y); const c = Math.floor(x);
  if (r < 0 || c < 0 || r >= t.rows - 1 || c >= t.cols - 1) return null;
  const [fy, fx] = [y - r, x - c]; const g = t.ground; const i = r * t.cols + c;
  const soil = (g[i] * (1 - fx) + g[i + 1] * fx) * (1 - fy) + (g[i + t.cols] * (1 - fx) + g[i + t.cols + 1] * fx) * fy;
  return { soil: soil / 10, tree: t.canopy ? t.canopy[Math.round(y) * t.cols + Math.round(x)] / 10 : null };
}

/** Höjdkurvor som korta streck [[lat, lon], [lat, lon]], med lagom många meter emellan. */
export function contours(t) {
  let [lo, hi] = [Infinity, -Infinity];
  for (const v of t.ground) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const step = [5, 10, 20, 50, 100, 200, 500].find((s) => (hi - lo) / s <= 25) ?? 1000;
  const out = [];
  const spot = (r, c) => [t.lat0 + r * t.dLat, t.lon0 + c * t.dLon];
  for (let r = 0; r < t.rows - 1; r++) {
    for (let c = 0; c < t.cols - 1; c++) {
      const corners = [[r, c], [r, c + 1], [r + 1, c + 1], [r + 1, c]].map(([y, x]) => [y, x, t.ground[y * t.cols + x] + 0.01]);
      const values = corners.map((p) => p[2]);
      for (let level = Math.ceil(Math.min(...values) / step) * step; level <= Math.max(...values); level += step) {
        const cuts = [];
        for (let k = 0; k < 4; k++) {
          const [a, b] = [corners[k], corners[(k + 1) % 4]];
          if ((a[2] < level) !== (b[2] < level)) { const f = (level - a[2]) / (b[2] - a[2]); cuts.push(spot(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)); }
        }
        for (let k = 0; k + 1 < cuts.length; k += 2) out.push([cuts[k], cuts[k + 1]]);
      }
    }
  }
  return { lines: out, step: step / 10 };
}

export const TALL = 30;
/** Träden som en bild, från genomskinligt till gult vid 30 meter, och bildens hörn. */
export function treeImage(t) {
  const canvas = document.createElement('canvas'); canvas.width = t.cols; canvas.height = t.rows;
  const draw = canvas.getContext('2d'); const image = draw.createImageData(t.cols, t.rows);
  for (let r = 0; r < t.rows; r++) {
    for (let c = 0; c < t.cols; c++) {
      const v = Math.min(1, t.canopy[r * t.cols + c] / 10 / TALL);
      const i = ((t.rows - 1 - r) * t.cols + c) * 4;
      if (v < 0.05) continue;
      image.data.set([20 + 235 * v, 110 + 97 * v, 120 - 69 * v, 90 + 130 * v], i);
    }
  }
  draw.putImageData(image, 0, 0);
  return { url: canvas.toDataURL(), bounds: [[t.lat0 - t.dLat / 2, t.lon0 - t.dLon / 2], [t.lat0 + (t.rows - 0.5) * t.dLat, t.lon0 + (t.cols - 0.5) * t.dLon]] };
}
