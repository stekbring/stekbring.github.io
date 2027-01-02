// Rutten, tiden och bilderna. Räknas av appens egen planerare (planner/, samma kod som i Gridview Pilot),
// så att kartan visar det som flygs. Filerna i planner/ kommer färdiga därifrån och ändras inte här.
import { planMission } from './planner/planner.mjs';
import { dist } from './geo.js';

export const farthest = (path, from) => Math.max(...path.map((p) => dist(from, p)));
const WIDTH = 2 * 0.697 / 4000;   // bildens bredd per bildpunkt och meter: 82,1 graders bildvinkel, 4000 punkter

/** Ger {path, photos, follow, count, length, time, batteries, gsd, turns, spacing} eller {error}. */
export function plan(m) {
  let r;
  // Medan höjderna hämtas visas linjerna på en och samma höjd.
  const waiting = m.v === 3 && !m.terrain;
  const { follow, ...flat } = m.settings;
  try { r = planMission(waiting ? { ...m, v: 1, settings: flat } : m); } catch (e) { console.error(e); return { error: 'Rutten gick inte att räkna ut.' }; }
  if (r.error) return { error: r.error };
  const out = { count: r.photos, length: r.distance, time: r.seconds, batteries: r.batteries, speed: r.speed, top: r.top, above: r.aboveGround, follow: r.follow ?? null, waiting, gsd: m.area ? r.cm : null, spacing: 0 };
  if (m.type === 'route') {
    out.path = m.waypoints.map((p) => [p.lat, p.lon, p.alt]);
    out.photos = m.waypoints.filter((p) => p.photo).map((p) => [p.lat, p.lon]);
    out.turns = m.waypoints;
    const o = m.orbit;
    if (o) out.gsd = Math.hypot(o.radius, Math.max(...m.waypoints.map((p) => p.alt)) - o.aim) * WIDTH * 100;
    return out;
  }
  const legs = r.lines.map((l) => dist(l.a, l.b));
  out.path = r.lines.flatMap((l) => [[...l.a, l.alt], [...l.b, l.alt]]);
  out.turns = r.lines.flatMap((l) => [l.a, l.b].map(([lat, lon]) => ({ lat, lon, alt: l.alt, heading: (l.yaw + 360) % 360, pitch: l.pitch, photo: false, hover: 0 })));
  out.frame = [2 * 0.697 * m.settings.altitude, 2 * 0.523 * m.settings.altitude];
  out.spacing = legs.reduce((a, b) => a + b, 0) / Math.max(1, r.photos - r.lines.length);
  out.photos = r.lines.flatMap(({ a, b }, i) => {
    const n = Math.max(1, Math.round(legs[i] / out.spacing));
    return Array.from({ length: n + 1 }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  });
  return out;
}
