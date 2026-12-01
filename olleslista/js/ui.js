// Små hjälpfunktioner för gränssnittet: ikoner, ark (sheets), dialoger, toasts, format.
import * as api from './api.js';

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const P = {
  share: '<path d="M12 15V3M7 8l5-5 5 5M5 12v8h14v-8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  box: '<path d="M4 7h16v13H4zM4 7l2-3h12l2 3M12 7v13"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c1.8.7 3 2.4 3.5 5.2"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.4 4.2-6.5 8-6.5s7 2.1 8 6.5"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  qr: '<rect x="3.5" y="3.5" width="6" height="6" rx="1"/><rect x="14.5" y="3.5" width="6" height="6" rx="1"/><rect x="3.5" y="14.5" width="6" height="6" rx="1"/><path d="M14.5 14.5h2v2h-2zM18.5 18.5h2v2h-2zM18.5 14.5h2M14.5 18.5v2"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  print: '<path d="M7 9V4h10v5M7 17H5v-7h14v7h-2M7 14h10v6H7z"/>',
  gift: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8c-1.5-3-5-4-5-1.5S10 8 12 8zM12 8c1.5-3 5-4 5-1.5S14 8 12 8z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>',
  eyeoff: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c5 0 9 4.5 10 7a13 13 0 0 1-3 4.2M6.6 6.6A13 13 0 0 0 2 12c1 2.5 5 7 10 7 1.6 0 3-.4 4.3-1"/>',
  eye: '<path d="M2 12c1-2.5 5-7 10-7s9 4.5 10 7c-1 2.5-5 7-10 7S3 14.5 2 12z"/><circle cx="12" cy="12" r="3"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  rows: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  note: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7"/>',
  sort: '<path d="M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3"/>',
  filter: '<path d="M4 5h16l-6 7.5V19l-4 2v-8.5z"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4"/>',
  drag: '<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',
  restore: '<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/>',
  archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9M10 13h4"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.6-4M4 4v4h4M4 13a8 8 0 0 0 14.6 4M20 20v-4h-4"/>',
  upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  cart: '<circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/><path d="M3 4h2l2.4 11h10.4L20 7H6.2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  handshake: '<path d="M3 11l4-4 5 3 5-3 4 4M7 7v6l5 4 5-4V7M9.5 14.5L8 16M14.5 14.5L16 16"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  login: '<path d="M14 4h5v16h-5M10 8l4 4-4 4M14 12H3"/>',
  logout: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H8"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 7 8.5-7"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>',
};
export const icon = (n, s = 20, sw = 1.7) => `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="${n === 'starfill' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n === 'starfill' ? 'star' : n] || ''}</svg>`;
export const google = `<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.5z"/></svg>`;
export const apple = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.7-4.1zM13.9 5c.7-.9 1.2-2 1.1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.1.1 2.3-.6 3-1.5z"/></svg>`;

