// Kartan: bilden, ytan, rutten och handtagen man drar i.
/* global L */
import { TILES } from './config.js';
import { plane, dist, bearing } from './geo.js';
import { kind } from './model.js';
import { Tiles } from './tiles.js';

const VIEW = 'gridview:vy';
const LINE = '#fff';
const MARK = '#ffcf33';
const MAX_DOTS = 2500;

let saved = null;
try { saved = JSON.parse(localStorage.getItem(VIEW)); } catch { /* Ingen sparad vy. */ }

export const map = L.map('map', { zoomControl: false, attributionControl: false, preferCanvas: true, maxZoom: 21, zoomSnap: 0.25, wheelPxPerZoomLevel: 90, tap: false })
  .setView(saved?.at ?? [60.5, 15.5], saved?.zoom ?? 5);
L.control.attribution({ prefix: false, position: 'bottomright' }).addTo(map);
map.on('moveend', () => { try { localStorage.setItem(VIEW, JSON.stringify({ at: map.getCenter(), zoom: map.getZoom() })); } catch { /* Sparas inte. */ } });

const tile = (t, more) => L.tileLayer(t.url, { maxNativeZoom: t.max, maxZoom: 21, attribution: t.credit, ...more });
const photo = L.layerGroup([new Tiles(TILES.photo.url, { maxNativeZoom: TILES.photo.max, maxZoom: 21, attribution: TILES.photo.credit }), tile(TILES.names, { opacity: 0.75 })]);
const roads = tile(TILES.roads, { className: 'roads' });
photo.addTo(map);
export function swapLayer() {
  const on = map.hasLayer(photo);
  map.removeLayer(on ? photo : roads); (on ? roads : photo).addTo(map);
  return on ? 'Karta' : 'Flygbild';
}

const canvas = L.canvas({ padding: 0.4 });
map.createPane('land').style.zIndex = 250;
map.getPane('land').style.pointerEvents = 'none';
const landCanvas = L.canvas({ padding: 0.4, pane: 'land' });
const landLayer = L.layerGroup().addTo(map);
const others = L.layerGroup().addTo(map);
const shapes = L.layerGroup().addTo(map);
const handles = L.layerGroup().addTo(map);
const me = L.layerGroup().addTo(map);

/** Hur mycket av kartan som täcks av panelen och siffrorna. Sätts av app.js. */
let cover = { left: 0, bottom: 0, top: 0 };
export function setCover(c) { cover = c; }
export function fit(pts, zoom = 19) {
  if (!pts.length) return;
  map.fitBounds(L.latLngBounds(pts), { paddingTopLeft: [cover.left + 50, cover.top + 50], paddingBottomRight: [50, cover.bottom + 50], maxZoom: zoom });
}
/** Mitten av den del av kartan som syns. */
export function look(at, zoom) {
  const p = map.project(at, zoom).subtract([(cover.left) / 2, (cover.top - cover.bottom) / 2]);
  map.setView(map.unproject(p, zoom), zoom);
}
export function here(at, accuracy) {
  me.clearLayers();
  L.circle(at, { radius: accuracy, color: '#5cc3ff', weight: 1, fillOpacity: 0.1, interactive: false }).addTo(me);
  L.circleMarker(at, { radius: 6, color: '#fff', weight: 2, fillColor: '#5cc3ff', fillOpacity: 1, interactive: false }).addTo(me);
}

/** Alla uppdrag som tunna former, när inget är öppet. */
export function drawList(missions, open) {
  others.clearLayers(); shapes.clearLayers(); handles.clearLayers();
  for (const { id, data: m } of missions) {
    const style = { color: LINE, weight: 2, fillOpacity: 0.12, fillColor: LINE };
    const shape = m.orbit ? L.circle(m.orbit.center, { ...style, radius: m.orbit.radius })
      : m.type === 'route' ? L.polyline(m.waypoints.map((p) => [p.lat, p.lon]), { ...style, fill: false, weight: 3 }) : L.polygon(m.area, style);
    const tip = document.createElement('span'); tip.textContent = m.name;
    shape.bindTooltip(tip, { sticky: true, className: 'tip' }).on('click', () => open(id)).addTo(others);
  }
}

/** Höjdkurvor eller träd, under rutten. */
export function drawLand(lines, trees) {
  landLayer.clearLayers();
  if (lines) L.polyline(lines, { renderer: landCanvas, pane: 'land', color: '#cfe3ea', weight: 1, opacity: 0.6, interactive: false, smoothFactor: 0 }).addTo(landLayer);
  if (trees) L.imageOverlay(trees.url, trees.bounds, { pane: 'land', interactive: false }).addTo(landLayer);
}

