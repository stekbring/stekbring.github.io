// Fliken Lager: lager per sort, behov från prenumerationerna, prognos till nästa skörd,
// registrering av skörd/köp/svinn/inventering, begränsning för nya kunder och kölista.
// Leveranser drar från lagret automatiskt (stockOutFor/applyOut anropas från deliver() i index.html).
import { getStock, saveStock, getStockLog, addStockLog, listQueue, updateQueue, deleteQueue, syncAllDemand, DEMO } from '../koppotatis/js/store.js';
import { VARIETIES, VAR, NO_PREF, cleanVarieties } from '../koppotatis/js/varieties.js';
import { closedSettings } from '../koppotatis/js/closed.js';
import { stockSettings, capacity, checkOrder, demandOf, horizon, monthSpan, lastsText, MODES, TYPES, tracking } from '../koppotatis/js/stock.js';
import { $, $$, esc, kgFmt, fmtDate, deliveryMonth, toast } from '../koppotatis/js/common.js';

let opt = null, stock = { kg: {} }, log = [], queue = [], synced = false;
const S = () => opt.getSettings();
const num = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
const shortDate = (iso) => new Date(iso).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' });
const sortsText = (v) => { const c = cleanVarieties(v), ids = VARIETIES.map((x) => x.id).filter((id) => c[id]); return ids.length ? ids.map((id) => `${num(c[id])} kg ${VAR[id].name}`).join(', ') : NO_PREF; };

export const getLocalStock = () => stock;
export const setLocalStock = (st) => { stock = st; };

// Kg som redan levererats i nästa leveransmånad, så att de inte räknas två gånger
function doneThisMonth() {
  const dm = deliveryMonth(S()), code = dm.slice(2, 4) + dm.slice(5, 7), done = { total: 0, per: {} };
  opt.getSubs().forEach((x) => (x.history || []).forEach((h) => {
    const inMonth = h.order ? String(h.order).startsWith(code + '-') : (h.date || '').slice(0, 7) === dm;
    if (!inMonth || (x.status || 'aktiv') !== 'aktiv') return;
    done.total += +h.kg || 0;
    Object.entries(cleanVarieties(h.sorts)).forEach(([id, kg]) => { done.per[id] = (done.per[id] || 0) + kg; });
  }));
  return done;
}
const demands = () => opt.getSubs().map(demandOf).filter(Boolean);
export const capNow = () => capacity(S(), stock, demands(), { done: doneThisMonth() });
// Vikter för blandade sorter vid leverans: det som blir över per sort efter kunderna som valt sorten
export const mixWeights = () => Object.fromEntries(capNow().rows.map((r) => [r.id, Math.max(0, r.stock - r.needAll)]));

// Ruta överst i admin: kort läge
export function stockTile() {
  if (!opt) return null;
  if (!tracking(stock) && stockSettings(S()).mode === 'ingen') return null;
  const c = capNow(), short = c.rows.filter((r) => r.short > 0);
  const tot = c.total.short > 0;
  const span = c.h.set ? 'till skörd' : c.h.months + ' mån';
  if (tot) return ['Saknas i lagret ' + span, kgFmt(c.total.short)];
  if (short.length) return ['Brist ' + span, short.length === 1 ? short[0].name : short.length + ' sorter'];
  return ['Lagret ' + span, 'Räcker'];
}

export function initLager(o) {
  opt = o;
  $('#lg-type').innerHTML = Object.entries(TYPES).map(([k, t], i) => `<button type="button" data-k="${k}" aria-pressed="${i === 0}">${t.name}</button>`).join('');
  $('#lg-sort').innerHTML = VARIETIES.map((v) => `<option value="${v.id}">${esc(v.name)}</option>`).join('');
  $$('#lg-type button').forEach((b) => b.onclick = () => { $$('#lg-type button').forEach((x) => x.setAttribute('aria-pressed', x === b)); typeHelp(); });
  $('#lg-sort').onchange = typeHelp;
  $('#lg-save').onclick = register;
  $$('input[name=lg-mode]').forEach((r) => r.onchange = modeVis);
  $('#lg-save-limit').onclick = saveLimit;
  $('#lg-closed').onchange = () => saveClosed(true);
  $('#lg-closed-save').onclick = () => saveClosed(false);
  $('#lg-persort').innerHTML = VARIETIES.map((v) => `<div class="field"><label for="lg-ps-${v.id}">${esc(v.name)} <small>kg/mån</small></label><input id="lg-ps-${v.id}" type="number" min="0" step="0.5" placeholder="ingen gräns"></div>`).join('');
}

