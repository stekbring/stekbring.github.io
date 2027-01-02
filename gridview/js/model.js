// Uppdraget, så som det sparas och delas med appen Gridview Pilot.
//
// Version 1 är en yta. Flyglinjerna sparas aldrig, appen räknar ut dem själv:
//   {v: 1, name, area: [[lat, lon], ...], settings: {mode: "orto" | "3d", altitude, front, side, ...}}
// Version 2 är en rutt med egna punkter. Ett hus är en rutt som också har kvar varven den räknades ur:
//   {v: 2, type: "route", name, waypoints: [{lat, lon, alt, heading, pitch, photo, hover}], settings, orbit?}
// Version 3 är en yta som följer marken: som version 1, med settings.follow "ground" eller "trees" och höjderna sparade
// i terrain (se terrain.js), så att den går att flyga utan nät. altitude är då meter över marken eller trädtopparna.
// Annars är höjder meter över startplatsen. heading är null när nosen ska peka längs rutten.
// home är valfri: platsen där man tänker starta. Appen använder den riktiga startplatsen.
import { clamp, plane, bearing } from './geo.js';

export const CEILING = 130;      // appens tak
export const LEGAL = 120;        // högsta höjd över marken i öppen kategori
export const LIMITS = {
  altitude: [15, CEILING], front: [60, 90], side: [60, 90], speed: [2, 10], battery: [20, 60], distance: [100, 2000],
};
const DEFAULTS = { mode: 'orto', altitude: 50, front: 80, side: 75, speed: 5, battery: 30, distance: 500, angle: null, finish: 'home' };
const ROUTE_DEFAULTS = { speed: 4, battery: 30, distance: 500, finish: 'home' };
const ORBIT = { radius: [5, 150], low: [5, CEILING], high: [5, CEILING], rings: [1, 6], shots: [8, 72], aim: [0, 60] };
export const MAX_POINTS = 500;      // appens gräns för en rutt

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const spot = (p) => (Array.isArray(p) && num(p[0]) !== null && num(p[1]) !== null && Math.abs(p[0]) <= 85 && Math.abs(p[1]) <= 180 ? [p[0], p[1]] : null);
const title = (v) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);

function settings(given, base) {
  const s = given && typeof given === 'object' ? given : {};
  const out = {};
  // Okända fält följer med, så att en nyare app inte tappar något när uppdraget sparas här.
  for (const [k, v] of Object.entries(s)) if (['number', 'string', 'boolean'].includes(typeof v) || v === null) out[k] = v;
  for (const [k, v] of Object.entries(base)) {
    if (LIMITS[k]) out[k] = num(s[k]) === null ? v : clamp(s[k], ...LIMITS[k]);
  }
  if ('mode' in base) out.mode = s.mode === '3d' ? '3d' : 'orto';
  if ('angle' in base) out.angle = num(s.angle) === null ? null : ((s.angle % 180) + 180) % 180;
  if (!('mode' in base) || !['ground', 'trees'].includes(s.follow)) delete out.follow;
  out.finish = s.finish === 'hover' ? 'hover' : 'home';
  return out;
}

/** Höjderna i ett uppdrag, eller null om de inte håller ihop. */
function terrain(t) {
  if (!t || typeof t !== 'object') return null;
  const { lat0, lon0, dLat, dLon, rows, cols, ground, canopy } = t;
  if (![lat0, lon0, dLat, dLon].every((v) => num(v) !== null) || !(dLat > 0 && dLon > 0) || !Number.isInteger(rows) || !Number.isInteger(cols) || rows < 2 || cols < 2 || rows * cols > 20000) return null;
  const whole = (a) => Array.isArray(a) && a.length === rows * cols && a.every(Number.isInteger);
  if (!whole(ground) || (canopy && !whole(canopy))) return null;
  return { lat0, lon0, dLat, dLon, rows, cols, ground, canopy: canopy || null, source: String(t.source ?? '').slice(0, 200) };
}

export function point(p) {
  const at = p && spot([p.lat, p.lon]);
  if (!at) return null;
  return {
    lat: at[0], lon: at[1],
    alt: clamp(num(p.alt) ?? 30, 5, CEILING),
    heading: num(p.heading) === null ? null : ((p.heading % 360) + 360) % 360,
    pitch: clamp(num(p.pitch) ?? -45, -90, 0),
    photo: p.photo !== false,
    hover: clamp(num(p.hover) ?? 0, 0, 60),
  };
}

