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
const GKEY = 'koppotatis_geo';
function gcache() { try { return JSON.parse(localStorage.getItem(GKEY)) || {}; } catch { return {}; } }
async function nominatim(params) {
  const k = new URLSearchParams(params).toString();
  const c = gcache();
  if (c[k]) return c[k];
  const r = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=se&' + k, { headers: { 'Accept-Language': 'sv' } });
  if (!r.ok) throw new Error('Adressen kunde inte kontrolleras just nu. Försök igen senare.');
  const j = await r.json();
  const res = j[0] ? { lat: +j[0].lat, lng: +j[0].lon, label: j[0].display_name } : null;
  c[k] = res; try { localStorage.setItem(GKEY, JSON.stringify(c)); } catch {}
  return res;
}
export const cleanPostnr = (p) => String(p || '').replace(/\D/g, '').slice(0, 5);
export async function geocodePostnr(p) {
  const pn = cleanPostnr(p);
  if (pn.length !== 5) throw new Error('Skriv ett postnummer med fem siffror.');
  const r = await nominatim({ postalcode: pn.slice(0, 3) + ' ' + pn.slice(3) });
  return r || nominatim({ postalcode: pn });
}
export async function geocodeAddress(street, postnr, city) {
  const pn = cleanPostnr(postnr);
  let r = null;
  try { r = await nominatim({ street, city, postalcode: pn.slice(0, 3) + ' ' + pn.slice(3) }); } catch {}
  if (!r) try { r = await nominatim({ q: `${street}, ${city}` }); } catch {}
  if (!r) r = await geocodePostnr(pn);
  return r;
}
// Postnummer → { km, ring, price, inside }
export async function shippingForPostnr(p, s) {
  const g = await geocodePostnr(p);
  if (!g) throw new Error('Postnumret hittades inte.');
  const km = haversineKm(s.origin, g);
  const r = ringFor(km, s);
  return { km, geo: g, inside: !!r, ring: r, price: r ? r.price : null };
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
      <nav class="footer-nav">
        ${NAV.map(([h, t]) => `<a href="${base}${h}">${t}</a>`).join('')}
        <a href="${base}konto.html">Mitt konto</a>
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
