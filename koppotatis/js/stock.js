// Lager och gräns för prenumerationer.
//
// Inställningar (settings/main, fältet stock):
//   mode: 'ingen' | 'lager' | 'egen'
//     lager = nya kunder och ökningar tillåts bara om lagret räcker till nästa skörd
//     egen  = Olles egna gränser: max kg/mån totalt, max antal kunder, max kg/mån per sort
//   harvest: 'ÅÅÅÅ-MM-DD' när nästa skörd (eller påfyllning) kommer
//   margin: säkerhetsmarginal i procent av lagret (svinn, fel i vågen …)
//   totalKg, maxCust, perSort: { sort: kg } för egen gräns (tomt = ingen gräns)
//   queue: true = kunden kan ställa sig i kö när det är fullt
// Lagret (stock/main): { kg: { sort: kg }, updatedAt } – alla får läsa, bara admin ändrar.
// Behovet (demand/{uid}): { kg, v, a } – en kopia av varje kunds mängd utan namn eller adress,
//   så att butiken kan räkna ut vad som finns kvar utan att se andras prenumerationer.
//
// Kontrollen görs i kundens webbläsare. Den stoppar vanliga kunder, men är ingen spärr i databasen.
import { VARIETIES, VAR, cleanVarieties, NO_PREF } from './varieties.js';
import { esc, kgFmt, monthName, deliveryMonth, fmtDate } from './common.js';

export const STOCK_DEFAULTS = { mode: 'ingen', harvest: '', margin: 10, totalKg: null, maxCust: null, perSort: {}, queue: true };
export const HORIZON = 6; // månader framåt om inget skördedatum är satt
export const MODES = { ingen: 'Ingen gräns', lager: 'Efter lager', egen: 'Egen gräns' };
export const TYPES = {
  in: { name: 'Skörd/inleverans', sign: 1 },
  kop: { name: 'Köpt', sign: 1 },
  svinn: { name: 'Svinn', sign: -1 },
  inv: { name: 'Inventering', sign: 0 }, // sätter lagret till det man räknat fram
};

const r1 = (n) => Math.round(n * 10) / 10;
const floorHalf = (n) => Math.floor(n * 2 + 1e-9) / 2;
const num = (v) => (v === '' || v == null || isNaN(+v) ? null : +v);

export function stockSettings(s) {
  const st = Object.assign({}, STOCK_DEFAULTS, (s && s.stock) || {});
  st.perSort = Object.assign({}, st.perSort || {});
  if (!MODES[st.mode]) st.mode = 'ingen';
  return st;
}
export const limitOn = (s) => stockSettings(s).mode !== 'ingen';

// Månadsnyckel → antal månader mellan två nycklar (b − a)
const mIdx = (key) => { const [y, m] = key.split('-').map(Number); return y * 12 + m - 1; };
const mKey = (i) => Math.floor(i / 12) + '-' + String((i % 12) + 1).padStart(2, '0');

// Hur många leveranser lagret ska räcka till: från nästa leveransmånad till månaden före skörden
export function horizon(s) {
  const st = stockSettings(s), first = deliveryMonth(s);
  if (st.harvest && /^\d{4}-\d{2}/.test(st.harvest)) {
    const n = mIdx(st.harvest.slice(0, 7)) - mIdx(first);
    if (n >= 1) return { months: n, first, last: mKey(mIdx(first) + n - 1), harvest: st.harvest, set: true };
    if (n === 0) return { months: 1, first, last: first, harvest: st.harvest, set: true };
  }
  return { months: HORIZON, first, last: mKey(mIdx(first) + HORIZON - 1), harvest: '', set: false };
}
export const monthShort = (key) => monthName(key).replace(/ \d{4}$/, '');
export const monthSpan = (h) => (h.months === 1 ? monthName(h.first) : `${monthShort(h.first)}–${monthName(h.last)}`);

// Behovet från en prenumeration (bara aktiva räknas). Blandade sorter hamnar i "mix".
export function demandOf(x) {
  if (!x || (x.status || 'aktiv') !== 'aktiv') return null;
  return { uid: x.uid, kg: +x.kg || 0, v: cleanVarieties(x.varieties || x.v), a: true };
}
// Kopian som sparas i demand/{uid}
export const demandDoc = (x) => ({ kg: +x.kg || 0, v: cleanVarieties(x.varieties), a: (x.status || 'aktiv') === 'aktiv' });