/** Ytan eller rutten. plan har flyglinjen och fotoplatserna. */
export function drawShape(m, plan, drawing) {
  others.clearLayers(); shapes.clearLayers();
  const edge = { color: LINE, weight: 2, interactive: false, renderer: canvas };
  if (m.area) {
    if (m.area.length > 2) L.polygon(m.area, { ...edge, weight: 3, fillColor: LINE, fillOpacity: plan ? 0.07 : 0.14, dashArray: drawing ? '6 6' : null }).addTo(shapes);
    else L.polyline(m.area, { ...edge, dashArray: '6 6' }).addTo(shapes);
  }
  if (m.orbit?.center) L.circle(m.orbit.center, { ...edge, radius: m.orbit.radius, fill: false, weight: 1, opacity: 0.6 }).addTo(shapes);
  if (!plan?.path?.length) return;
  // Mörk kant under linjen, så att den syns på snö och ljusa åkrar.
  L.polyline(plan.path, { ...edge, color: '#081014', weight: 4, opacity: 0.4 }).addTo(shapes);
  L.polyline(plan.path, { ...edge, weight: m.area ? 1.5 : 2.5, opacity: 0.9 }).addTo(shapes);
  if (plan.photos.length <= MAX_DOTS && !(m.type === 'route' && !m.orbit)) {
    for (const p of plan.photos) L.circleMarker(p, { renderer: canvas, radius: 2.2, stroke: false, fillColor: MARK, fillOpacity: 0.95, interactive: false }).addTo(shapes);
  }
  if (m.orbit || m.area) {
    L.circleMarker(plan.path[0], { ...edge, radius: 6, color: '#081014', fillColor: MARK, fillOpacity: 1 }).addTo(shapes);
  }
}

const icon = (cls, html = '', size = 30) => L.divIcon({ className: `pin ${cls}`, html, iconSize: [size, size] });
function pin(at, cls, html, label, on) {
  const marker = L.marker(at, { icon: icon(cls, html), draggable: !!on.drag, keyboard: !!on.click, title: label, alt: label, zIndexOffset: on.top || 0, autoPan: true });
  if (on.click) marker.on('click', on.click);
  if (on.remove) marker.on('contextmenu', on.remove);
  if (on.drag) marker.on('drag', (e) => on.drag([e.latlng.lat, e.latlng.lng])).on('dragend', on.drop);
  return marker.addTo(handles);
}

/** Handtagen. edit har det som händer när man drar och klickar. */
export function drawHandles(m, state, edit) {
  handles.clearLayers();
  const what = kind(m);
  if (m.home) pin(m.home, 'home', 'H', 'Startplats', { drag: edit.moveHome, drop: edit.drop, top: 500 });
  if (what === 'house') {
    if (!m.orbit.center) return;
    const east = () => plane(m.orbit.center).from([m.orbit.radius, 0]);
    const rim = pin(east(), 'corner', '', 'Dra för att ändra avståndet', { drag: (p) => { edit.radius(dist(m.orbit.center, p)); }, drop: edit.drop });
    pin(m.orbit.center, 'middle', '<svg viewBox="0 0 24 24"><path d="M3 12 12 4l9 8M6 10v10h12V10"/></svg>', 'Huset', { drag: (p) => { edit.center(p); rim.setLatLng(east()); }, drop: edit.drop });
  } else if (what === 'route') {
    m.waypoints.forEach((p, i) => {
      const chosen = state.selected === i;
      const nose = p.heading ?? (i ? bearing([m.waypoints[i - 1].lat, m.waypoints[i - 1].lon], [p.lat, p.lon]) : m.waypoints[1] ? bearing([p.lat, p.lon], [m.waypoints[1].lat, m.waypoints[1].lon]) : 0);
      const arrow = chosen ? `<i style="transform:rotate(${nose.toFixed(0)}deg)"></i>` : '';
      pin([p.lat, p.lon], `number${chosen ? ' chosen' : ''}`, `${arrow}<b>${i + 1}</b>`, `Punkt ${i + 1}`, {
        click: () => edit.select(i), remove: () => edit.removePoint(i), drag: (q) => edit.movePoint(i, q), drop: edit.drop, top: chosen ? 900 : 0,
      });
      if (i && !state.drawing) halfway([m.waypoints[i - 1].lat, m.waypoints[i - 1].lon], [p.lat, p.lon], i);
    });
  } else {
    m.area.forEach((p, i) => {
      pin(p, `corner${state.selected === i ? ' chosen' : ''}${state.drawing && i === 0 && m.area.length > 2 ? ' first' : ''}`, '', `Hörn ${i + 1}`, {
        click: () => (state.drawing && i === 0 && m.area.length > 2 ? edit.finish() : edit.select(i)), remove: () => edit.removePoint(i), drag: (q) => edit.movePoint(i, q), drop: edit.drop,
      });
      if (!state.drawing) halfway(p, m.area[(i + 1) % m.area.length], i + 1);
    });
  }

  /** Små handtag mitt på kanterna, som lägger till en punkt. */
  function halfway(a, b, at) {
    if (map.latLngToLayerPoint(a).distanceTo(map.latLngToLayerPoint(b)) < 70) return;
    let added = false;
    const first = (q) => { if (!added) { added = true; edit.insert(at, q); } else edit.movePoint(at, q); };
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    pin(mid, 'half', '', 'Lägg till en punkt här', { drag: first, drop: edit.drop, click: () => { edit.insert(at, mid); edit.drop(); }, top: -500 });
  }
}
