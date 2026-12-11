// Delade hjälpfunktioner, sidhuvud och sidfot.
import { CONFIG } from './config.js';
import { DEMO, onUser } from './store.js';

/* ───────── format ───────── */
export const kr = (n) => Math.round(n).toLocaleString('sv-SE') + ' kr';
export const kgFmt = (n) => (Math.round(n * 10) / 10).toLocaleString('sv-SE', { maximumFractionDigits: 1 }) + ' kg';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const roundHalf = (n) => Math.ceil(n * 2) / 2;
export const monthKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
export const nextMonthKey = () => { const d = new Date(); d.setMonth(d.getMonth() + 1, 1); return monthKey(d); };
export const monthName = (key) => { const [y, m] = key.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('sv-SE', { month: 'long', year: 'numeric' }); };

// Månaden som nästa utkörning gäller (för "hoppa över")
export const deliveryMonth = (s) => (s.nextDelivery ? s.nextDelivery.slice(0, 7) : nextMonthKey());
// Ordernummer för en månadsleverans: ÅÅMM-kundnummer, t.ex. 2612-101. Kundnumret (custNo) sätts av admin.
export const orderNo = (month, custNo) => (custNo ? month.slice(2, 4) + month.slice(5, 7) + '-' + custNo : '');
export const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric' }) : '');

export const SIZES ={ sma: 'Små potatisar', stora: 'Stora potatisar', ingen: 'Ingen preferens' };
export const PAYMENTS = { kort: 'Kort', swish: 'Swish (automatiskt)', autogiro: 'Autogiro', faktura: 'Faktura' };
// Telefonnummer till +46-format
export const intlPhone = (p) => { let d = String(p || '').replace(/[^\d+]/g, ''); if (d.startsWith('00')) d = '+' + d.slice(2); if (d.startsWith('0')) d = '+46' + d.slice(1); return d.length >= 9 ? d : ''; };

/* ───────── avstånd & frakt ───────── */
export function haversineKm(a, b) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
// Returnerar { ring, index, price } eller null om utanför området
export function ringFor(km, s) {
  if (km > s.maxKm) return null;
  const rings = [...s.rings].sort((a, b) => a.toKm - b.toKm);
  for (let i = 0; i < rings.length; i++) if (km <= rings[i].toKm) return { ring: rings[i], index: i, from: i ? rings[i - 1].toKm : 0, price: rings[i].price };
  return null;
}

/* ───────── lådor & pris ───────── */
// Minsta uppsättning lådor som rymmer kg
export function boxesFor(kg, s) {
  const b = [...s.boxes].sort((a, c) => a.maxKg - c.maxKg);
  if (!b.length) return [];
  const big = b[b.length - 1];
  const out = [];
  let rest = kg;
  while (rest > big.maxKg + 1e-9) { out.push(big); rest -= big.maxKg; }
  out.push(b.find((x) => x.maxKg >= rest - 1e-9) || big);
  return out;
}
export function boxText(list) {
  const c = {};
  list.forEach((b) => { c[b.name] = (c[b.name] || 0) + 1; });
  return Object.entries(c).map(([n, k]) => (k > 1 ? k + ' × ' : '') + n).join(' + ');
}
export const depositFor = (kg, s) => boxesFor(kg, s).reduce((t, b) => t + b.price, 0);
export const potatoes = (kg, size, s) => Math.round((kg * 1000) / (s.gramsPerPotato[size] || 130));
export function monthly(kg, shipping, s) {
  const potato = kg * s.pricePerKg;
  return { potato, shipping: shipping || 0, total: potato + (shipping || 0) };
}

/* ───────── hur mycket behövs? ───────── */
// gram per portion
const PORTION = { vuxen: 230, tonaring: 260, barn: 130 };
const MULT = { liten: 0.8, normal: 1, stor: 1.25 };
export function kgNeeded({ vuxna = 2, tonaringar = 0, barn = 0, ggr = 3, portion = 'normal', extra = 0 }, s) {
  const perMeal = vuxna * PORTION.vuxen + tonaringar * PORTION.tonaring + barn * PORTION.barn;
  const kg = (perMeal * (MULT[portion] || 1) * ggr * 52 / 12) / 1000 + Number(extra || 0);
  return Math.max(s ? s.minKg : 2.5, roundHalf(kg));
}