/** Gör ett säkert uppdrag av något som kommit utifrån, eller null. Ofärdiga uppdrag får ha för få punkter. */
export function clean(m) {
  if (!m || typeof m !== 'object') return null;
  const base = { name: title(m.name) || 'Uppdrag' };
  const home = spot(m.home);
  if (home) base.home = home;
  if (m.type === 'route' || Array.isArray(m.waypoints)) {
    const out = { v: 2, type: 'route', ...base, waypoints: (m.waypoints || []).slice(0, MAX_POINTS).map(point).filter(Boolean), settings: settings(m.settings, ROUTE_DEFAULTS) };
    if (m.orbit && typeof m.orbit === 'object') {
      out.orbit = { center: spot(m.orbit.center) };
      for (const [k, [lo, hi]] of Object.entries(ORBIT)) out.orbit[k] = clamp(num(m.orbit[k]) ?? ORBIT_START[k], lo, hi);
      if (out.orbit.center) out.waypoints = orbit(out.orbit);
    }
    return out;
  }
  if (!Array.isArray(m.area)) return null;
  const out = { v: 1, ...base, area: m.area.slice(0, 500).map(spot).filter(Boolean), settings: settings(m.settings, DEFAULTS) };
  if (out.settings.follow) { out.v = 3; const land = terrain(m.terrain); if (land) out.terrain = land; }
  return out;
}

const ORBIT_START = { radius: 20, low: 10, high: 25, rings: 3, shots: 24, aim: 3 };
export const kind = (m) => (m.orbit ? 'house' : m.type === 'route' ? 'route' : m.settings.mode);
export const KINDS = {
  orto: { name: 'Ortofoto', text: 'En karta av marken, fotad rakt uppifrån', blank: () => ({ v: 1, area: [], settings: { ...DEFAULTS } }) },
  '3d': { name: '3D av område', short: '3D', text: 'Tre rutnät, två av dem med lutad kamera', blank: () => ({ v: 1, area: [], settings: { ...DEFAULTS, mode: '3d' } }) },
  house: { name: '3D av hus', short: 'Hus', text: 'Varv runt huset på flera höjder', blank: () => ({ v: 2, type: 'route', waypoints: [], settings: { ...ROUTE_DEFAULTS, speed: 3 }, orbit: { center: null, ...ORBIT_START } }) },
  route: { name: 'Egen rutt', text: 'Dina egna punkter, med höjd och kamera i varje', blank: () => ({ v: 2, type: 'route', waypoints: [], settings: { ...ROUTE_DEFAULTS } }) },
};

/** Går det att flyga? Först då sparas och synkas uppdraget. */
export const ready = (m) => (m.type === 'route' ? m.waypoints.length >= 2 : m.area.length >= 3);

/** Punkterna runt ett hus, varv för varv medurs. Nosen pekar alltid mot mitten. */
export function orbit(o) {
  const flat = plane(o.center);
  const out = [];
  const [low, high] = [Math.min(o.low, o.high), Math.max(o.low, o.high)];
  for (let r = 0; r < o.rings; r++) {
    const alt = o.rings === 1 ? high : low + (high - low) * r / (o.rings - 1);
    for (let i = 0; i < o.shots; i++) {
      // Varven förskjuts lite, så att bilderna inte hamnar rakt över varandra.
      const a = (i + r / o.rings) / o.shots * 2 * Math.PI;
      const [lat, lon] = flat.from([Math.sin(a) * o.radius, Math.cos(a) * o.radius]);
      out.push({
        lat: +lat.toFixed(7), lon: +lon.toFixed(7), alt: +alt.toFixed(1),
        heading: +bearing([lat, lon], o.center).toFixed(1) % 360,
        pitch: +clamp(-Math.atan2(alt - o.aim, o.radius) * 180 / Math.PI, -90, 0).toFixed(1),
        photo: true, hover: 0,
      });
    }
  }
  return out;
}

export const points = (m) => (m.orbit ? (m.orbit.center ? [m.orbit.center, ...m.waypoints.map((p) => [p.lat, p.lon])] : [])
  : m.type === 'route' ? m.waypoints.map((p) => [p.lat, p.lon]) : m.area);