function sumDemand(list, except) {
  const per = {}; let total = 0, mix = 0, n = 0;
  list.forEach((d) => {
    if (!d || d.a === false || (except && d.uid === except)) return;
    const v = cleanVarieties(d.v); n++; total += +d.kg || 0;
    if (!Object.keys(v).length) mix += +d.kg || 0;
    Object.entries(v).forEach(([id, kg]) => { per[id] = (per[id] || 0) + kg; });
  });
  return { per, total, mix, n };
}

/* Räknar ut läget.
   stock: { kg: { sort: kg } }, demands: [{ uid, kg, v, a }]
   opt.except: uid som inte ska räknas (kunden själv när den ändrar)
   opt.done: { total, per } kg som redan levererats i nästa leveransmånad (dras av från behovet)
   Svar: { mode, months, rows: [{ id, name, stock, need, lasts, room, short }], total: {…}, mix, n, maxCust, custRoom } */
export function capacity(s, stock, demands, opt = {}) {
  const st = stockSettings(s), h = horizon(s), M = h.months, d = sumDemand(demands, opt.except);
  const kg = (stock && stock.kg) || {}, keep = 1 - Math.min(90, Math.max(0, +st.margin || 0)) / 100;
  const done = opt.done || { total: 0, per: {} };
  const rows = VARIETIES.map((v) => {
    const have = +kg[v.id] || 0, need = d.per[v.id] || 0;
    const needAll = Math.max(0, need * M - (done.per[v.id] || 0));
    return { id: v.id, name: v.name, stock: r1(have), need: r1(need), needAll: r1(needAll), lasts: need > 0 ? have / need : Infinity, short: r1(Math.max(0, needAll - have)),
      room: st.mode === 'lager' ? floorHalf(Math.max(0, (have * keep - needAll) / M))
        : st.mode === 'egen' && num(st.perSort[v.id]) != null ? floorHalf(Math.max(0, num(st.perSort[v.id]) - need)) : Infinity };
  });
  const have = rows.reduce((t, r) => t + r.stock, 0);
  const needAll = Math.max(0, d.total * M - (done.total || 0));
  const total = { stock: r1(have), need: r1(d.total), needAll: r1(needAll), lasts: d.total > 0 ? have / d.total : Infinity, short: r1(Math.max(0, needAll - have)),
    room: st.mode === 'lager' ? floorHalf(Math.max(0, (have * keep - needAll) / M))
      : st.mode === 'egen' && num(st.totalKg) != null ? floorHalf(Math.max(0, num(st.totalKg) - d.total)) : Infinity };
  const maxCust = st.mode === 'egen' ? num(st.maxCust) : null;
  // En sort kan aldrig ha mer plats än helheten
  rows.forEach((r) => { r.room = Math.min(r.room, total.room); });
  return { mode: st.mode, h, months: M, rows, total, mix: r1(d.mix), n: d.n, maxCust, custRoom: maxCust == null ? Infinity : Math.max(0, maxCust - d.n), queue: st.queue !== false };
}

/* Kontrollerar en ny eller ändrad beställning.
   req: { kg, varieties }, prev: kundens nuvarande prenumeration (eller null för ny / pausad som startar)
   Minskningar går alltid igenom. Svar: { ok, reason, problems, cap } */
