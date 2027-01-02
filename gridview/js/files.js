// Öppna och spara filer: KMZ, KML, GeoJSON, Litchis CSV och DJI:s KMZ (WPML).
import { unzipSync, zipSync, strToU8, strFromU8 } from './vendor/fflate.js';
import { clean, LIMITS, MAX_POINTS } from './model.js';
import { clamp, thin } from './geo.js';

export const ACCEPT = '.kmz,.kml,.csv,.geojson,.json';
const MAX_BYTES = 60e6;

/** Läser en fil och ger en lista med uppdrag. Kastar ett fel med text som går att visa. */
export async function read(file) {
  if (file.size > MAX_BYTES) throw new Error('Filen är för stor.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const name = file.name.replace(/\.[^.]+$/, '');
  const raw = parse(bytes, name);
  if (raw.some((m) => m.waypoints?.length > MAX_POINTS)) throw new Error(`Rutten har fler än ${MAX_POINTS} punkter.`);
  const found = raw.map(clean).filter((m) => m && (m.area ? m.area.length >= 3 : m.waypoints.length >= 2));
  if (!found.length) throw new Error('Filen innehåller ingen yta eller rutt.');
  return found;
}

function parse(bytes, name) {
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return kmz(bytes, name);
  const text = strFromU8(bytes).replace(/^\uFEFF/, '');
  if (/^\s*</.test(text)) return kml(text, name);
  if (/^\s*[{[]/.test(text)) return json(text, name);
  return csv(text, name);
}

function kmz(bytes, name) {
  let files;
  // Bara kartfilerna packas upp. Bilder och annat hoppas över, och storleken är begränsad.
  let total = 0;
  try {
    files = unzipSync(bytes, { filter: (f) => /\.(kml|wpml)$/i.test(f.name) && (total += f.originalSize) < MAX_BYTES });
  } catch { throw new Error('Filen går inte att packa upp.'); }
  const names = Object.keys(files).sort((a, b) => a.split('/').length - b.split('/').length);
  const out = [];
  for (const n of names.filter((f) => /\.kml$/i.test(f))) out.push(...kml(strFromU8(files[n]), name));
  if (out.some((m) => m.area || m.v)) return out.filter((m) => m.area || m.v);
  // DJI:s rutter: waylines.wpml har de färdiga punkterna, template.kml bara mallen.
  const lines = names.filter((f) => /\.wpml$/i.test(f)).flatMap((n) => kml(strFromU8(files[n]), name));
  return lines.length ? lines : out;
}

const all = (node, tag) => [...node.getElementsByTagNameNS('*', tag)];
const text = (node, tag) => all(node, tag)[0]?.textContent.trim() ?? '';
const number = (node, tag) => { const v = parseFloat(text(node, tag)); return Number.isFinite(v) ? v : null; };
const coords = (s) => s.trim().split(/\s+/).map((c) => c.split(',').map(Number)).filter((c) => Number.isFinite(c[0]) && Number.isFinite(c[1]));

/** Tar bort slutpunkten om den är samma som den första. */
function ring(pts) {
  const out = pts.map(([lon, lat]) => [lat, lon]);
  const [a, b] = [out[0], out.at(-1)];
  if (out.length > 1 && a[0] === b[0] && a[1] === b[1]) out.pop();
  return out;
}

function kml(source, name) {
  // En del program skriver prefix som aldrig deklareras. De tas bort i stället för att hela filen avvisas.
  let doc = new DOMParser().parseFromString(source, 'text/xml');
  if (doc.getElementsByTagName('parsererror').length) {
    doc = new DOMParser().parseFromString(source.replace(/(<\/?)[\w-]+:/g, '$1').replace(/\s[\w-]+:[\w-]+=("[^"]*"|'[^']*')/g, ''), 'text/xml');
  }
  if (doc.getElementsByTagName('parsererror').length) throw new Error('Filen är inte en giltig KML-fil.');

  const ours = all(doc, 'Data').filter((d) => d.getAttribute('name') === 'gridview');
  if (ours.length) {
    return ours.map((d) => { try { return JSON.parse(text(d, 'value')); } catch { return null; } }).filter(Boolean);
  }

  const marks = all(doc, 'Placemark');
  const label = (mark) => [...mark.children].find((c) => c.localName === 'name')?.textContent.trim() || name;
  const height = number(doc, 'globalShootHeight') ?? number(doc, 'globalHeight');
  const areas = all(doc, 'Polygon').map((p) => {
    const mark = p.closest('Placemark');
    const overlap = (tag, key) => { const v = number(doc, tag); return v === null ? {} : { [key]: clamp(v, ...LIMITS[key]) }; };
    return {
      name: mark ? label(mark) : name,
      area: ring(coords(text(all(p, 'outerBoundaryIs')[0] ?? p, 'coordinates'))),
      settings: { ...(height ? { altitude: height } : {}), ...overlap('orthoCameraOverlapH', 'front'), ...overlap('orthoCameraOverlapW', 'side') },
    };
  }).filter((a) => a.area.length >= 3);
  if (areas.length) return areas;

  const dji = marks.filter((m) => all(m, 'index').length && all(m, 'Point').length);
  if (dji.length > 1) return [{ name, type: 'route', waypoints: djiPoints(dji, height), settings: { speed: number(doc, 'autoFlightSpeed') ?? 4 } }];

  const lines = all(doc, 'LineString').map((l) => ({
    name: l.closest('Placemark') ? label(l.closest('Placemark')) : name, type: 'route',
    waypoints: thin(coords(text(l, 'coordinates')).map(([lon, lat, alt]) => ({ lat, lon, alt: relative(l, alt), photo: false })), MAX_POINTS),
  })).filter((l) => l.waypoints.length > 1);
  if (lines.length) return lines;

  const tracks = all(doc, 'Track').map((t) => ({
    name, type: 'route',
    waypoints: thin(all(t, 'coord').map((c) => c.textContent.trim().split(/\s+/).map(Number)).map(([lon, lat, alt]) => ({ lat, lon, alt: relative(t, alt), photo: false })), MAX_POINTS),
  })).filter((t) => t.waypoints.length > 1);
  if (tracks.length) return tracks;

  const single = marks.map((m) => all(m, 'Point')[0]).filter(Boolean);
  return [{ name, type: 'route', waypoints: single.map((p) => { const [lon, lat, alt] = coords(text(p, 'coordinates'))[0] ?? []; return { lat, lon, alt: relative(p, alt) }; }) }];
}

/** Bara höjder över marken går att använda. Höjd över havet säger inget utan startplatsens höjd. */
const relative = (node, alt) => (/relative/i.test(text(node, 'altitudeMode')) && alt >= 2 ? alt : 30);

function djiPoints(marks, height) {
  let pitch = -45;
  return marks.sort((a, b) => number(a, 'index') - number(b, 'index')).map((m) => {
    const [lon, lat] = coords(text(all(m, 'Point')[0], 'coordinates'))[0] ?? [];
    let photo = false; let hover = 0;
    for (const a of all(m, 'action')) {
      const what = text(a, 'actionActuatorFunc');
      if (what === 'takePhoto' || what === 'orientedShoot') photo = true;
      if (what === 'hover') hover += number(a, 'hoverTime') ?? 0;
      if (what === 'gimbalRotate' || what === 'gimbalEvenlyRotate' || what === 'orientedShoot') pitch = number(a, 'gimbalPitchRotateAngle') ?? pitch;
    }
    const own = number(m, 'waypointGimbalPitchAngle') ?? number(m, 'gimbalPitchAngle');
    const fixed = /smoothTransition|fixed/i.test(text(m, 'waypointHeadingMode'));
    return { lat, lon, alt: number(m, 'executeHeight') ?? number(m, 'height') ?? height ?? 30, heading: fixed ? number(m, 'waypointHeadingAngle') : null, pitch: own || pitch, photo, hover };
  });
}

function json(source, name) {
  let data;
  try { data = JSON.parse(source); } catch { throw new Error('Filen är inte giltig JSON.'); }
  if (data.area || data.waypoints) return [{ name, ...data }];
  const out = [];
  const walk = (o, label) => {
    if (!o || typeof o !== 'object') return;
    const title = o.properties?.name ?? label;
    if (o.type === 'FeatureCollection') (o.features || []).forEach((f) => walk(f, title));
    else if (o.type === 'Feature') walk(o.geometry, title);
    else if (o.type === 'GeometryCollection') (o.geometries || []).forEach((g) => walk(g, title));
    else if (o.type === 'Polygon') out.push({ name: title, area: ring(o.coordinates[0]) });
    else if (o.type === 'MultiPolygon') o.coordinates.forEach((c) => out.push({ name: title, area: ring(c[0]) }));
    else if (o.type === 'LineString') out.push({ name: title, type: 'route', waypoints: thin(o.coordinates.map(([lon, lat]) => ({ lat, lon, photo: false })), MAX_POINTS) });
  };
  try { walk(data, name); } catch { throw new Error('Filen är inte giltig GeoJSON.'); }
  return out;
}

/** Litchis CSV. Kolumnerna hittas på namn, så att äldre och nyare filer fungerar. */
function csv(source, name) {
  const rows = source.trim().split(/\r?\n/).map((r) => r.split(',').map((c) => c.trim().replace(/^"|"$/g, '')));
  const head = rows[0].map((h) => h.toLowerCase());
  const col = (...names) => head.findIndex((h) => names.includes(h));
  const [lat, lon, alt, heading, pitch, mode, speed] = [col('latitude', 'lat'), col('longitude', 'lon', 'lng'), col('altitude(m)', 'altitude'),
    col('heading(deg)', 'heading'), col('gimbalpitchangle'), col('gimbalmode'), col('speed(m/s)')];
  if (lat < 0 || lon < 0) throw new Error('CSV-filen saknar kolumnerna latitude och longitude.');
  const get = (r, i) => { const v = i < 0 ? NaN : parseFloat(r[i]); return Number.isFinite(v) ? v : null; };
  const waypoints = rows.slice(1).map((r) => {
    let photo = false; let hover = 0; let tilt = null;
    for (let a = 1; a <= 15; a++) {
      const type = get(r, col(`actiontype${a}`)); const value = get(r, col(`actionparam${a}`)) ?? 0;
      if (type === 0) hover += value / 1000;
      if (type === 1) photo = true;
      if (type === 5) tilt = value;
    }
    return { lat: get(r, lat), lon: get(r, lon), alt: get(r, alt) ?? 30, heading: get(r, heading), pitch: tilt ?? (get(r, mode) === 2 ? get(r, pitch) : null) ?? -45, photo, hover };
  }).filter((p) => p.lat !== null && p.lon !== null);
  const fast = rows.slice(1).map((r) => get(r, speed)).find((v) => v > 0);
  return [{ name, type: 'route', waypoints, settings: fast ? { speed: fast } : {} }];
}

const esc = (s) => String(s).replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** KMZ för appen, hubben och Google Earth. Uppdraget ligger som JSON i filen. */
export function toKmz(m) {
  const shape = m.type === 'route'
    ? `<LineString><altitudeMode>relativeToGround</altitudeMode><coordinates>${m.waypoints.map((p) => `${p.lon},${p.lat},${p.alt}`).join(' ')}</coordinates></LineString>`
    : `<Polygon><outerBoundaryIs><LinearRing><coordinates>${[...m.area, m.area[0]].map(([lat, lon]) => `${lon},${lat},0`).join(' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon>`;
  const doc = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${esc(m.name)}</name>
<Style id="s"><LineStyle><color>ffffffff</color><width>3</width></LineStyle><PolyStyle><color>40ffffff</color></PolyStyle></Style>
<Placemark><name>${esc(m.name)}</name><styleUrl>#s</styleUrl><ExtendedData><Data name="gridview"><value>${esc(JSON.stringify(m))}</value></Data></ExtendedData>
${shape}</Placemark></Document></kml>`;
  return new Blob([zipSync({ 'doc.kml': strToU8(doc) })], { type: 'application/vnd.google-earth.kmz' });
}

/** Litchis CSV, för rutter och för flyglinjerna i en yta. spacing är meter mellan bilderna när drönaren fotar under färd. */
export function toCsv(waypoints, speed, spacing = 0) {
  const actions = Array.from({ length: 15 }, (_, i) => `actiontype${i + 1},actionparam${i + 1}`).join(',');
  const head = `latitude,longitude,altitude(m),heading(deg),curvesize(m),rotationdir,gimbalmode,gimbalpitchangle,${actions},altitudemode,speed(m/s),poi_latitude,poi_longitude,poi_altitude(m),poi_altitudemode,photo_timeinterval,photo_distinterval`;
  const rows = waypoints.map((p) => {
    const act = [];
    if (p.hover) act.push([0, Math.round(p.hover * 1000)]);
    if (p.photo) act.push([1, 0]);
    while (act.length < 15) act.push([-1, 0]);
    return [p.lat.toFixed(7), p.lon.toFixed(7), p.alt, (p.heading ?? p.track ?? 0).toFixed(1), 0.2, 0, 2, p.pitch, ...act.flat(), 0, speed, 0, 0, 0, 0, -1, spacing ? spacing.toFixed(1) : -1].join(',');
  });
  return new Blob([[head, ...rows].join('\r\n') + '\r\n'], { type: 'text/csv' });
}

export function save(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'uppdrag';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