// ── format ──
const nf = new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 2 });
export function fmtPrice(n, cur = 'SEK') {
  if (n == null || n === '' || isNaN(n)) return '';
  const v = nf.format(Number(n));
  return cur === 'SEK' || !cur ? v + ' kr' : cur === 'EUR' ? v + ' €' : cur === 'USD' ? '$' + v : v + ' ' + cur;
}
// ── växelkurser: priser i andra valutor visas även i kronor ──
export const LOCAL_CUR = 'SEK';
const RATE_KEY = 'ol_rates';
let rates = null; // kronor per 1 enhet av valutan
try { rates = JSON.parse(localStorage.getItem(RATE_KEY) || 'null')?.rates || null; } catch {}
// Hämtar dagens kurser (ECB via Frankfurter, reserv open.er-api) högst två gånger per dag.
// Svarar true om det inte fanns några kurser alls innan, så att vyn kan ritas om.
export async function loadRates() {
  let at = 0;
  try { at = JSON.parse(localStorage.getItem(RATE_KEY) || 'null')?.at || 0; } catch {}
  if (rates && Date.now() - at < 12 * 3600e3) return false;
  const sources = [
    ['https://api.frankfurter.dev/v1/latest?base=' + LOCAL_CUR, (j) => j.rates],
    ['https://open.er-api.com/v6/latest/' + LOCAL_CUR, (j) => (j.result === 'success' ? j.rates : null)],
  ];
  for (const [url, pick] of sources) {
    try {
      const r = await fetch(url);
      const per = r.ok ? pick(await r.json()) : null; // valuta per 1 krona
      if (!per?.EUR) continue;
      const first = !rates;
      rates = Object.fromEntries(Object.entries(per).filter(([, v]) => v > 0).map(([k, v]) => [k, 1 / v]));
      try { localStorage.setItem(RATE_KEY, JSON.stringify({ at: Date.now(), rates })); } catch {}
      return first;
    } catch {}
  }
  return false;
}
export function toLocal(n, cur) {
  if (n == null || n === '' || isNaN(n)) return null;
  if (!cur || cur === LOCAL_CUR) return Number(n);
  const r = rates?.[String(cur).toUpperCase()];
  return r ? Number(n) * r : null;
}
// Vilken valuta som står överst när priset är i en annan valuta: 'local' (kronor, standard) eller 'orig'
export const priceOrder = () => (localStorage.getItem('ol_priceorder') === 'orig' ? 'orig' : 'local');
export function setPriceOrder(v) { try { localStorage.setItem('ol_priceorder', v === 'orig' ? 'orig' : 'local'); } catch {} }
// "448 kr" för pris i annan valuta, annars tomt
export function localText(n, cur) {
  if (!cur || cur === LOCAL_CUR) return '';
  const v = toLocal(n, cur);
  return v == null ? '' : fmtPrice(Math.round(v), LOCAL_CUR);
}
const both = (n, cur) => { const p = fmtPrice(n, cur); const l = p && localText(n, cur); return l ? (priceOrder() === 'orig' ? [p, l] : [l, p]) : null; };
// HTML: den valda valutan överst och den andra mindre under
export function priceHtml(n, cur) {
  const b = both(n, cur);
  return b ? `<span class="pr2"><span>${b[0]}</span><small>${b[1]}</small></span>` : fmtPrice(n, cur);
}
// Text på en rad: "448 kr (39,95 €)"
export function priceText(n, cur) {
  const b = both(n, cur);
  return b ? `${b[0]} (${b[1]})` : fmtPrice(n, cur);
}
export const parsePrice = (s) => {
  if (s == null) return null;
  let t = String(s).replace(/[^\d,.-]/g, '');
  if (!t) return null;
  if (t.includes(',') && t.includes('.')) t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (t.includes(',')) t = /,\d{1,2}$/.test(t) ? t.replace(',', '.') : t.replace(/,/g, '');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = parseFloat(t);
  return isNaN(n) ? null : n;
};
const months = ['jan', 'feb', 'mars', 'apr', 'maj', 'juni', 'juli', 'aug', 'sep', 'okt', 'nov', 'dec'];
export const fmtDate = (ms) => { if (!ms) return ''; const d = new Date(ms); return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`; };
export const dateInput = (ms) => (ms ? new Date(ms - new Date(ms).getTimezoneOffset() * 60000).toISOString().slice(0, 10) : '');
export const fromDateInput = (s) => (s ? new Date(s + 'T12:00:00').getTime() : null);
export function daysUntil(ms) { if (!ms) return null; const a = new Date(); a.setHours(0, 0, 0, 0); const b = new Date(ms); b.setHours(0, 0, 0, 0); return Math.round((b - a) / 86400000); }
export function untilText(ms) {
  const d = daysUntil(ms);
  if (d == null) return '';
  if (d < 0) return 'har varit';
  if (d === 0) return 'i dag';
  if (d === 1) return 'i morgon';
  return `om ${d} dagar`;
}
export function timeAgo(ms) {
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 60) return 'nyss';
  if (s < 3600) return Math.floor(s / 60) + ' min sedan';
  if (s < 86400) return Math.floor(s / 3600) + ' tim sedan';
  if (s < 86400 * 7) return Math.floor(s / 86400) + ' d sedan';
  return fmtDate(ms);
}
export const initials = (name) => String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
export function contrastOn(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return '#ffffff';
  const n = parseInt(m[1], 16); const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const L = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = 0.2126 * L(r) + 0.7152 * L(g) + 0.0722 * L(b);
  return lum > 0.4 ? '#161513' : '#f6f2ea';
}
export const debounce = (fn, ms = 400) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

// ── toast ──
let toastBox;
export function toast(msg, { action, onAction, ms = 3200 } = {}) {
  toastBox ||= Object.assign(document.body.appendChild(document.createElement('div')), { className: 'toasts', role: 'status' });
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button class="toast-act">${esc(action)}</button>` : ''}`;
  toastBox.appendChild(t);
  const close = () => { t.classList.add('out'); setTimeout(() => t.remove(), 300); };
  if (action) t.querySelector('button').onclick = () => { onAction?.(); close(); };
  setTimeout(close, ms);
}
export function errorToast(e) { console.error(e); toast(friendlyError(e)); }
export function friendlyError(e) {
  const c = e?.code || '';
  const map = {
    'auth/invalid-credential': 'Fel e-post eller lösenord.', 'auth/wrong-password': 'Fel lösenord.', 'auth/user-not-found': 'Hittade inget konto med den e-posten.',
    'auth/email-already-in-use': 'Det finns redan ett konto med den e-posten.', 'auth/weak-password': 'Lösenordet behöver minst 6 tecken.',
    'auth/invalid-email': 'Kolla e-postadressen.', 'auth/popup-closed-by-user': 'Inloggningen avbröts.', 'auth/popup-blocked': 'Webbläsaren blockerade inloggningsfönstret.',
    'auth/operation-not-allowed': 'Det inloggningssättet är inte påslaget i Firebase.', 'auth/network-request-failed': 'Ingen anslutning.',
    'permission-denied': 'Du har inte behörighet till det här.', unavailable: 'Ingen anslutning just nu.',
  };
  return map[c] || e?.message || 'Något gick fel.';
}

// ── ark (sheets) och dialoger ──
let sheetDepth = 0;
export function openSheet({ title = '', html = '', onMount, wide = false, onClose, cls = '' } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.style.zIndex = 100 + sheetDepth++;
  wrap.innerHTML = `<div class="sheet-backdrop"></div>
    <div class="sheet ${wide ? 'wide' : ''} ${cls}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet-grab" aria-hidden="true"></div>
      ${title ? `<div class="sheet-head"><h2>${esc(title)}</h2><button class="icon-btn" data-close aria-label="Stäng">${icon('x')}</button></div>` : `<button class="icon-btn sheet-x" data-close aria-label="Stäng">${icon('x')}</button>`}
      <div class="sheet-body">${html}</div>
    </div>`;
  document.body.appendChild(wrap);
  document.body.classList.add('noscroll');
  const sheetEl = wrap.querySelector('.sheet');
  let closed = false;
  const close = (val) => {
    if (closed) return; closed = true;
    wrap.classList.add('closing');
    sheetDepth--;
    setTimeout(() => { wrap.remove(); if (!document.querySelector('.sheet-wrap')) document.body.classList.remove('noscroll'); }, 280);
    document.removeEventListener('keydown', onKey);
    onClose?.(val);
  };
  wrap._close = close;
  const onKey = (e) => { if (e.key === 'Escape' && [...document.querySelectorAll('.sheet-wrap:not(.closing)')].pop() === wrap) close(); };
  document.addEventListener('keydown', onKey);
  wrap.querySelector('.sheet-backdrop').onclick = () => close();
  $$('[data-close]', wrap).forEach((b) => (b.onclick = () => close()));
  // dra ned för att stänga (mobil)
  const grab = wrap.querySelector('.sheet-grab');
  let y0 = null;
  grab.addEventListener('pointerdown', (e) => { y0 = e.clientY; grab.setPointerCapture(e.pointerId); });
  grab.addEventListener('pointermove', (e) => { if (y0 != null) sheetEl.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; });
  grab.addEventListener('pointerup', (e) => { if (y0 != null && e.clientY - y0 > 90) close(); else sheetEl.style.transform = ''; y0 = null; });
  const body = wrap.querySelector('.sheet-body');
  onMount?.(body, close, sheetEl);
  hydrate(body);
  setTimeout(() => { const f = body.querySelector('[autofocus]'); if (f && matchMedia('(pointer:fine)').matches) f.focus(); }, 320);
  return close;
}
export function closeAllSheets() { document.querySelectorAll('.sheet-wrap:not(.closing)').forEach((w) => w._close?.()); }
export function confirmBox({ title, text = '', ok = 'OK', cancel = 'Avbryt', danger = false }) {
  return new Promise((resolve) => {
    openSheet({
      title, cls: 'small',
      html: `${text ? `<p class="muted">${text}</p>` : ''}<div class="row-btns"><button class="btn ghost" data-no>${esc(cancel)}</button><button class="btn ${danger ? 'danger' : 'primary'}" data-yes>${esc(ok)}</button></div>`,
      onMount(el, close) { el.querySelector('[data-yes]').onclick = () => { resolve(true); close(true); }; el.querySelector('[data-no]').onclick = () => close(false); },
      onClose(v) { if (v !== true) resolve(false); },
    });
  });
}
export function promptBox({ title, label = '', value = '', placeholder = '', ok = 'OK', type = 'text', text = '' }) {
  return new Promise((resolve) => {
    let done = false;
    openSheet({
      title, cls: 'small',
      html: `${text ? `<p class="muted">${text}</p>` : ''}<form class="stack"><label class="field"><span>${esc(label)}</span><input class="input" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" autofocus></label><div class="row-btns"><button type="button" class="btn ghost" data-close>Avbryt</button><button class="btn primary">${esc(ok)}</button></div></form>`,
      onMount(el, close) {
        $$('[data-close]', el).forEach((b) => (b.onclick = () => close()));
        el.querySelector('form').onsubmit = (e) => { e.preventDefault(); done = true; resolve(el.querySelector('input').value.trim()); close(); };
      },
      onClose() { if (!done) resolve(null); },
    });
  });
}
export function menu(anchorItems) {
  // enkel åtgärdslista som ark
  return new Promise((resolve) => {
    let picked = null;
    openSheet({
      cls: 'small menu',
      html: `<div class="menu-list">${anchorItems.map((it, i) => it === '-' ? '<hr>' : `<button class="menu-item ${it.danger ? 'danger' : ''}" data-i="${i}">${it.icon ? icon(it.icon) : ''}<span>${esc(it.label)}</span></button>`).join('')}</div>`,
      onMount(el, close) { $$('[data-i]', el).forEach((b) => (b.onclick = () => { picked = anchorItems[b.dataset.i]; close(); })); },
      onClose() { resolve(picked); picked?.run?.(); },
    });
  });
}