export async function refreshLager() {
  [stock, log, queue] = await Promise.all([getStock(), getStockLog().catch(() => []), listQueue().catch(() => [])]);
  if (!synced && !DEMO) { synced = true; syncAllDemand(opt.getSubs()).catch(() => {}); }
  fillLimit();
  drawLager();
}

function typeHelp() {
  const k = $('#lg-type [aria-pressed="true"]').dataset.k, id = $('#lg-sort').value;
  $('#lg-kg-lbl').textContent = k === 'inv' ? 'Räknat lager (kg)' : 'Mängd (kg)';
  $('#lg-help').textContent = k === 'inv' ? `Lagret sätts till det du skriver. Nu står ${kgFmt(+stock.kg[id] || 0)} ${VAR[id].name}.`
    : k === 'svinn' ? 'Dras från lagret.' : 'Läggs till i lagret.';
}

async function register() {
  const k = $('#lg-type [aria-pressed="true"]').dataset.k, id = $('#lg-sort').value, n = Math.round(+$('#lg-kg').value * 10) / 10;
  if (!(n >= 0) || $('#lg-kg').value === '' || (k !== 'inv' && n <= 0)) { toast('Skriv hur många kilo'); $('#lg-kg').focus(); return; }
  const before = +stock.kg[id] || 0;
  const after = k === 'inv' ? n : Math.round((before + TYPES[k].sign * n) * 10) / 10;
  const btn = $('#lg-save'); btn.disabled = true;
  try {
    stock = await saveStock({ kg: Object.assign({}, stock.kg, { [id]: after }) });
    log = await addStockLog([{ at: new Date().toISOString(), type: k, sort: id, kg: Math.round((after - before) * 10) / 10, after, note: $('#lg-note').value.trim().slice(0, 200) }]);
    toast(`${VAR[id].name}: ${kgFmt(after)} i lager`);
    $('#lg-kg').value = ''; $('#lg-note').value = '';
    drawLager(); opt.onChange && opt.onChange();
  } catch (e) { toast('Kunde inte spara: ' + e.message); }
  btn.disabled = false;
}

// Stängt för nya prenumeranter (rutan i butiken, js/closed.js)
function fillClosed() {
  const c = closedSettings(S());
  $('#lg-closed').checked = c.on; $('#lg-closed-note').value = c.note || '';
  closedLbl();
}
const closedLbl = () => { const on = $('#lg-closed').checked; $('#lg-closed-lbl').textContent = on ? 'På' : 'Av'; $('.lg-closed').classList.toggle('on', on); };
async function saveClosed(toggled) {
  const c = { on: $('#lg-closed').checked, note: $('#lg-closed-note').value.trim().slice(0, 200) };
  closedLbl();
  try {
    await opt.saveClosed(c);
    toast(toggled ? (c.on ? 'Stängt för nya. Rutan visas i butiken.' : 'Öppet för nya prenumeranter igen.') : 'Texten är sparad');
    opt.onChange && opt.onChange();
  } catch (e) { toast('Kunde inte spara: ' + e.message); if (toggled) { $('#lg-closed').checked = !c.on; closedLbl(); } }
}

function fillLimit() {
  fillClosed();
  const st = stockSettings(S());
  $(`input[name=lg-mode][value=${st.mode}]`).checked = true;
  $('#lg-harvest').value = st.harvest || '';
  $('#lg-margin').value = st.margin ?? 10;
  $('#lg-total').value = st.totalKg ?? '';
  $('#lg-maxcust').value = st.maxCust ?? '';
  VARIETIES.forEach((v) => { $('#lg-ps-' + v.id).value = st.perSort[v.id] ?? ''; });
  $('#lg-queue').checked = st.queue !== false;
  modeVis();
}
function modeVis() {
  const m = $('input[name=lg-mode]:checked').value;
  $('#lg-lager-f').hidden = m !== 'lager';
  $('#lg-egen-f').hidden = m !== 'egen';
}
const val = (id) => ($(id).value === '' ? null : Math.max(0, +$(id).value));
async function saveLimit() {
  const perSort = {};
  VARIETIES.forEach((v) => { const n = val('#lg-ps-' + v.id); if (n != null) perSort[v.id] = n; });
  const st = { mode: $('input[name=lg-mode]:checked').value, harvest: $('#lg-harvest').value, margin: Math.min(90, val('#lg-margin') ?? 10),
    totalKg: val('#lg-total'), maxCust: val('#lg-maxcust'), perSort, queue: $('#lg-queue').checked };
  try { await opt.saveStockSettings(st); toast('Begränsningen är sparad'); drawLager(); opt.onChange && opt.onChange(); }
  catch (e) { toast('Kunde inte spara: ' + e.message); }
}

