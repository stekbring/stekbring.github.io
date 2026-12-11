/* Orderregister och Kundregister i admin.
   Sök, sortera och filtrera alla ordrar (leveranser) och alla kunder,
   och läs allt om en order eller en kund i ett kort som öppnas ovanpå listan.
   Korten har egna adresser (#order/2701-119, #kund/<uid>) så att bakåtknappen fungerar
   och man kan hoppa mellan order och kund. */
import { listReviews, listRecipeReviews, listAdminNotes, saveAdminNote } from '../koppotatis/js/store.js';
import { VARIETIES, VAR, NO_PREF, cleanVarieties } from '../koppotatis/js/varieties.js';
import { $, $$, esc, kr, kgFmt, boxesFor, boxText, depositFor, potatoes, PAYMENTS, deliveryMonth, monthName, fmtDate, orderNo, toast } from '../koppotatis/js/common.js';
import { members, inviteDone, cap } from '../koppotatis/js/coship.js';
import { stars } from '../koppotatis/js/reviews.js';
import { byId as recipeById } from '../koppotatis/js/recipes.js';
import { roundOf, nice } from './packdata.js';

const SIZE = { sma: 'Små', stora: 'Stora', ingen: 'Blandad storlek' };
const STATE = { levererad: 'Levererad', planerad: 'Ska levereras', hoppar: 'Hoppar över' };
const VIA = { utkorning: 'Utkörningsläget (Leverans klar)', runda: 'Knappen Hela rundan levererad', knapp: 'Knappen Levererad', demo: 'Testdata' };
const CSTATE = { aktiv: 'Aktiv', pausad: 'Pausad', uppsagd: 'Uppsagd' };
const PAGE = 150;

let opt = null, notes = {}, revs = [], recRevs = [], extrasAt = 0;
let orders = [], shownOrders = [], shownCusts = [], orderLimit = PAGE, custLimit = PAGE, orderUid = '';