// ── bilder ──
export function imgTag(ref, { alt = '', cls = '', fit } = {}) {
  if (!ref) return `<div class="img-ph ${cls}">${icon('gift', 34, 1.3)}</div>`;
  if (ref.startsWith('img:')) {
    // egna bilder (kollage, skärmdumpar) hämtas via workerns cachade bildadress – snabbt och utan att vänta på Firebase.
    // Går den inte att nå tar appen bilden från databasen i stället (se felhanteraren nedan).
    if (api.cfg.workerUrl && !api.isDemo()) return `<img class="${cls}" src="${esc(`${api.cfg.workerUrl}/i/${ref.slice(4)}`)}" data-ref="${esc(ref)}" data-done="1" alt="${esc(alt)}" ${fit ? `style="object-fit:${fit}"` : ''} loading="lazy" decoding="async">`;
    return `<img class="${cls}" data-ref="${esc(ref)}" alt="${esc(alt)}" ${fit ? `style="object-fit:${fit}"` : ''} decoding="async">`;
  }
  return `<img class="${cls}" src="${esc(ref)}" alt="${esc(alt)}" referrerpolicy="no-referrer" loading="lazy" decoding="async" data-ext ${fit ? `style="object-fit:${fit}"` : ''}>`;
}
export function hydrate(root = document) {
  for (const img of $$('img[data-ref]', root)) {
    if (img.dataset.done) continue;
    img.dataset.done = '1';
    api.resolveImg(img.dataset.ref).then((src) => { if (src) img.src = src; else img.replaceWith(phEl()); });
  }
}
function phEl() { const d = document.createElement('div'); d.className = 'img-ph'; d.innerHTML = icon('gift', 34, 1.3); return d; }
document.addEventListener('error', (e) => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement)) return;
  if (img.hasAttribute('data-ref') && !img.dataset.fb) { // workerns bildadress svarade inte – hämta från databasen
    img.dataset.fb = '1';
    api.resolveImg(img.dataset.ref).then((src) => { if (src) img.src = src; else img.replaceWith(phEl()); }).catch(() => img.replaceWith(phEl()));
    return;
  }
  if (!img.hasAttribute('data-ext')) return;
  if (!img.dataset.tried && api.cfg.workerUrl) { img.dataset.tried = '1'; img.src = api.proxied(img.getAttribute('src')); return; }
  img.replaceWith(phEl());
}, true);