/* ───────── geokodning (OpenStreetMap / Nominatim) ───────── */
const GKEY = 'koppotatis_geo2'; // ny nyckel: gamla cachen kunde ha sparat "hittades inte"
function gcache() { try { return JSON.parse(localStorage.getItem(GKEY)) || {}; } catch { return {}; } }
function gput(k, v) { const c = gcache(); c[k] = v; try { localStorage.setItem(GKEY, JSON.stringify(c)); } catch {} }
// Nominatim tillåter max en fråga per sekund, så frågorna köas
let nomQueue = Promise.resolve();
const nomSlot = () => { const p = nomQueue.then(() => new Promise((r) => setTimeout(r, 1100))); nomQueue = p; return nomQueue; };
// place = orten kunden skrev. Bland upp till fem träffar väljs den som ligger i rätt ort
// och helst har husnumret (det finns t.ex. en Storgatan både i Åseda och i Fröseke).
const norm = (t) => String(t || '').toLowerCase().trim();
function score(x, place, pn) {
  const a = x.address || {};
  let p = 0;
  if (a.house_number) p += 2;
  if (place && ['city', 'town', 'village', 'hamlet', 'suburb', 'isolated_dwelling', 'locality', 'neighbourhood', 'quarter'].some((f) => norm(a[f]) === norm(place))) p += 3;
  if (pn && String(a.postcode || '').replace(/\D/g, '') === pn) p += 1;
  return p;
}
async function nominatim(params, place = '', pn = '') {
  const k = 'n:' + new URLSearchParams(params).toString() + (place ? '|' + norm(place) : '');
  const hit = gcache()[k];
  if (hit) return hit;
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=${place ? 5 : 1}&countrycodes=se&addressdetails=1&` + new URLSearchParams(params);
  let r = null;
  for (let i = 0; i < 2; i++) { // ett nytt försök om servern säger "för många frågor"
    const wait = nomQueue; nomSlot(); await wait;
    r = await fetch(url, { headers: { 'Accept-Language': 'sv' } }).catch(() => null);
    if (r && r.ok) break;
    await new Promise((res) => setTimeout(res, 2000));
  }
  if (!r) throw new Error('Adressen kunde inte kontrolleras just nu. Försök igen senare.');
  if (!r.ok) throw new Error('Adressen kunde inte kontrolleras just nu. Försök igen senare.');
  const j = await r.json();
  const best = j.reduce((b, x) => (!b || score(x, place, pn) > score(b, place, pn) ? x : b), null);
  // exact = kartan känner till husnumret. Annars är det t.ex. mitten av gatan.
  const res = best ? { lat: +best.lat, lng: +best.lon, label: best.display_name, exact: !!(best.address && best.address.house_number) } : null;
  if (res) gput(k, res); // bara träffar sparas, så att ett postnummer kan hittas senare
  return res;
}
// Reserv för postnummer: Zippopotam (GeoNames postnummerlista, har en del postnummer som OpenStreetMap saknar)
async function zippo(pn) {
  const k = 'z:' + pn, hit = gcache()[k];
  if (hit) return hit;
  try {
    const r = await fetch('https://api.zippopotam.us/se/' + pn);
    if (!r.ok) return null;
    const p = ((await r.json()).places || [])[0];
    if (p) { const res = { lat: +p.latitude, lng: +p.longitude, label: p['place name'] }; gput(k, res); return res; }
  } catch {}
  return null;
}
// Prövar källorna i tur och ordning. Ett fel i en källa hoppar vidare till nästa.
// Felet skickas bara vidare om alla källor gav fel (t.ex. ingen uppkoppling).
async function firstHit(tries) {
  let err = null, errors = 0;
  for (const t of tries) { try { const r = await t(); if (r) return r; } catch (e) { err = e; errors++; } }
  if (errors === tries.length) throw err;
  return null;
}
export const cleanPostnr = (p) => String(p || '').replace(/\D/g, '').slice(0, 5);
export async function geocodePostnr(p) {
  const pn = cleanPostnr(p);
  if (pn.length !== 5) throw new Error('Skriv ett postnummer med fem siffror.');
  const spaced = pn.slice(0, 3) + ' ' + pn.slice(3);
  const exact = await firstHit([
    () => nominatim({ postalcode: spaced }),
    () => nominatim({ postalcode: pn }),
    () => zippo(pn),
  ]);
  if (exact) return exact;
  // Alla postnummer finns inte i kartdatan. Närliggande nummer ligger nästan alltid i samma ort,
  // så prova ±1 och ±2 och räkna på det (märks som ungefärligt).
  for (const d of [-1, 1, -2, 2]) {
    const ns = String(+pn + d).padStart(5, '0');
    if (ns.length !== 5 || ns.slice(0, 3) !== pn.slice(0, 3)) continue;
    const r = await nominatim({ postalcode: ns.slice(0, 3) + ' ' + ns.slice(3) }).catch(() => null);
    if (r) return Object.assign({}, r, { near: ns });
  }
  return null;
}
// Ort → position (används när postnumret inte finns i kartdatan)
export async function geocodeCity(city) {
  const c = String(city || '').trim();
  if (!c) throw new Error('Skriv en ort.');
  return firstHit([() => nominatim({ city: c }), () => nominatim({ q: c })]);
}
export async function geocodeAddress(street, postnr, city) {
  const pn = cleanPostnr(postnr), spaced = pn.slice(0, 3) + ' ' + pn.slice(3);
  return firstHit([
    () => nominatim({ street, city, postalcode: spaced }, city, pn),
    () => nominatim({ street, city }, city, pn),
    () => nominatim({ q: `${street}, ${city}` }, city, pn),
    () => geocodePostnr(pn),
    () => (city ? nominatim({ city }) : null),
  ]);
}
// Postnummer → { km, road, ring, price, inside }
// Hittas inte postnumret används orten (city) om den är angiven.
export async function shippingForPostnr(p, s, city) {
  let g = await geocodePostnr(p).catch((e) => { if (!city || cleanPostnr(p).length !== 5) throw e; return null; });
  if (!g && city) g = await geocodeCity(city);
  if (!g) { const e = new Error(city ? 'Varken postnumret eller orten hittades. Kontrollera stavningen.' : 'Postnumret hittades inte.'); e.notFound = true; throw e; }
  const { km, road } = await distanceFor(g, s);
  const r = ringFor(km, s);
  return { km, road, geo: g, near: g.near || null, inside: !!r, ring: r, price: r ? r.price : null };
}

/* ───────── körsträcka (OpenStreetMap / OSRM) ─────────
   s.distanceMode: 'bil' = körsträcka på väg, 'fagel' = fågelvägen.
   Svarar inte ruttjänsten används fågelvägen som reserv. */
const OSRM = 'https://router.project-osrm.org';
const RKEY = 'koppotatis_road';
export const roadMode = (s) => s.distanceMode === 'bil';
// Leveransmitten (fraktens och zonernas centrum). Saknas den används gården.
export const centerOf = (s) => s.center || s.origin;
function rcache() { try { return JSON.parse(localStorage.getItem(RKEY)) || {}; } catch { return {}; } }
function rsave(c) { try { localStorage.setItem(RKEY, JSON.stringify(c)); } catch {} }
const ll = (p) => `${(+p.lng).toFixed(5)},${(+p.lat).toFixed(5)}`;
async function osrmJson(path, ms = 10000) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(OSRM + path, { signal: ctl.signal });
    if (!r.ok) throw new Error('OSRM ' + r.status);
    const j = await r.json();
    if (j.code !== 'Ok') throw new Error('OSRM ' + j.code);
    return j;
  } finally { clearTimeout(t); }
}
// Körsträcka i km mellan två punkter
export async function roadKm(a, b) {
  const k = ll(a) + ';' + ll(b), c = rcache();
  if (c[k] != null) return c[k];
  // Upp till tre vägalternativ – det kortaste gäller (snabbaste vägen är inte alltid kortast)
  const j = await osrmJson(`/route/v1/driving/${k}?overview=false&alternatives=3`);
  const km = Math.round(Math.min(...j.routes.map((x) => x.distance)) / 100) / 10;
  c[k] = km; rsave(c);
  return km;
}
// Körsträcka från origin till många punkter (null där ingen väg hittas)
export async function roadKmMany(origin, pts, onProgress) {
  const out = [], N = 90;
  for (let i = 0; i < pts.length; i += N) {
    const part = pts.slice(i, i + N);
    const j = await osrmJson(`/table/v1/driving/${[origin, ...part].map(ll).join(';')}?sources=0&annotations=distance`, 20000);
    j.distances[0].slice(1).forEach((d) => out.push(d == null ? null : d / 1000));
    if (onProgress) onProgress(Math.min(1, (i + N) / pts.length));
    if (i + N < pts.length) await new Promise((r) => setTimeout(r, 400)); // snällt mot den fria servern
  }
  return out;
}
// Avstånd från gården enligt valt sätt. road = true om det är körsträcka.
export async function distanceFor(g, s) {
  if (roadMode(s)) { try { return { km: await roadKm(centerOf(s), g), road: true }; } catch {} }
  return { km: haversineKm(centerOf(s), g), road: false };
}
export const distWord = (road) => (road ? 'på väg' : 'fågelvägen');
export const milFmt = (km) => (km / 10).toFixed(1).replace('.', ',');

/* Fraktzoner efter körsträcka: från gården skickas strålar åt 36 håll.
   Längs varje stråle mäts körsträckan till punkter med jämna mellanrum,
   och zonens kant hamnar där körsträckan når ringens gräns. */
const ZONE_DIRS = 36, ZONE_STEPS = 25;
export const zonesKey = (s) => JSON.stringify([ll(centerOf(s)), s.maxKm, [...s.rings].map((r) => +r.toKm).sort((a, b) => a - b), ZONE_DIRS, ZONE_STEPS]);
function offset(o, bearing, km) {
  const r = Math.PI / 180;
  return { lat: o.lat + (km * Math.cos(bearing * r)) / 111.32, lng: o.lng + (km * Math.sin(bearing * r)) / (111.32 * Math.cos(o.lat * r)) };
}
// Returnerar { key, zones: [{ toKm, pts: 'lat,lng;lat,lng;…' }] } – strängar så att det går att spara i Firestore
export async function computeRoadZones(s, onProgress) {
  const key = zonesKey(s);
  const c = rcache();
  if (c.zones && c.zones.key === key) return c.zones;
  const rings = [...s.rings].map((r) => +r.toKm).sort((a, b) => a - b);
  const stepKm = s.maxKm / ZONE_STEPS;
  const pts = [];
  for (let d = 0; d < ZONE_DIRS; d++) for (let k = 1; k <= ZONE_STEPS; k++) pts.push(offset(centerOf(s), (360 / ZONE_DIRS) * d, stepKm * k));
  const dist = await roadKmMany(centerOf(s), pts, onProgress);
  const zones = rings.map((T) => {
    const radius = [];
    for (let d = 0; d < ZONE_DIRS; d++) {
      const row = dist.slice(d * ZONE_STEPS, (d + 1) * ZONE_STEPS);
      let pr = 0, pd = 0, edge = null;
      for (let k = 0; k < ZONE_STEPS; k++) {
        const v = row[k];
        if (v == null) continue;
        const next = row.slice(k + 1).find((x) => x != null);
        // Kanten = första punkten där körsträckan går över gränsen (och nästa punkt också gör det)
        if (v > T && (next == null || next > T)) { edge = pr + ((T - pd) / Math.max(v - pd, 1e-6)) * (stepKm * (k + 1) - pr); break; }
        if (v <= T) { pr = stepKm * (k + 1); pd = v; }
      }
      radius.push(Math.min(T, edge ?? pr));
    }
    const smooth = radius.map((r, i) => 0.25 * radius[(i + ZONE_DIRS - 1) % ZONE_DIRS] + 0.5 * r + 0.25 * radius[(i + 1) % ZONE_DIRS]);
    return { toKm: T, pts: smooth.map((r, i) => { const p = offset(centerOf(s), (360 / ZONE_DIRS) * i, r); return p.lat.toFixed(4) + ',' + p.lng.toFixed(4); }).join(';') };
  });
  const res = { key, zones };
  c.zones = res; rsave(c);
  return res;
}
// Zonerna som [[lat,lng], …] per ring, eller null om de inte går att få fram
export async function roadZones(s, onProgress) {
  let z = s.roadZones && s.roadZones.key === zonesKey(s) ? s.roadZones : null;
  if (!z) { try { z = await computeRoadZones(s, onProgress); } catch { return null; } }
  return z.zones.map((x) => ({ toKm: x.toKm, latlngs: x.pts.split(';').map((p) => p.split(',').map(Number)) }));
}

/* ───────── små UI-delar ───────── */
export function toast(msg, ms = 2600) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), ms);
}

const NAV = [
  ['index.html', 'Start'],
  ['prenumerera.html', 'Prenumerera'],
  ['kalkylator.html', 'Potatiskalkylator'],
  ['recept.html', 'Recept'],
  ['recensioner.html', 'Recensioner'],
];

export function chrome(active, base = '') {
  if (active === 'admin') return adminChrome(base);
  const head = document.createElement('div');
  head.innerHTML = `
  <div class="plaid" style="height:12px"></div>
  ${DEMO ? '<div class="demo-bar">Demoläge – allt sparas bara i den här webbläsaren. <a href="https://github.com/stekbring/stekbring.github.io/tree/main/koppotatis#readme">Så kopplar du Firebase</a></div>' : ''}
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="${base}index.html" aria-label="${esc(CONFIG.appName)} – startsidan">
        <img class="brand-word" src="${base}img/logo-olle.webp" alt="Olle" width="122" height="62">
        <span class="brand-sub">Potatisprenumeration<br>från Åseda</span>
      </a>
      <button class="menu-btn" aria-expanded="false" aria-controls="main-nav" aria-label="Meny">
        <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><path d="M4 7h18M4 13h18M4 19h18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>
      </button>
      <nav id="main-nav" class="main-nav">
        ${NAV.map(([h, t]) => `<a href="${base}${h}" ${active === h ? 'aria-current="page"' : ''}>${t}</a>`).join('')}
        <a href="${base}konto.html" class="btn btn-primary nav-account" ${active === 'konto.html' ? 'aria-current="page"' : ''}>Mitt potatiskonto</a>
      </nav>
    </div>
  </header>`;
  document.body.prepend(...head.children);

  const foot = document.createElement('footer');
  foot.className = 'site-footer';
  foot.innerHTML = `
    <div class="wrap footer-inner">
      <div class="footer-brand">
        <img src="${base}img/logo-O.webp" alt="" width="52" height="54">
        <div><strong>${esc(CONFIG.appName)}</strong><br><span>${esc(CONFIG.contact.address)} · ${esc(CONFIG.contact.email)} · ${esc(CONFIG.contact.phone)}</span></div>
      </div>
      <nav class="footer-nav" aria-label="Sidfot">
        ${NAV.map(([h, t]) => `<a href="${base}${h}" ${active === h ? 'aria-current="page"' : ''}>${t}</a>`).join('')}
        <a href="${base}konto.html" ${active === 'konto.html' ? 'aria-current="page"' : ''}>Mitt konto</a>
      </nav>
    </div>
    <div class="plaid" style="height:12px"></div>`;
  document.body.appendChild(foot);

  const btn = $('.menu-btn'), nav = $('#main-nav');
  btn.addEventListener('click', () => { const o = nav.classList.toggle('open'); btn.setAttribute('aria-expanded', o); });

  onUser((u) => {
    const a = $('.nav-account');
    a.textContent = u ? 'Mitt potatiskonto' : 'Logga in';
  });
}

// Adminsidornas eget sidhuvud: bara admin, ingen butiksmeny. En knapp tar en till butiken.
function adminChrome(base) {
  const head = document.createElement('div');
  head.innerHTML = `
  <div class="plaid" style="height:12px"></div>
  ${DEMO ? '<div class="demo-bar">Demoläge – allt sparas bara i den här webbläsaren. <a href="https://github.com/stekbring/stekbring.github.io/tree/main/koppotatis#readme">Så kopplar du Firebase</a></div>' : ''}
  <header class="site-header admin-header">
    <div class="wrap header-inner">
      <a class="brand" href="${base}../potatisadmin/" aria-label="Potatiskontoret – adminstart">
        <img class="brand-word" src="${base}img/logo-olle.webp" alt="Olle" width="122" height="62">
        <span class="brand-sub">Potatiskontoret<br>admin</span>
      </a>
      <a class="btn btn-small" href="${base}index.html">Gå till huvudsidan</a>
    </div>
  </header>`;
  document.body.prepend(...head.children);
  const foot = document.createElement('div');
  foot.className = 'plaid site-footer';
  foot.style.height = '12px';
  document.body.appendChild(foot);
}