function badge(r, c) {
  if (r.need === 0 && !r.stock) return '<span class="badge badge-gray">Inget behov</span>';
  if (r.short > 0) return `<span class="badge badge-red">Saknas ${kgFmt(r.short)}</span>`;
  if (r.lasts < c.months * 1.15) return '<span class="badge">Knappt</span>';
  return '<span class="badge badge-green">Räcker</span>';
}
const roomText = (room, c) => (c.mode === 'ingen' ? '<span class="muted">ingen gräns</span>' : room === Infinity ? '<span class="muted">ingen gräns</span>' : room < 0.5 ? '<strong class="error">fullt</strong>' : `<span><strong>${kgFmt(room)}</strong>/mån</span>`);

export function drawLager() {
  const s = S(), st = stockSettings(s), c = capNow(), h = c.h;
  const bar = (r) => { const p = r.lasts === Infinity ? 100 : Math.min(100, (r.lasts / c.months) * 100); return `<span class="lg-bar${r.short > 0 ? ' lg-short' : ''}"><i style="width:${p}%"></i></span>`; };
  $('#lg-sum').innerHTML = `<strong>${esc(MODES[st.mode])}</strong> · ${h.set ? `Nästa skörd ${esc(fmtDate(h.harvest))}` : 'Inget skördedatum, räknar 6 månader framåt'} · <strong>${h.months}</strong> leverans${h.months === 1 ? '' : 'er'} kvar (${esc(monthSpan(h))}) · ${c.n} aktiva kunder`;
  const warn = [];
  if (st.mode === 'lager' && !tracking(stock)) warn.push('Lagret är tomt. I läget <strong>Efter lager</strong> kan ingen teckna eller öka förrän du lagt in lagret nedan.');
  if (c.total.short > 0) warn.push(`Lagret räcker inte ${h.set ? 'till nästa skörd' : 'i ' + h.months + ' månader'}. Det saknas cirka <strong>${kgFmt(c.total.short)}</strong> totalt.`);
  const short = c.rows.filter((r) => r.short > 0);
  if (short.length) warn.push('Brist på ' + short.map((r) => `<strong>${esc(r.name)}</strong> (${kgFmt(r.short)})`).join(', ') + '. Köp till eller be kunderna byta sort.');
  $('#lg-warn').innerHTML = warn.map((w) => `<p class="lg-warn">${w}</p>`).join('');

  const row = (r, name, sub, cls = '') => `<div class="lg-row${cls}">
    <div class="lg-c1"><strong>${esc(name)}</strong>${sub ? `<span class="small muted">${esc(sub)}</span>` : ''}</div>
    <div><span class="lg-lbl">I lager</span><span class="lg-big">${r.stock == null ? '–' : kgFmt(r.stock)}</span></div>
    <div><span class="lg-lbl">Behov</span>${r.need ? `<span><strong>${kgFmt(r.need)}</strong>/mån</span>` : '<span class="muted">0 kg</span>'}${r.needAll ? `<span class="small muted">${kgFmt(r.needAll)} till ${h.set ? 'skörd' : h.months + ' mån'}</span>` : ''}</div>
    <div class="lg-c4"><span class="lg-lbl">Räcker</span>${r.stock == null ? '<span class="small muted">tas från valfri sort</span>' : `${bar(r)}<span class="small">${esc(lastsText(r.lasts, h, r))}</span>${badge(r, c)}`}</div>
    <div><span class="lg-lbl">Ledigt för nya</span>${r.room == null ? '<span class="muted">–</span>' : roomText(r.room, c)}</div>
  </div>`;
  $('#lg-rows').innerHTML = c.rows.map((r) => row(r, r.name, VAR[r.id].type)).join('')
    + (c.mix ? row({ stock: null, need: c.mix, needAll: c.mix * c.months, room: null }, NO_PREF, 'Kunder utan sortval') : '')
    + row(c.total, 'Totalt', '', ' lg-total');
  $('#lg-stamp').textContent = stock.updatedAt ? 'Lagret ändrat ' + new Date(stock.updatedAt).toLocaleString('sv-SE', { dateStyle: 'medium', timeStyle: 'short' }) + '. Leveranser dras automatiskt.' : 'Lagret är inte inlagt än. Leveranser dras automatiskt när det finns ett lager.';
  typeHelp();
  drawLog(); drawQueue();
}