export function compressImage(file, { max = 1200, quality = 0.82, maxBytes = 650000 } = {}) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      let w = img.naturalWidth, h = img.naturalHeight;
      let scale = Math.min(1, max / Math.max(w, h));
      const c = document.createElement('canvas');
      let q = quality, out;
      for (let i = 0; i < 6; i++) {
        c.width = Math.round(w * scale); c.height = Math.round(h * scale);
        const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        out = c.toDataURL('image/jpeg', q);
        if (out.length * 0.75 < maxBytes) break;
        q = Math.max(0.5, q - 0.1); scale *= 0.8;
      }
      URL.revokeObjectURL(url); resolve(out);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Kunde inte läsa bilden')); };
    img.src = url;
  });
}
export function pickFile(accept = 'image/*') {
  return new Promise((resolve) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept;
    i.onchange = () => resolve(i.files[0] || null);
    i.click();
  });
}

// ── kopiera / dela ──
export async function copyText(t, msg = 'Kopierat') {
  try { await navigator.clipboard.writeText(t); toast(msg); }
  catch { const ta = Object.assign(document.createElement('textarea'), { value: t }); document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast(msg); }
}
export async function shareNative({ title, text, url, files }) {
  if (navigator.share) {
    try { await navigator.share(files && navigator.canShare?.({ files }) ? { title, text, url, files } : { title, text, url }); return true; }
    catch (e) { if (e.name === 'AbortError') return false; }
  }
  await copyText(url || text, 'Länken är kopierad');
  return false;
}
export function avatarHtml(name, ref, size = 40) {
  return ref ? `<span class="avatar" style="width:${size}px;height:${size}px">${imgTag(ref, { alt: '' })}</span>` : `<span class="avatar" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.38)}px">${esc(initials(name))}</span>`;
}
export function burst(el) {
  // liten konfettiexplosion vid reservation
  const r = el.getBoundingClientRect();
  const box = document.createElement('div'); box.className = 'burst';
  box.style.left = r.left + r.width / 2 + 'px'; box.style.top = r.top + r.height / 2 + 'px';
  for (let i = 0; i < 14; i++) { const s = document.createElement('i'); s.style.setProperty('--a', (i / 14) * 360 + 'deg'); s.style.setProperty('--d', 40 + Math.random() * 40 + 'px'); box.appendChild(s); }
  document.body.appendChild(box); setTimeout(() => box.remove(), 900);
}