export function checkOrder(s, stock, demands, uid, req, prev) {
  const cap = capacity(s, stock, demands, { except: uid });
  const v = cleanVarieties(req.varieties), want = +req.kg || 0;
  const res = { ok: true, problems: [], cap, want, v, full: false, custFull: false };
  if (cap.mode === 'ingen') return res;
  const old = demandOf(prev);
  if (old) {
    // Mindre eller lika mycket totalt, och ingen sort ökar → alltid okej
    const smaller = want <= old.kg + 1e-9 && Object.entries(v).every(([id, kg]) => kg <= (old.v[id] || 0) + 1e-9);
    if (smaller) return res;
  } else if (cap.custRoom < 1) { res.ok = false; res.custFull = true; res.full = true; return res; }
  Object.entries(v).forEach(([id, kg]) => {
    const row = cap.rows.find((r) => r.id === id);
    const allowed = Math.max(row.room, old ? old.v[id] || 0 : 0);
    if (kg > allowed + 1e-9) res.problems.push({ id, name: VAR[id].name, want: kg, room: row.room });
  });
  const allowedTotal = Math.max(cap.total.room, old ? old.kg : 0);
  if (want > allowedTotal + 1e-9) res.problems.push({ id: null, name: 'totalt', want, room: cap.total.room });
  res.ok = !res.problems.length;
  res.full = cap.total.room < (s.minKg || 2.5) && !old;
  return res;
}

// Sorter som är fullbokade (mindre än ett halvt kilo kvar per månad)
export function fullSorts(cap) {
  if (cap.mode === 'ingen') return [];
  return cap.rows.filter((r) => r.room < 0.5).map((r) => r.name);
}

/* Texten till kunden när det inte räcker. Kort och sakligt. */
export function limitText(res, s) {
  const cap = res.cap, lager = cap.mode === 'lager', min = s.minKg || 2.5;
  const until = lager && cap.h.set ? ` till nästa skörd (${fmtDate(cap.h.harvest)})` : lager ? ' just nu' : '';
  if (res.custFull) return { title: 'Alla platser är tagna just nu', lines: ['Vi tar inte emot fler prenumeranter för tillfället.'] };
  if (res.full) return { title: 'Potatisen räcker inte till fler just nu', lines: [lager ? `Lagret är fullbokat${until}.` : 'Vi har nått taket för hur mycket vi kan leverera.'] };
  const lines = [];
  const tot = res.problems.find((p) => !p.id);
  res.problems.filter((p) => p.id).forEach((p) => {
    lines.push(p.room >= 0.5 ? `${p.name}: det finns plats för ${kgFmt(p.room)} i månaden${until}.` : lager ? `${p.name} är slut${until}.` : `${p.name} är fullbokad just nu.`);
  });
  if (tot) lines.push(tot.room >= min ? `Totalt kan vi ta emot högst ${kgFmt(tot.room)} i månaden till.` : 'Vi kan inte ta emot mer potatis just nu.');
  // Förslag: sorter med plats, eller blandade sorter
  const okSorts = cap.rows.filter((r) => r.room >= 0.5 && !res.problems.some((p) => p.id === r.id)).map((r) => r.name);
  if (res.problems.some((p) => p.id) && okSorts.length) lines.push(`Sorter med plats: ${okSorts.join(', ')}.`);
  if (res.problems.some((p) => p.id) && cap.total.room >= res.want) lines.push(`${NO_PREF} går också bra, då blandar vi det som finns.`);
  return { title: 'Det räcker inte riktigt', lines };
}

/* Rutan i butiken med besked och kö.
   ctx: { prefill: () => ({ name, email, phone, postnr }), addQueue(entry), uid } */