function drawLog() {
  const list = log.slice(0, 40);
  $('#lg-log').innerHTML = list.length ? list.map((e) => `<div class="lg-log-row"><span class="small muted">${esc(shortDate(e.at))}</span>
    <span><strong>${esc((TYPES[e.type] || { name: e.type }).name)}</strong> · ${esc(VAR[e.sort]?.name || e.sort)}${e.note ? `<span class="small muted"> · ${esc(e.note)}</span>` : ''}</span>
    <span class="lg-log-n ${e.kg < 0 ? 'error' : 'ok'}">${e.kg > 0 ? '+' : ''}${num(e.kg)} kg</span><span class="small muted">→ ${num(e.after)} kg</span></div>`).join('')
    : '<p class="small muted">Inget registrerat än.</p>';
}

function mailFor(q) {
  const first = (q.name || '').split(' ')[0];
  const ids = Object.keys(cleanVarieties(q.v));
  const url = new URL('../koppotatis/prenumerera.html', location.href);
  url.searchParams.set('kg', q.kg); if (ids.length === 1) url.searchParams.set('sort', ids[0]); if (q.postnr) url.searchParams.set('pnr', q.postnr);
  const body = `Hej ${first}!\n\nDu ställde dig i kö för ${num(q.kg)} kg potatis i månaden (${sortsText(q.v)}). Nu finns det plats.\n\nHär tecknar du prenumerationen:\n${url.href}\n\nHälsningar\nOlle`;
  return `mailto:${encodeURIComponent(q.email)}?subject=${encodeURIComponent('Nu finns det potatis till dig')}&body=${encodeURIComponent(body)}`;
}
function drawQueue() {
  const s = S(), ds = demands();
  $('#lg-qcount').textContent = queue.length ? `(${queue.length})` : '';
  $('#lg-queue-list').innerHTML = queue.length ? queue.map((q) => {
    const fits = checkOrder(s, stock, ds, q.uid || null, { kg: q.kg, varieties: q.v }, null).ok;
    return `<div class="lg-q">
      <div><strong>${esc(q.name)}</strong><span class="small">${esc(q.email)}${q.phone ? ' · ' + esc(q.phone) : ''}</span><span class="small muted">${q.postnr ? 'Postnr ' + esc(q.postnr) + ' · ' : ''}i kö sedan ${esc(fmtDate(q.at))}</span></div>
      <div><span><strong>${kgFmt(q.kg)}</strong>/mån</span><span class="small muted">${esc(sortsText(q.v))}</span></div>
      <div>${fits ? '<span class="badge badge-green">Ryms nu</span>' : '<span class="badge badge-gray">Ryms inte än</span>'}${q.contacted ? `<span class="small muted">Mejlad ${esc(shortDate(q.contacted))}</span>` : ''}</div>
      <div class="lg-q-btns"><a class="btn btn-small" href="${mailFor(q)}" data-qmail="${esc(q.id)}">Mejla</a><button class="btn btn-small" data-qdel="${esc(q.id)}" aria-label="Ta bort ${esc(q.name)} ur kön">Ta bort</button></div>
    </div>`;
  }).join('') : '<p class="small muted">Ingen står i kö.</p>';
  $$('[data-qmail]').forEach((a) => a.addEventListener('click', async () => {
    const q = queue.find((x) => x.id === a.dataset.qmail); q.contacted = new Date().toISOString();
    await updateQueue(q.id, { contacted: q.contacted }).catch(() => {}); setTimeout(drawQueue, 300);
  }));
  $$('[data-qdel]').forEach((b) => b.onclick = async () => {
    const q = queue.find((x) => x.id === b.dataset.qdel);
    if (!confirm(`Ta bort ${q.name} ur kön?`)) return;
    await deleteQueue(q.id); queue = queue.filter((x) => x.id !== q.id); drawQueue();
  });
}
