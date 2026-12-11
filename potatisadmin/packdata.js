/* Gemensamt för packlistan och fraktsedlarna: vilka som ska ha potatis, i vilken ordning,
   och hur mycket av varje sort, storlek och låda. */
import { getSettings, listSubs, adminUpdateSub } from '../koppotatis/js/store.js';
import { VARIETIES, cleanVarieties, NO_PREF } from '../koppotatis/js/varieties.js';
import { haversineKm, boxesFor, depositFor, deliveryMonth, orderNo } from '../koppotatis/js/common.js';
import { cap } from '../koppotatis/js/coship.js';

export const SIZE = { sma: 'Små', stora: 'Stora', ingen: 'Blandat' };
export const SIZE_COLS = ['sma', 'stora', 'ingen'];
export const MIX = 'mix';
export const SORTS = [...VARIETIES.map((v) => ({ id: v.id, name: v.name })), { id: MIX, name: NO_PREF }];
export const ROUTE_KEY = 'potatis_rutt';

export const num = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
export const sizeOf = (x) => (SIZE[x.size] ? x.size : 'ingen');
export const isNew = (x) => !(x.stats?.deliveries || 0);
export const pantOf = (x, s) => x.deposit ?? depositFor(x.kg, s);
export const addr = (x) => [x.street, [x.postnr, x.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');
// kg per sort för en kund, { mix: kg } om kunden inte valt sort
export function sortsOf(x) {
  const c = cleanVarieties(x.varieties);
  return Object.keys(c).length ? c : { [MIX]: x.kg };
}

// Stor bokstav om texten är skriven helt med små eller stora bokstäver ("olle ahlgren", "KLAVRESTRÖM")
export const nice = (v) => { const w = String(v || '').trim(); return w && (w === w.toLocaleLowerCase('sv') || w === w.toLocaleUpperCase('sv')) ? cap(w) : w; };
export const orderOf = (x, month) => orderNo(month, x.custNo);

// Ger kunder utan kundnummer ett, i den ordning de blev kunder (101, 102, …). Behövs för ordernumret.
export async function ensureCustNos(subs) {
  const missing = subs.filter((x) => !x.custNo).sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')) || String(a.uid).localeCompare(String(b.uid)));
  if (!missing.length) return;
  let next = Math.max(100, ...subs.map((x) => +x.custNo || 0)) + 1;
  for (const x of missing) {
    const n = next++;
    try { await adminUpdateSub(x.uid, { custNo: n }); x.custNo = n; } catch { /* försöker igen nästa gång */ }
  }
}

// { s, month, go } – samma urval som utkörningen: aktiva som inte hoppar över månaden
export async function loadDelivery() {
  const s = await getSettings();
  const month = deliveryMonth(s);
  const all = await listSubs();
  await ensureCustNos(all);
  const go = all.filter((x) => (x.status || 'aktiv') === 'aktiv' && !(x.skip || []).includes(month));
  return { s, month, go };
}

// Rutten som räknades ut senast i admin, annars en påbörjad utkörning
function savedRounds(month) {
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const r = read(ROUTE_KEY);
  if (r && r.month === month && Array.isArray(r.rounds)) return { rounds: r.rounds, at: r.at, src: 'rutt' };
  const d = read('potatis_utkorning');
  if (d && !d.finished && Array.isArray(d.rounds) && Date.now() - Date.parse(d.startedAt) < 2 * 864e5) return { rounds: d.rounds, at: d.startedAt, src: 'utkorning' };
  return null;
}
// Vilken runda och vilket stopp kunden har i den sparade rutten: { round: 1, stop: 3, of: 2 } eller null
export function roundOf(uid, month) {
  const sv = savedRounds(month);
  if (!sv) return null;
  for (let i = 0; i < sv.rounds.length; i++) { const n = sv.rounds[i].indexOf(uid); if (n >= 0) return { round: i + 1, stop: n + 1, of: sv.rounds.length }; }
  return null;
}
function nearestOrder(list, origin) {
  const left = list.filter((x) => x.lat != null), out = [];
  let at = origin;
  while (left.length) {
    let bi = 0, bd = Infinity;
    left.forEach((x, i) => { const d = haversineKm(at, x); if (d < bd) { bd = d; bi = i; } });
    at = left.splice(bi, 1)[0]; out.push(at);
  }
  return out;
}

// Grupper i körordning: { groups: [{ title, round, list }], how }. order = 'route' | 'name'
export function makeGroups({ s, month, go }, order = 'route') {
  const byName = (a, b) => (a.name || '').localeCompare(b.name || '', 'sv');
  if (order === 'name') return { groups: [{ title: '', round: 0, list: [...go].sort(byName) }], how: 'Sorterat på namn.' };
  const sv = savedRounds(month), byId = new Map(go.map((x) => [x.uid, x])), used = new Set();
  let groups = [], how;
  if (sv) {
    groups = sv.rounds.map((r, i) => ({ title: sv.rounds.length > 1 ? `Runda ${i + 1}` : '', round: sv.rounds.length > 1 ? i + 1 : 0, list: r.map((u) => byId.get(u)).filter((x) => x && !used.has(x.uid) && used.add(x.uid)) })).filter((g) => g.list.length);
    const when = sv.at ? new Date(sv.at).toLocaleString('sv-SE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
    how = `Ruttordning från ${sv.src === 'rutt' ? 'rutten som räknades ut' : 'utkörningen som startades'} ${when}.`;
  } else {
    const nn = nearestOrder(go, s.origin); nn.forEach((x) => used.add(x.uid));
    if (nn.length) groups = [{ title: '', round: 0, list: nn }];
    how = 'Ingen rutt uträknad än, så ordningen är närmaste granne fågelvägen. Räkna ut rutten i admin för riktig körordning.';
  }
  const rest = go.filter((x) => !used.has(x.uid)).sort(byName);
  if (rest.length) groups.push({ title: groups.length ? 'Inte med i rutten' : '', round: 0, list: rest });
  return { groups, how };
}

// Antal lådor per storlek: [{ b, all, nu }] (nu = till nya kunder)
export function boxCounts(list, s) {
  const c = {};
  [...s.boxes].sort((a, b) => a.maxKg - b.maxKg).forEach((b) => { c[b.name] = { b, all: 0, nu: 0 }; });
  list.forEach((x) => boxesFor(x.kg, s).forEach((b) => { if (!c[b.name]) c[b.name] = { b, all: 0, nu: 0 }; c[b.name].all++; if (isNew(x)) c[b.name].nu++; }));
  return Object.values(c).filter((r) => r.all);
}