export function drawLimitBox(el, res, s, ctx) {
  if (!el) return;
  if (!res || res.ok) { el.hidden = true; el.innerHTML = ''; return; }
  const t = limitText(res, s), q = res.cap.queue;
  el.hidden = false;
  el.innerHTML = `<strong class="lim-title">${esc(t.title)}</strong>
    ${t.lines.map((l) => `<p>${esc(l)}</p>`).join('')}
    ${q ? `<p class="small">Du kan ställa dig i kö. Vi hör av oss när det finns potatis.</p>
    <button type="button" class="btn btn-small" data-q-open>Ställ mig i kö</button>
    <div class="lim-q" hidden>
      <div class="form-grid">
        <div class="field"><label for="q-name">Namn</label><input id="q-name" type="text" autocomplete="name"></div>
        <div class="field"><label for="q-email">E-post</label><input id="q-email" type="email" autocomplete="email"></div>
        <div class="field"><label for="q-phone">Telefon <small>(frivilligt)</small></label><input id="q-phone" type="tel" autocomplete="tel"></div>
        <div class="field"><label for="q-postnr">Postnummer</label><input id="q-postnr" type="text" inputmode="numeric" maxlength="6" autocomplete="postal-code"></div>
      </div>
      <p class="small muted">Du står i kö för ${esc(kgFmt(res.want))} i månaden${Object.keys(res.v).length ? ' (' + esc(Object.entries(res.v).map(([id, kg]) => kgFmt(kg) + ' ' + VAR[id].name).join(', ')) + ')' : ''}.</p>
      <p class="error small" data-q-err></p>
      <button type="button" class="btn btn-primary btn-small" data-q-send>Skicka</button>
    </div>` : ''}`;
  if (!q) return;
  const box = el.querySelector('.lim-q');
  el.querySelector('[data-q-open]').onclick = (e) => {
    e.target.hidden = true; box.hidden = false;
    const p = ctx.prefill ? ctx.prefill() : {};
    ['name', 'email', 'phone', 'postnr'].forEach((k) => { if (p[k]) el.querySelector('#q-' + k).value = p[k]; });
    el.querySelector('#q-name').focus();
  };
  el.querySelector('[data-q-send]').onclick = async (e) => {
    const val = (k) => el.querySelector('#q-' + k).value.trim(), err = el.querySelector('[data-q-err]');
    if (!val('name') || !/^\S+@\S+\.\S+$/.test(val('email'))) { err.textContent = 'Fyll i namn och e-post.'; return; }
    e.target.disabled = true; err.textContent = '';
    try {
      await ctx.addQueue({ name: val('name'), email: val('email'), phone: val('phone'), postnr: val('postnr').replace(/\D/g, '').slice(0, 5), kg: res.want, v: res.v, uid: ctx.uid ? ctx.uid() || '' : '' });
      box.innerHTML = `<p class="ok">Tack! Du står i kö. Vi mejlar till ${esc(val('email'))} när det finns plats.</p>`;
    } catch (ex) { err.textContent = 'Det gick inte att skicka: ' + ex.message; e.target.disabled = false; }
  };
}

/* Leverans: hur mycket som dras från lagret.
   Valda sorter dras exakt. Blandade sorter dras från det som finns, i proportion till överskottet
   (weights = kg per sort som inte behövs till kunder som valt sorten), annars till lagret. */
export function stockOutFor(x, stock, weights) {
  const v = cleanVarieties(x.varieties), kg = +x.kg || 0;
  if (Object.keys(v).length) return v;
  const w = weights && Object.values(weights).some((n) => n > 0) ? weights : (stock && stock.kg) || {};
  const have = Object.entries(w).filter(([id, n]) => VAR[id] && n > 0);
  const sum = have.reduce((t, [, n]) => t + n, 0);
  if (!sum) return {};
  const out = {}; let left = kg;
  have.sort((a, b) => b[1] - a[1]).forEach(([id, n], i) => {
    const part = i === have.length - 1 ? left : r1(kg * n / sum);
    if (part > 0) { out[id] = r1(part); left = r1(left - part); }
  });
  return out;
}
export const tracking = (stock) => !!stock && !!stock.kg && Object.keys(stock.kg).length > 0;
export function applyOut(stock, out, sign = -1) {
  const kg = Object.assign({}, stock.kg || {});
  Object.entries(out || {}).forEach(([id, n]) => { kg[id] = r1((kg[id] || 0) + sign * n); });
  return Object.assign({}, stock, { kg, updatedAt: new Date().toISOString() });
}

// "räcker t.o.m. mars 2027" eller "räcker till skörd, 120 kg över"
export function lastsText(lasts, h, r) {
  if (lasts === Infinity) return r && r.stock ? `ingen efterfrågan, ${kgFmt(r.stock)} över` : 'ingen efterfrågan';
  if (r && r.stock - r.needAll >= 0 && lasts >= h.months) return `räcker ${h.set ? 'till skörd' : h.months + ' mån'}, ${kgFmt(r.stock - r.needAll)} över`;
  const full = Math.floor(lasts + 1e-9);
  if (full < 1) return `räcker inte till ${monthShort(h.first)}`;
  return `räcker t.o.m. ${monthName(mKey(mIdx(h.first) + full - 1))}`;
}