const S = () => opt.getSettings();
const subs = () => opt.getSubs();
const num = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
const lc = (v) => String(v ?? '').toLocaleLowerCase('sv');
const sortNames = (c) => { const ids = VARIETIES.map((v) => v.id).filter((id) => c[id]); return ids.length ? ids.map((id) => VAR[id].name) : [NO_PREF]; };
const sortsText = (c) => { const ids = VARIETIES.map((v) => v.id).filter((id) => c[id]); return ids.length ? ids.map((id) => `${num(c[id])} kg ${VAR[id].name}`).join(', ') : NO_PREF; };
const addrOf = (x) => [x.street, [x.postnr, x.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');
const mapsUrl = (q) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const roundText = (o) => (o.round ? (o.rounds > 1 ? `Runda ${o.round} · stopp ${o.stop}` : `Stopp ${o.stop}`) : '');
const kLink = (uid, text) => `<a href="#kund/${encodeURIComponent(uid)}" data-sheet>${text}</a>`;
const oLink = (o, text) => `<a href="#order/${encodeURIComponent(o.id)}" data-sheet>${text}</a>`;
// Månad ur ordernumret (2701-119 → 2027-01), annars ur datumet
function monthOf(order, date) {
  const m = /^(\d{2})(\d{2})-/.exec(order || '');
  if (m) return '20' + m[1] + '-' + m[2];
  return date ? date.slice(0, 7) : '';
}
const cstate = (x) => x.status || 'aktiv';
const skipsNow = (x) => (x.skip || []).includes(deliveryMonth(S()));

/* ───────── ordrar ───────── */
// En order = en rad i kundens leveranshistorik, plus månadens kommande leverans.
// Äldre leveranser saknar detaljer (sort, låda, pris …) – då används kundens nuvarande prenumeration (approx).
function fromHistory(x, h, i) {
  const s = S(), snap = h.size != null || h.sorts != null;
  const kg = +h.kg || 0;
  const o = {
    id: h.order || `${x.uid}:${i}`, no: h.order || '', uid: x.uid, x, i, state: 'levererad', date: h.date, month: monthOf(h.order, h.date),
    kg, sorts: snap ? cleanVarieties(h.sorts) : scaleSorts(x, kg), size: (snap ? h.size : x.size) || 'ingen',
    boxes: h.boxes || boxText(boxesFor(kg, s)), kr: h.kr ?? Math.round(kg * s.pricePerKg), ship: h.ship ?? opt.shipOf(x),
    pay: h.pay || x.payment || '', paid: !!h.paid, round: h.round || 0, stop: h.stop || 0, rounds: h.rounds || 0,
    first: h.first ?? i === 0, pant: h.pant ?? (i === 0 ? x.deposit ?? depositFor(kg, s) : 0), co: h.co ?? '', coN: h.coN || 0,
    via: h.via || '', addr: h.addr || addrOf(x), approx: !snap,
  };
  o.total = o.kr + o.ship;
  return o;
}
// Sorterna skalade till leveransens vikt (om kunden ändrat kg sedan dess)
function scaleSorts(x, kg) {
  const c = cleanVarieties(x.varieties), t = Object.values(c).reduce((a, b) => a + b, 0);
  if (!t || Math.abs(t - kg) < 0.01) return c;
  return Object.fromEntries(Object.entries(c).map(([id, v]) => [id, Math.round((v / t) * kg * 2) / 2]));
}
function planned(x) {
  const s = S(), month = deliveryMonth(s), no = orderNo(month, x.custNo), r = roundOf(x.uid, month);
  const first = !(x.stats?.deliveries || 0);
  const o = {
    id: no || `${x.uid}:plan`, no, uid: x.uid, x, i: -1, state: skipsNow(x) ? 'hoppar' : 'planerad', date: s.nextDelivery || '', month,
    kg: x.kg, sorts: cleanVarieties(x.varieties), size: x.size || 'ingen', boxes: boxText(boxesFor(x.kg, s)),
    kr: Math.round(x.kg * s.pricePerKg), ship: opt.shipOf(x), pay: x.payment || '', paid: false,
    round: r?.round || 0, stop: r?.stop || 0, rounds: r?.of || 0, first, pant: first ? x.deposit ?? depositFor(x.kg, s) : 0,
    co: opt.coOf(x).g ? x.coGroup : '', coN: opt.coOf(x).n, via: '', addr: addrOf(x), approx: false,
  };
  o.total = o.kr + o.ship;
  return o;
}
function buildOrders() {
  const month = deliveryMonth(S()), out = [];
  for (const x of subs()) {
    const h = x.history || [];
    h.forEach((e, i) => out.push(fromHistory(x, e, i)));
    if (cstate(x) !== 'aktiv') continue;
    const no = orderNo(month, x.custNo);
    const done = h.some((e) => (no ? e.order === no || String(e.order || '').startsWith(no + '-') : monthOf(e.order, e.date) === month));
    if (!done) out.push(planned(x));
  }
  orders = out;
  return out;
}
// Allt som går att söka på för en order
const orderHay = (o) => lc([o.no, o.x.name, o.x.email, o.x.phone, o.addr, o.x.city, o.x.custNo ? 'kundnr ' + o.x.custNo : '', ...sortNames(o.sorts), SIZE[o.size], o.boxes, PAYMENTS[o.pay], STATE[o.state],
  o.state === 'levererad' ? (o.paid ? 'betald' : 'obetald') : '', roundText(o), o.date ? fmtDate(o.date) : '', o.month ? monthName(o.month) : '', o.first ? 'ny kund' : '', o.co ? 'samfrakt ' + o.co : ''].join(' '));

/* ───────── sökning, filter och sortering ───────── */
const terms = (q) => lc(q).split(/\s+/).filter(Boolean);
const matches = (hay, q) => terms(q).every((t) => hay.includes(t));
const cmpStr = (a, b) => String(a || '').localeCompare(String(b || ''), 'sv');

const ORDER_SORTS = {
  datum: { label: 'Datum', f: (a, b) => cmpStr(a.date || '9', b.date || '9') || cmpStr(a.no, b.no), def: -1 },
  order: { label: 'Ordernr', f: (a, b) => cmpStr(a.month, b.month) || (a.x.custNo || 0) - (b.x.custNo || 0) || cmpStr(a.no, b.no), def: -1 },
  namn: { label: 'Namn', f: (a, b) => cmpStr(a.x.name, b.x.name) || cmpStr(a.date, b.date), def: 1 },
  ort: { label: 'Ort', f: (a, b) => cmpStr(a.x.city, b.x.city) || cmpStr(a.x.name, b.x.name), def: 1 },
  vikt: { label: 'Vikt', f: (a, b) => a.kg - b.kg, def: -1 },
  sort: { label: 'Sorter', f: (a, b) => cmpStr(sortNames(a.sorts).join(), sortNames(b.sorts).join()), def: 1 },
  storlek: { label: 'Storlek', f: (a, b) => cmpStr(SIZE[a.size], SIZE[b.size]), def: 1 },
  lada: { label: 'Låda', f: (a, b) => cmpStr(a.boxes, b.boxes), def: 1 },
  runda: { label: 'Runda', f: (a, b) => (a.round || 99) - (b.round || 99) || (a.stop || 0) - (b.stop || 0), def: 1 },
  pris: { label: 'Pris', f: (a, b) => a.total - b.total, def: -1 },
  betald: { label: 'Obetalda först', f: (a, b) => rankPaid(a) - rankPaid(b), def: 1 },
};
const rankPaid = (o) => (o.state === 'levererad' ? (o.paid ? 2 : 0) : 1);
const CUST_SORTS = {
  namn: { label: 'Namn', f: (a, b) => cmpStr(a.name, b.name), def: 1 },
  kundnr: { label: 'Kundnr', f: (a, b) => (a.custNo || 0) - (b.custNo || 0), def: 1 },
  ort: { label: 'Ort', f: (a, b) => cmpStr(a.city, b.city) || cmpStr(a.name, b.name), def: 1 },
  sedan: { label: 'Kund sedan', f: (a, b) => cmpStr(a.createdAt, b.createdAt), def: -1 },
  kg: { label: 'Kg per månad', f: (a, b) => a.kg - b.kg, def: -1 },
  pris: { label: 'Pris per månad', f: (a, b) => opt.priceOf(a) - opt.priceOf(b), def: -1 },
  levererat: { label: 'Levererat totalt', f: (a, b) => (a.stats?.deliveredKg || 0) - (b.stats?.deliveredKg || 0), def: -1 },
  leveranser: { label: 'Antal leveranser', f: (a, b) => (a.stats?.deliveries || 0) - (b.stats?.deliveries || 0), def: -1 },
  obetalt: { label: 'Obetalt', f: (a, b) => custMoney(a).unpaid - custMoney(b).unpaid, def: -1 },
  senast: { label: 'Senaste leverans', f: (a, b) => cmpStr(a.lastDelivery, b.lastDelivery), def: -1 },
  avstand: { label: 'Avstånd', f: (a, b) => (a.km ?? 1e9) - (b.km ?? 1e9), def: 1 },
};
function sortOpts(sorts) {
  return Object.entries(sorts).flatMap(([k, v]) => k === 'betald' ? [`<option value="betald:1">${v.label}</option>`]
    : [[1, ' ↑'], [-1, ' ↓']].sort((a, b) => (a[0] === v.def ? -1 : b[0] === v.def ? 1 : 0)).map(([d, arrow]) => `<option value="${k}:${d}">${v.label}${arrow}</option>`)).join('');
}
function applySort(list, sorts, val) {
  const [k, d] = String(val).split(':'), f = (sorts[k] || Object.values(sorts)[0]).f, dir = +d || 1;
  return list.sort((a, b) => f(a, b) * dir);
}
const opts = (pairs, all = 'Alla') => `<option value="">${all}</option>` + pairs.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');
// Behåller valet när listan med alternativ byggs om
function fillSelect(sel, html) { const v = sel.value; sel.innerHTML = html; if ([...sel.options].some((o) => o.value === v)) sel.value = v; }

/* ───────── Orderregistret ───────── */
function orderFilters() {
  const s = S(), ms = [...new Set(orders.map((o) => o.month).filter(Boolean))].sort().reverse();
  const cities = [...new Set(orders.map((o) => nice(o.x.city)).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'sv'));
  const boxes = [...new Set([...s.boxes.map((b) => b.name), ...orders.flatMap((o) => o.boxes.split(' + ').map((t) => t.replace(/^\d+ × /, '')))])].filter(Boolean);
  const nR = Math.max(1, ...orders.map((o) => o.round || 0));
  fillSelect($('#of-state'), opts(Object.entries(STATE)));
  fillSelect($('#of-paid'), opts([['betald', 'Betalda'], ['obetald', 'Obetalda']]));
  fillSelect($('#of-month'), opts(ms.map((m) => [m, monthName(m)])));
  fillSelect($('#of-sort'), opts([...VARIETIES.map((v) => [v.id, v.name]), ['mix', NO_PREF]]));
  fillSelect($('#of-size'), opts(Object.entries(SIZE)));
  fillSelect($('#of-box'), opts(boxes.map((b) => [b, b])));
  fillSelect($('#of-round'), opts([...Array.from({ length: nR }, (_, i) => [String(i + 1), `Runda ${i + 1}`]), ['0', 'Utan runda']]));
  fillSelect($('#of-pay'), opts(Object.entries(PAYMENTS)));
  fillSelect($('#of-kind'), opts([['ny', 'Nya kunder (första lådan)'], ['co', 'Samfrakt']]));
  fillSelect($('#of-city'), opts(cities.map((c) => [c, c])));
  if (!$('#of-order').options.length) $('#of-order').innerHTML = sortOpts(ORDER_SORTS);
}
function filterOrders() {
  const v = (id) => $(id).value, q = $('#of-q').value;
  const from = v('#of-from'), to = v('#of-to');
  return applySort(orders.filter((o) => (!orderUid || o.uid === orderUid)
    && (!v('#of-state') || o.state === v('#of-state'))
    && (!v('#of-paid') || (o.state === 'levererad' && o.paid === (v('#of-paid') === 'betald')))
    && (!v('#of-month') || o.month === v('#of-month'))
    && (!v('#of-sort') || (v('#of-sort') === 'mix' ? !Object.keys(o.sorts).length : o.sorts[v('#of-sort')]))
    && (!v('#of-size') || o.size === v('#of-size'))
    && (!v('#of-box') || o.boxes.split(' + ').some((t) => t.replace(/^\d+ × /, '') === v('#of-box')))
    && (!v('#of-round') || String(o.round || 0) === v('#of-round'))
    && (!v('#of-pay') || o.pay === v('#of-pay'))
    && (!v('#of-kind') || (v('#of-kind') === 'ny' ? o.first : !!o.co))
    && (!v('#of-city') || nice(o.x.city) === v('#of-city'))
    && (!from || (o.date && o.date.slice(0, 10) >= from))
    && (!to || (o.date && o.date.slice(0, 10) <= to))
    && (!q || matches(orderHay(o), q))), ORDER_SORTS, v('#of-order'));
}
function activeCount(root) { return $$('select,input[type=date]', root).filter((e) => e.value).length; }
export function drawOrders() {
  if (!opt) return;
  buildOrders(); orderFilters();
  const list = shownOrders = filterOrders();
  const n = activeCount($('#of-panel')) + (orderUid ? 1 : 0);
  $('#of-count').textContent = n ? `(${n})` : '';
  $('#of-clear').hidden = !n && !$('#of-q').value;
  const who = orderUid && subs().find((x) => x.uid === orderUid);
  $('#of-who').hidden = !who;
  if (who) $('#of-who').innerHTML = `Visar ordrar för <strong>${esc(who.name)}</strong> <button class="btn btn-small" id="of-who-x" aria-label="Visa alla kunders ordrar">× Alla kunder</button>`;
  if (who) $('#of-who-x').onclick = () => { orderUid = ''; drawOrders(); };
  const del = list.filter((o) => o.state === 'levererad'), unpaid = del.filter((o) => !o.paid), plan = list.filter((o) => o.state === 'planerad');
  $('#of-sum').innerHTML = list.length ? [
    `<strong>${list.length}</strong> ${list.length === 1 ? 'order' : 'ordrar'}`,
    `${kgFmt(list.filter((o) => o.state !== 'hoppar').reduce((t, o) => t + o.kg, 0))}`,
    `${kr(list.filter((o) => o.state !== 'hoppar').reduce((t, o) => t + o.total, 0))}`,
    plan.length ? `${plan.length} ska levereras` : '',
    unpaid.length ? `<span class="error">${unpaid.length} obetalda (${kr(unpaid.reduce((t, o) => t + o.total, 0))})</span>` : del.length ? '<span class="ok">alla betalda</span>' : '',
  ].filter(Boolean).join(' · ') : '';
  $('#of-none').hidden = list.length > 0;
  $('#of-rows').innerHTML = list.slice(0, orderLimit).map(orderRow).join('');
  $('#of-more').hidden = list.length <= orderLimit;
  $('#of-more').textContent = `Visa fler (${list.length - orderLimit} till)`;
  markSort('#of-head', $('#of-order').value);
}
function stateBadge(o) {
  if (o.state === 'hoppar') return '<span class="badge badge-gray">Hoppar över</span>';
  if (o.state === 'planerad') return '<span class="badge">Ska levereras</span>';
  return o.paid ? '<span class="badge badge-green">Betald</span>' : '<span class="badge badge-red">Obetald</span>';
}
function orderRow(o) {
  const c = o.sorts, names = sortNames(c);
  return `<a class="reg-row reg-orow${o.state !== 'levererad' ? ' reg-plan' : ''}" href="#order/${encodeURIComponent(o.id)}" data-sheet>
    <div class="reg-c1"><strong class="reg-no">${esc(o.no || 'utan nr')}</strong><span class="small muted">${o.date ? fmtDate(o.date) : 'inget datum än'}</span></div>
    <div class="reg-c2"><strong>${esc(nice(o.x.name))}</strong><span class="small muted">${esc(nice(o.x.city))}${o.x.custNo ? ' · kundnr ' + o.x.custNo : ''}</span></div>
    <div class="reg-c3"><span class="reg-lbl">Vikt & sorter</span><strong>${kgFmt(o.kg)}</strong><span class="small">${esc(names.length > 1 ? sortsText(c) : names[0])}</span></div>
    <div class="reg-c4"><span class="reg-lbl">Storlek & låda</span><span>${esc(SIZE[o.size])}</span><span class="small muted">${esc(o.boxes)}${o.first ? ' · <b>ny kund</b>' : ''}</span></div>
    <div class="reg-c5"><span class="reg-lbl">Runda</span><span class="small">${esc(roundText(o) || '–')}</span></div>
    <div class="reg-c6"><span class="reg-lbl">Pris</span><strong>${kr(o.total)}</strong>${stateBadge(o)}</div>
  </a>`;
}
function orderCsv() {
  const head = ['Ordernr', 'Datum', 'Status', 'Betald', 'Kundnr', 'Namn', 'Adress', 'Ort', 'Telefon', 'E-post', 'Kg', ...VARIETIES.map((v) => v.name + ' kg'), 'Blandade sorter kg', 'Storlek', 'Lådor', 'Runda', 'Stopp', 'Potatis kr', 'Frakt kr', 'Summa kr', 'Betalsätt', 'Ny kund', 'Pant kr', 'Samfrakt'];
  const rows = shownOrders.map((o) => [o.no, o.date ? o.date.slice(0, 10) : '', STATE[o.state], o.state === 'levererad' ? (o.paid ? 'ja' : 'nej') : '', o.x.custNo || '', nice(o.x.name), o.addr, nice(o.x.city), o.x.phone, o.x.email,
    num(o.kg), ...VARIETIES.map((v) => (o.sorts[v.id] ? num(o.sorts[v.id]) : '')), Object.keys(o.sorts).length ? '' : num(o.kg), SIZE[o.size], o.boxes, o.round || '', o.stop || '',
    o.kr, o.ship, o.total, PAYMENTS[o.pay] || '', o.first ? 'ja' : '', o.pant || '', o.co]);
  download('ordrar.csv', [head, ...rows]);
}

/* ───────── Kundregistret ───────── */
function custOrders(x) { return orders.filter((o) => o.uid === x.uid); }
function custMoney(x) {
  const del = custOrders(x).filter((o) => o.state === 'levererad');
  const paid = del.filter((o) => o.paid), unpaid = del.filter((o) => !o.paid);
  return { del, paid: paid.reduce((t, o) => t + o.total, 0), unpaid: unpaid.reduce((t, o) => t + o.total, 0), nUnpaid: unpaid.length };
}
const custHay = (x) => lc([x.name, x.email, x.phone, addrOf(x), x.custNo ? 'kundnr ' + x.custNo + ' ' + x.custNo : '', x.boxPlace, x.driverNote, x.coGroup, CSTATE[cstate(x)], PAYMENTS[x.payment],
  SIZE[x.size], ...sortNames(cleanVarieties(x.varieties)), notes[x.uid]?.text, ...(x.history || []).map((h) => h.order), orderNo(deliveryMonth(S()), x.custNo)].join(' '));
function custFilters() {
  const cities = [...new Set(subs().map((x) => nice(x.city)).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'sv'));
  fillSelect($('#cf-state'), opts([...Object.entries(CSTATE), ['hoppar', 'Hoppar över nästa leverans']]));
  fillSelect($('#cf-pay'), opts(Object.entries(PAYMENTS)));
  fillSelect($('#cf-size'), opts(Object.entries(SIZE)));
  fillSelect($('#cf-sort'), opts([...VARIETIES.map((v) => [v.id, v.name]), ['mix', NO_PREF]]));
  fillSelect($('#cf-money'), opts([['obetalt', 'Har obetalda ordrar'], ['allt', 'Allt betalt'], ['pant', 'Pant ska betalas tillbaka']]));
  fillSelect($('#cf-co'), opts([['ja', 'Delar frakt'], ['nej', 'Delar inte frakt']]));
  fillSelect($('#cf-kind'), opts([['ny', 'Ingen leverans än'], ['sms', 'Vill ha SMS'], ['mejl', 'Vill ha mejl'], ['anteckning', 'Har anteckning'], ['note', 'Har "Bra att veta"']]));
  fillSelect($('#cf-city'), opts(cities.map((c) => [c, c])));
  if (!$('#cf-order').options.length) $('#cf-order').innerHTML = sortOpts(CUST_SORTS);
}
function filterCusts() {
  const v = (id) => $(id).value, q = $('#cf-q').value;
  return applySort(subs().filter((x) => {
    const st = v('#cf-state'), m = v('#cf-money'), k = v('#cf-kind'), c = cleanVarieties(x.varieties);
    return (!st || (st === 'hoppar' ? cstate(x) === 'aktiv' && skipsNow(x) : cstate(x) === st))
      && (!v('#cf-pay') || x.payment === v('#cf-pay'))
      && (!v('#cf-size') || (x.size || 'ingen') === v('#cf-size'))
      && (!v('#cf-sort') || (v('#cf-sort') === 'mix' ? !Object.keys(c).length : c[v('#cf-sort')]))
      && (!m || (m === 'obetalt' ? custMoney(x).nUnpaid > 0 : m === 'allt' ? custMoney(x).nUnpaid === 0 : cstate(x) === 'uppsagd' && !x.depositRefunded && (x.deposit || 0) > 0))
      && (!v('#cf-co') || (opt.coOf(x).g ? 'ja' : 'nej') === v('#cf-co'))
      && (!k || (k === 'ny' ? !(x.stats?.deliveries || 0) : k === 'sms' ? !!x.remindSms : k === 'mejl' ? x.remind !== false : k === 'anteckning' ? !!notes[x.uid]?.text : !!x.driverNote))
      && (!v('#cf-city') || nice(x.city) === v('#cf-city'))
      && (!q || matches(custHay(x), q));
  }), CUST_SORTS, v('#cf-order'));
}
function custBadge(x) {
  const st = cstate(x);
  if (st === 'aktiv' && skipsNow(x)) return '<span class="badge badge-gray">Hoppar över</span>';
  return { aktiv: '<span class="badge badge-green">Aktiv</span>', pausad: '<span class="badge badge-gray">Pausad</span>', uppsagd: '<span class="badge badge-red">Uppsagd</span>' }[st] || '';
}
export function drawCustomers() {
  if (!opt) return;
  if (!orders.length) buildOrders();
  custFilters();
  const list = shownCusts = filterCusts();
  const n = activeCount($('#cf-panel'));
  $('#cf-count').textContent = n ? `(${n})` : '';
  $('#cf-clear').hidden = !n && !$('#cf-q').value;
  const unpaid = list.reduce((t, x) => t + custMoney(x).unpaid, 0);
  $('#cf-sum').innerHTML = list.length ? [`<strong>${list.length}</strong> ${list.length === 1 ? 'kund' : 'kunder'}`, `${list.filter((x) => cstate(x) === 'aktiv').length} aktiva`,
    `${kgFmt(list.filter((x) => cstate(x) === 'aktiv').reduce((t, x) => t + x.kg, 0))}/mån`, unpaid ? `<span class="error">obetalt ${kr(unpaid)}</span>` : ''].filter(Boolean).join(' · ') : '';
  $('#cf-none').hidden = list.length > 0;
  $('#cf-rows').innerHTML = list.slice(0, custLimit).map(custRow).join('');
  $('#cf-more').hidden = list.length <= custLimit;
  $('#cf-more').textContent = `Visa fler (${list.length - custLimit} till)`;
  markSort('#cf-head', $('#cf-order').value);
}
function custRow(x) {
  const m = custMoney(x), c = cleanVarieties(x.varieties), names = sortNames(c);
  return `<a class="reg-row reg-crow${cstate(x) !== 'aktiv' ? ' reg-plan' : ''}" href="#kund/${encodeURIComponent(x.uid)}" data-sheet>
    <div class="reg-c1"><strong>${esc(nice(x.name))}</strong><span class="small muted">${x.custNo ? 'Kundnr ' + x.custNo + ' · ' : ''}${esc(nice(x.city))}</span>${custBadge(x)}</div>
    <div class="reg-c2"><span class="reg-lbl">Beställning</span><strong>${kgFmt(x.kg)}/mån</strong><span class="small">${esc(names.length > 1 ? sortsText(c) : names[0])} · ${esc(SIZE[x.size || 'ingen'].toLowerCase())}</span></div>
    <div class="reg-c3"><span class="reg-lbl">Pris</span><strong>${kr(opt.priceOf(x))}/mån</strong><span class="small muted">${esc(PAYMENTS[x.payment] || '–')}</span></div>
    <div class="reg-c4"><span class="reg-lbl">Leveranser</span><span>${x.stats?.deliveries || 0} st · ${kgFmt(x.stats?.deliveredKg || 0)}</span>${m.nUnpaid ? `<span class="small error">${m.nUnpaid} obetalda (${kr(m.unpaid)})</span>` : '<span class="small muted">allt betalt</span>'}</div>
    <div class="reg-c5"><span class="reg-lbl">Senast</span><span class="small">${x.lastDelivery ? fmtDate(x.lastDelivery) : '–'}</span></div>
  </a>`;
}
function custCsv() {
  const head = ['Kundnr', 'Namn', 'Status', 'E-post', 'Telefon', 'Gata', 'Postnr', 'Ort', 'Lådan står', 'Bra att veta', 'Kg per månad', 'Storlek', ...VARIETIES.map((v) => v.name + ' kg'), 'Lådor', 'Betalsätt', 'Frakt kr', 'Kr per månad', 'Samfrakt', 'Påminnelse', 'Kund sedan', 'Leveranser', 'Levererat kg', 'Betalt kr', 'Obetalt kr', 'Pant kr', 'Pant återbetald', 'Avstånd km', 'Anteckning'];
  const rows = shownCusts.map((x) => { const m = custMoney(x), c = cleanVarieties(x.varieties); return [x.custNo || '', nice(x.name), CSTATE[cstate(x)], x.email, x.phone, x.street, x.postnr, nice(x.city), x.boxPlace, x.driverNote, num(x.kg), SIZE[x.size || 'ingen'],
    ...VARIETIES.map((v) => (c[v.id] ? num(c[v.id]) : '')), boxText(boxesFor(x.kg, S())), PAYMENTS[x.payment] || '', opt.shipOf(x), Math.round(opt.priceOf(x)), opt.coOf(x).g ? x.coGroup : '',
    [x.remind !== false ? 'mejl' : '', x.remindSms ? 'SMS' : ''].filter(Boolean).join(' + '), x.createdAt ? x.createdAt.slice(0, 10) : '', x.stats?.deliveries || 0, num(x.stats?.deliveredKg || 0), m.paid, m.unpaid,
    x.deposit || 0, x.depositRefunded ? 'ja' : '', x.km != null ? num(x.km) : '', notes[x.uid]?.text || '']; });
  download('kunder.csv', [head, ...rows]);
}
// Semikolon, BOM och decimalkomma så att Excel öppnar filen rätt
function download(name, rows) {
  const q = (v) => { const t = String(v ?? ''); return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + rows.map((r) => r.map(q).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function markSort(head, val) {
  const [k, d] = String(val).split(':');
  $$(head + ' [data-sort]').forEach((b) => { const on = b.dataset.sort === k; b.classList.toggle('on', on); b.dataset.dir = on ? (+d > 0 ? '↑' : '↓') : ''; });
}

/* ───────── kortet (detaljvyn) ───────── */
let depth = 0;
const sheet = () => $('#reg-sheet');
function route() {
  const m = /^#(order|kund)\/(.+)$/.exec(location.hash);
  if (!m) { closeSheet(true); return; }
  const id = decodeURIComponent(m[2]);
  if (!orders.length) buildOrders();
  let html = '';
  if (m[1] === 'order') { const o = orders.find((y) => y.id === id); html = o ? orderCard(o) : missing('Ordern'); }
  else { const x = subs().find((y) => y.uid === id); html = x ? custCard(x) : missing('Kunden'); }
  $('#reg-body').innerHTML = html;
  sheet().hidden = false; document.body.classList.add('reg-open');
  $('#reg-body').scrollTop = 0; $('#reg-panel').scrollTop = 0;
  bindCard(m[1], id);
  setTimeout(() => $('#reg-x').focus({ preventScroll: true }), 0);
}
const missing = (what) => `<h2 class="reg-title">Hittades inte</h2><p>${what} finns inte längre. Den kan ha tagits bort.</p>`;
function closeSheet(fromRoute = false) {
  if (!sheet() || sheet().hidden) return;
  if (!fromRoute) {
    if (depth > 0) { const d = depth; depth = 0; history.go(-d); return; }
    history.replaceState(null, '', location.pathname + location.search);
  }
  sheet().hidden = true; document.body.classList.remove('reg-open');
}
const row = (label, val) => (val === '' || val == null ? '' : `<div class="reg-kv"><span>${label}</span><div>${val}</div></div>`);

function orderCard(o) {
  const x = o.x, s = S(), c = o.sorts, ids = VARIETIES.map((v) => v.id).filter((id) => c[id]);
  const idx = shownOrders.indexOf(o), prev = idx > 0 ? shownOrders[idx - 1] : null, next = idx >= 0 && idx < shownOrders.length - 1 ? shownOrders[idx + 1] : null;
  const others = orders.filter((y) => y.uid === o.uid && y !== o).sort((a, b) => cmpStr(b.date || '9', a.date || '9'));
  const co = o.co && opt.groups()[o.co];
  return `
  <div class="reg-top"><div><span class="kicker">Order</span><h2 class="reg-title">${esc(o.no || 'utan nummer')}</h2></div><div class="reg-badges">${o.state === 'levererad' ? '<span class="badge badge-green">Levererad</span>' : ''}${stateBadge(o)}</div></div>
  ${o.approx ? '<p class="small reg-warn">Levererades innan ordrarna sparade alla detaljer. Sort, storlek, låda och pris kommer från kundens prenumeration som den ser ut nu.</p>' : ''}
  <div class="reg-grid">
    <section class="reg-box"><h3>Kund</h3>
      ${row('Namn', kLink(x.uid, `<strong>${esc(nice(x.name))}</strong>`) + (x.custNo ? ` <span class="muted">kundnr ${x.custNo}</span>` : ''))}
      ${row('Adress', `<a href="${mapsUrl(o.addr)}" target="_blank" rel="noopener">${esc(o.addr)}</a>${o.addr !== addrOf(x) ? `<br><span class="small muted">Nu: ${esc(addrOf(x))}</span>` : ''}`)}
      ${row('Telefon', x.phone ? `<a href="tel:${esc(x.phone)}">${esc(x.phone)}</a>` : '')}
      ${row('E-post', x.email ? `<a href="mailto:${esc(x.email)}">${esc(x.email)}</a>` : '')}
      ${row('Lådan står', esc(x.boxPlace || ''))}
      ${row('Bra att veta', esc(x.driverNote || ''))}
    </section>
    <section class="reg-box"><h3>Leverans</h3>
      ${row(o.state === 'levererad' ? 'Levererad' : 'Datum', o.date ? fmtDate(o.date) + (o.state === 'levererad' ? ' kl. ' + new Date(o.date).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' }) : '') : 'inte bestämt')}
      ${row('Månad', o.month ? esc(monthName(o.month)) : '')}
      ${row('Runda', esc(roundText(o)) || (o.state === 'levererad' ? '<span class="muted">inte sparad</span>' : '<span class="muted">ingen rutt uträknad</span>'))}
      ${row('Registrerad via', esc(VIA[o.via] || ''))}
      ${row('Ny kund', o.first ? `Ja, första lådan · pant ${kr(o.pant || 0)}` : '')}
    </section>
    <section class="reg-box"><h3>Innehåll</h3>
      ${row('Vikt', `<strong>${kgFmt(o.kg)}</strong> <span class="muted">≈ ${potatoes(o.kg, o.size, s)} potatisar</span>`)}
      ${row('Sorter', ids.length ? ids.map((id) => `${num(c[id])} kg ${esc(VAR[id].name)}`).join('<br>') : NO_PREF)}
      ${row('Storlek', esc(SIZE[o.size]))}
      ${row('Lådor', esc(o.boxes))}
    </section>
    <section class="reg-box"><h3>Pris och betalning</h3>
      ${row('Potatis', `${num(o.kg)} kg · ${kr(o.kr)}`)}
      ${row('Frakt', kr(o.ship) + (o.co ? ` <span class="muted">samfrakt ${esc(o.co)}${o.coN > 1 ? ', delad på ' + o.coN : ''}</span>` : ''))}
      ${row('Summa', `<strong>${kr(o.total)}</strong>`)}
      ${o.first && o.pant ? row('Pant', kr(o.pant) + ' <span class="muted">(engångs, tillkommer)</span>') : ''}
      ${row('Betalsätt', esc(PAYMENTS[o.pay] || '–'))}
      ${row('Status', stateBadge(o))}
      ${o.state === 'levererad' ? `<div class="reg-acts"><button class="btn btn-small ${o.paid ? '' : 'btn-primary'}" data-r="paid" data-v="${o.paid ? 0 : 1}">${o.paid ? 'Ändra till obetald' : 'Markera som betald'}</button>
        <a class="btn btn-small" href="${docUrl(o)}" target="_blank" rel="noopener">${o.paid ? 'Visa kvitto' : 'Visa faktura'}</a>${o.paid ? `<a class="btn btn-small" href="${docUrl(o)}&typ=faktura" target="_blank" rel="noopener">Visa faktura</a>` : ''}</div>` : ''}
    </section>
  </div>
  ${co ? `<p class="small muted">Samfrakt med ${members(co).filter((e) => e.uid !== x.uid).map((e) => { const y = subs().find((z) => z.uid === e.uid); return y ? kLink(y.uid, esc(nice(y.name))) : esc(cap(e.n)); }).join(', ') || 'ingen just nu'}.</p>` : ''}
  ${others.length ? `<section class="reg-box"><h3>Kundens andra ordrar</h3><div class="reg-mini">${others.slice(0, 8).map(miniOrder).join('')}</div>${others.length > 8 ? `<button class="btn btn-small" data-r="all-orders">Alla ${others.length + 1} ordrar</button>` : ''}</section>` : ''}
  <div class="reg-nav">${prev ? oLink(prev, '‹ ' + esc(prev.no || 'Föregående')) : '<span></span>'}${next ? oLink(next, esc(next.no || 'Nästa') + ' ›') : '<span></span>'}</div>`;
}
// Kvittot/fakturan öppnas i en egen flik (samma sida som kunden ser på sitt konto)
const docUrl = (o) => `../koppotatis/kvitto.html?kund=${encodeURIComponent(o.uid)}&${o.no ? 'order=' + encodeURIComponent(o.no) : 'i=' + o.i}`;
const miniOrder = (o) => `<a class="reg-mrow" href="#order/${encodeURIComponent(o.id)}" data-sheet><span><strong>${esc(o.no || '–')}</strong> <span class="small muted">${o.date ? fmtDate(o.date) : ''}</span></span><span>${kgFmt(o.kg)} · ${kr(o.total)} ${stateBadge(o)}</span></a>`;

function custCard(x) {
  const s = S(), c = cleanVarieties(x.varieties), ids = VARIETIES.map((v) => v.id).filter((id) => c[id]);
  const my = custOrders(x).sort((a, b) => cmpStr(b.date || '9', a.date || '9')), m = custMoney(x);
  const cg = opt.coOf(x), g = x.coGroup && opt.groups()[x.coGroup];
  const invs = opt.invites().filter((v) => v.uids.includes(x.uid));
  const rv = revs.find((r) => r.uid === x.uid), rr = recRevs.filter((r) => r.uid === x.uid);
  const st = cstate(x), skips = (x.skip || []).filter((k) => k >= deliveryMonth(s)).sort();
  const pastSkips = (x.skip || []).filter((k) => !skips.includes(k)).sort();
  const idx = shownCusts.indexOf(x), prev = idx > 0 ? shownCusts[idx - 1] : null, next = idx >= 0 && idx < shownCusts.length - 1 ? shownCusts[idx + 1] : null;
  const full = opt.fullShip(x), ship = opt.shipOf(x);
  return `
  <div class="reg-top"><div><span class="kicker">Kund${x.custNo ? ' ' + x.custNo : ''}</span><h2 class="reg-title">${esc(nice(x.name))}</h2></div><div class="reg-badges">${custBadge(x)}${m.nUnpaid ? `<span class="badge badge-red">${m.nUnpaid} obetalda</span>` : ''}</div></div>
  <div class="reg-stats">
    <div><span>Levererat</span><b>${kgFmt(x.stats?.deliveredKg || 0)}</b><small>${x.stats?.deliveries || 0} leveranser</small></div>
    <div><span>Betalt</span><b>${kr(m.paid)}</b><small>${m.del.length - m.nUnpaid} ordrar</small></div>
    <div><span>Obetalt</span><b class="${m.unpaid ? 'error' : ''}">${kr(m.unpaid)}</b><small>${m.nUnpaid} ordrar</small></div>
    <div><span>Per månad</span><b>${kr(opt.priceOf(x))}</b><small>${kgFmt(x.kg)}</small></div>
  </div>
  <div class="reg-grid">
    <section class="reg-box"><h3>Kontakt</h3>
      ${row('Telefon', x.phone ? `<a href="tel:${esc(x.phone)}">${esc(x.phone)}</a>` : '')}
      ${row('E-post', x.email ? `<a href="mailto:${esc(x.email)}">${esc(x.email)}</a>` : '')}
      ${row('Adress', `<a href="${mapsUrl(addrOf(x))}" target="_blank" rel="noopener">${esc(addrOf(x))}</a>`)}
      ${row('Avstånd', x.km != null ? `${num(x.km / 10)} mil ${x.kmRoad ? 'på väg' : 'fågelvägen'}` : '')}
      ${row('Position', x.lat ? (x.geoManual ? 'flyttad för hand' : x.geoExact ? 'exakt' : '<span class="error">ungefärlig</span>') : '<span class="error">saknas</span>')}
      ${row('Lådan står', esc(x.boxPlace || ''))}
      ${row('Bra att veta', esc(x.driverNote || ''))}
      ${row('Påminnelse', [x.remind !== false ? 'mejl' : '', x.remindSms ? 'SMS' : ''].filter(Boolean).join(' och ') || 'ingen')}
    </section>
    <section class="reg-box"><h3>Prenumeration</h3>
      ${row('Status', CSTATE[st] + (st === 'aktiv' && skipsNow(x) ? ', hoppar över nästa leverans' : ''))}
      ${row('Mängd', `<strong>${kgFmt(x.kg)}</strong> i månaden <span class="muted">≈ ${potatoes(x.kg, x.size || 'ingen', s)} potatisar</span>`)}
      ${row('Sorter', ids.length ? ids.map((id) => `${num(c[id])} kg ${esc(VAR[id].name)}`).join('<br>') : NO_PREF)}
      ${row('Storlek', esc(SIZE[x.size || 'ingen']))}
      ${row('Lådor', esc(boxText(boxesFor(x.kg, s))))}
      ${row('Hoppar över', skips.length ? skips.map((k) => esc(monthName(k))).join(', ') : '')}
      ${row('Hoppade över', pastSkips.length ? pastSkips.map((k) => esc(monthName(k))).join(', ') : '')}
      ${row('Kund sedan', x.createdAt ? fmtDate(x.createdAt) : '')}
      ${row('Senast ändrad', x.updatedAt ? fmtDate(x.updatedAt) : '')}
      ${row('Första leverans', x.stats?.firstDeliveryMs ? fmtDate(new Date(x.stats.firstDeliveryMs).toISOString()) : '')}
    </section>
    <section class="reg-box"><h3>Pris och betalning</h3>
      ${row('Potatis', `${num(x.kg)} kg × ${kr(s.pricePerKg)} = ${kr(x.kg * s.pricePerKg)}`)}
      ${row('Frakt', kr(ship) + (cg.n > 1 ? ` <span class="muted">(${kr(full)} delat i samfrakt)</span>` : ''))}
      ${row('Per månad', `<strong>${kr(opt.priceOf(x))}</strong>`)}
      ${row('Betalsätt', esc(PAYMENTS[x.payment] || '–'))}
      ${row('Pant', `${kr(x.deposit || 0)}${st === 'uppsagd' ? (x.depositRefunded ? ' · <span class="ok">återbetald</span>' : ' · <span class="error">ska betalas tillbaka</span>') : ''}`)}
    </section>
    <section class="reg-box"><h3>Samfrakt</h3>
      ${g && members(g).length > 1 ? row('Grupp', `<strong>${esc(g.id)}</strong> · ${cg.n} aktiva delar`) + row('Grannar', members(g).filter((e) => e.uid !== x.uid).map((e) => { const y = subs().find((z) => z.uid === e.uid); return y ? kLink(y.uid, esc(nice(y.name))) + ` <span class="small muted">${esc(nice(y.city))}</span>` : esc(cap(e.n)); }).join('<br>'))
        : x.coGroup ? row('Kod', `${esc(x.coGroup)} <span class="muted">ingen granne med än</span>`) : '<p class="small muted">Delar inte frakt.</p>'}
      ${invs.length ? row('Förslag', invs.map((v) => { const o = subs().find((z) => z.uid === v.uids.find((u) => u !== x.uid)); const stt = v.declined ? 'nej' : inviteDone(v) ? 'båda sa ja' : (v.acc || {})[x.uid] ? 'har sagt ja, väntar' : 'väntar på svar'; return `${o ? kLink(o.uid, esc(nice(o.name))) : 'borttagen kund'} <span class="small muted">${stt}</span>`; }).join('<br>')) : ''}
    </section>
  </div>
  <section class="reg-box"><h3>Ordrar och betalningar</h3>
    ${my.length ? `<div class="reg-mini">${my.slice(0, 12).map(miniOrder).join('')}</div>` : '<p class="small muted">Inga ordrar än.</p>'}
    ${my.length ? `<div class="reg-acts"><button class="btn btn-small" data-r="all-orders">Visa i Orderregistret${my.length > 12 ? ` (alla ${my.length})` : ''}</button></div>` : ''}
  </section>
  <section class="reg-box"><h3>Recensioner</h3>
    ${rv ? `<div class="reg-rev">${stars(rv.stars)} <span class="small muted">${fmtDate(rv.updatedAt || rv.createdAt)} · prenumerationen</span>${rv.text ? `<p>${esc(rv.text)}</p>` : ''}</div>` : ''}
    ${rr.map((r) => `<div class="reg-rev">${stars(r.stars)} <span class="small muted">${esc(recipeById(r.recipeId)?.title || r.recipeId)} · ${fmtDate(r.updatedAt || r.createdAt)}</span>${r.text ? `<p>${esc(r.text)}</p>` : ''}</div>`).join('')}
    ${!rv && !rr.length ? '<p class="small muted">Inga recensioner.</p>' : ''}
  </section>
  <section class="reg-box"><h3>Anteckningar</h3>
    <p class="small muted">Bara för dig. Kunden ser inte det här.</p>
    <textarea id="reg-note" rows="4" placeholder="T.ex. ringde om sen leverans, vill ha extra små…">${esc(notes[x.uid]?.text || '')}</textarea>
    <div class="reg-acts"><button class="btn btn-small btn-primary" data-r="note">Spara anteckning</button><span class="small muted" id="reg-note-at">${notes[x.uid]?.updatedAt ? 'Sparad ' + fmtDate(notes[x.uid].updatedAt) : ''}</span></div>
  </section>
  <div class="reg-nav">${prev ? kLink(prev.uid, '‹ ' + esc(nice(prev.name))) : '<span></span>'}${next ? kLink(next.uid, esc(nice(next.name)) + ' ›') : '<span></span>'}</div>`;
}
function bindCard(kind, id) {
  const b = (r) => $(`#reg-body [data-r="${r}"]`);
  if (kind === 'order') {
    const o = orders.find((y) => y.id === id); if (!o) return;
    b('paid') && (b('paid').onclick = async (e) => { e.target.disabled = true; await setPaid(o, e.target.dataset.v === '1'); });
    b('all-orders') && (b('all-orders').onclick = () => showOrdersFor(o.uid));
  } else {
    b('all-orders') && (b('all-orders').onclick = () => showOrdersFor(id));
    b('note') && (b('note').onclick = async (e) => {
      e.target.disabled = true;
      try { notes[id] = await saveAdminNote(id, $('#reg-note').value.trim()); if (!notes[id].text) delete notes[id]; toast('Anteckningen är sparad'); $('#reg-note-at').textContent = 'Sparad nu'; }
      catch (err) { toast('Kunde inte spara: ' + err.message, 5000); }
      e.target.disabled = false; drawCustomers();
    });
  }
}
function showOrdersFor(uid) {
  orderUid = uid; $('#of-q').value = ''; $$('#of-panel select, #of-panel input').forEach((e) => { e.value = ''; });
  closeSheet(); opt.showTab('orders'); drawOrders();
}
// Markera en enskild order som betald eller obetald
async function setPaid(o, paid) {
  const x = o.x, history = [...(x.history || [])];
  if (!history[o.i]) return;
  if (!!history[o.i].paid === paid) return route();
  history[o.i] = Object.assign({}, history[o.i], { paid, paidAt: paid ? new Date().toISOString() : '' });
  const dels = x.stats?.deliveries || history.length;
  const stats = Object.assign({}, x.stats, { paidDeliveries: Math.max(0, Math.min(dels, (x.stats?.paidDeliveries || 0) + (paid ? 1 : -1))) });
  try { await opt.update(x.uid, { history, stats }); Object.assign(x, { history, stats }); toast(`${o.no || 'Ordern'} är ${paid ? 'betald' : 'obetald'}`); }
  catch (e) { toast('Kunde inte spara: ' + e.message, 5000); }
  opt.onChange(); drawOrders(); drawCustomers(); route();
}

/* ───────── start ───────── */
// Recensioner och anteckningar hämtas när registren öppnas (och vid Uppdatera)
export async function loadExtras(force = false) {
  if (!force && Date.now() - extrasAt < 60000) return;
  extrasAt = Date.now();
  [notes, revs, recRevs] = await Promise.all([listAdminNotes().catch(() => ({})), listReviews().catch(() => []), listRecipeReviews().catch(() => [])]);
}
// Kallas från index.html när data har laddats om
export async function refreshRegister() {
  if (!opt) return;
  await loadExtras(true);
  drawOrders(); drawCustomers();
  if (/^#(order|kund)\//.test(location.hash)) route();
}

// o = { getSubs, getSettings, priceOf, shipOf, fullShip, coOf, groups, invites, update(uid, patch), onChange, showTab(name) }
export function initRegister(o) {
  opt = o;
  const redraw = (fn, reset) => () => { reset(); fn(); };
  const oDraw = redraw(drawOrders, () => { orderLimit = PAGE; }), cDraw = redraw(drawCustomers, () => { custLimit = PAGE; });
  $('#of-q').addEventListener('input', oDraw); $('#cf-q').addEventListener('input', cDraw);
  $$('#of-panel select, #of-panel input, #of-order').forEach((e) => e.addEventListener('change', oDraw));
  $$('#cf-panel select, #cf-order').forEach((e) => e.addEventListener('change', cDraw));
  $('#of-clear').onclick = () => { orderUid = ''; $('#of-q').value = ''; $$('#of-panel select, #of-panel input').forEach((e) => { e.value = ''; }); oDraw(); };
  $('#cf-clear').onclick = () => { $('#cf-q').value = ''; $$('#cf-panel select').forEach((e) => { e.value = ''; }); cDraw(); };
  $('#of-more').onclick = () => { orderLimit += PAGE; drawOrders(); };
  $('#cf-more').onclick = () => { custLimit += PAGE; drawCustomers(); };
  $('#of-csv').onclick = orderCsv; $('#cf-csv').onclick = custCsv;
  // Filterpanelen fälls ut under sökrutan
  [['#of-ftog', '#of-panel'], ['#cf-ftog', '#cf-panel']].forEach(([b, p]) => { $(b).onclick = () => { const open = $(p).hidden; $(p).hidden = !open; $(b).setAttribute('aria-expanded', open); }; });
  // Klick på kolumnrubrik sorterar, andra klicket vänder ordningen
  const headSort = (head, sel, sorts, draw) => $$(head + ' [data-sort]').forEach((b) => b.addEventListener('click', () => {
    const [k, d] = $(sel).value.split(':'), key = b.dataset.sort;
    $(sel).value = `${key}:${k === key ? -(+d || 1) : sorts[key].def}`;
    if (!$(sel).value) $(sel).value = `${key}:1`;
    draw();
  }));
  headSort('#of-head', '#of-order', ORDER_SORTS, oDraw); headSort('#cf-head', '#cf-order', CUST_SORTS, cDraw);
  $('#of-order').innerHTML = sortOpts(ORDER_SORTS); $('#of-order').value = 'datum:-1';
  $('#cf-order').innerHTML = sortOpts(CUST_SORTS); $('#cf-order').value = 'namn:1';
  // Länkar till kort: egen historikpost så att bakåtknappen stänger kortet
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-sheet], a[href^="#kund/"], a[href^="#order/"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault();
    depth++; history.pushState({ reg: depth }, '', a.getAttribute('href')); route();
  });
  window.addEventListener('popstate', () => { depth = history.state?.reg || 0; route(); });
  $('#reg-x').onclick = () => closeSheet();
  $('#reg-sheet').addEventListener('click', (e) => { if (e.target.id === 'reg-sheet') closeSheet(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet().hidden) closeSheet(); });
}
export const openFromHash = () => { if (/^#(order|kund)\//.test(location.hash)) route(); };
