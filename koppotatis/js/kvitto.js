/* Kvitto och faktura för en order (en leverans i kundens historik).
   Används av kvitto.html, som både kunden (från kontot) och admin (från orderkortet) öppnar.
   Allt räknas fram ur leveransen som den sparades, så kvittot ändras inte om kunden ändrar sin prenumeration sen. */
import { CONFIG } from './config.js';
import { esc, kr, boxesFor, boxText, depositFor, ringFor, PAYMENTS, fmtDate } from './common.js';
import { VARIETIES, VAR, NO_PREF, cleanVarieties } from './varieties.js';

const SIZE = { sma: 'Små potatisar', stora: 'Stora potatisar', ingen: '' };
const num = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
const krx = (n) => (Math.round(n * 100) / 100).toLocaleString('sv-SE', { minimumFractionDigits: Number.isInteger(Math.round(n * 100) / 100) ? 0 : 2, maximumFractionDigits: 2 }) + ' kr';
const addrOf = (x) => [x.street, [x.postnr, x.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');
const addDays = (iso, d) => { const t = new Date(iso); t.setDate(t.getDate() + d); return t.toISOString(); };

// Hittar leveransen: på ordernummer, annars på plats i historiken
export function findEntry(sub, order, i) {
  const h = sub?.history || [];
  if (order) { const k = h.findIndex((e) => e.order === order); if (k >= 0) return k; }
  const n = parseInt(i, 10);
  return Number.isInteger(n) && h[n] ? n : -1;
}

// En leverans → allt kvittot behöver. Äldre leveranser utan sparade detaljer räknas från prenumerationen.
export function orderFromHistory(sub, i, s) {
  const h = sub.history[i], kg = +h.kg || 0;
  const o = {
    no: h.order || '', date: h.date, kg, size: h.size || sub.size || 'ingen',
    sorts: cleanVarieties(h.sorts ?? sub.varieties), boxes: h.boxes || boxText(boxesFor(kg, s)),
    kr: h.kr ?? Math.round(kg * s.pricePerKg), ship: h.ship ?? ringFor(sub.km || 0, s)?.price ?? sub.shipping ?? 0,
    pay: h.pay || sub.payment || '', paid: !!h.paid, paidAt: h.paidAt || '',
    first: h.first ?? i === 0, pant: h.pant ?? (i === 0 ? sub.deposit ?? depositFor(kg, s) : 0),
    co: h.co || '', coN: h.coN || 0, addr: h.addr || addrOf(sub),
  };
  if (!o.first) o.pant = 0;
  o.lines = linesOf(o);
  o.total = o.lines.reduce((t, l) => t + l.sum, 0);
  return o;
}

// Raderna på kvittot: potatis per sort, frakt, pant
function linesOf(o) {
  const out = [], unit = o.kg ? o.kr / o.kg : 0, size = SIZE[o.size] || '';
  const ids = VARIETIES.map((v) => v.id).filter((id) => o.sorts[id]);
  if (ids.length) {
    let left = o.kr;
    ids.forEach((id, k) => {
      const kg = o.sorts[id], sum = k === ids.length - 1 ? left : Math.round(kg * unit);
      left -= sum;
      out.push({ text: 'Potatis, ' + VAR[id].name, note: size, qty: num(kg) + ' kg', unit: krx(unit) + '/kg', sum });
    });
  } else out.push({ text: 'Potatis, ' + NO_PREF.toLowerCase(), note: size, qty: num(o.kg) + ' kg', unit: krx(unit) + '/kg', sum: o.kr });
  out.push({ text: 'Frakt, hemleverans', note: o.coN > 1 ? `Samfrakt, delad på ${o.coN}` : '', qty: '1', unit: kr(o.ship), sum: o.ship });
  if (o.pant) out.push({ text: 'Pant, ' + o.boxes.toLowerCase(), note: 'Betalas tillbaka när lådan lämnas', qty: '1', unit: kr(o.pant), sum: o.pant });
  return out;
}

// kind = 'kvitto' eller 'faktura'
export function docHtml(o, sub, kind, base = '') {
  const S = CONFIG.seller || {}, C = CONFIG.contact || {}, I = CONFIG.invoice || {};
  const isInv = kind === 'faktura', due = addDays(o.date, +I.days || 14);
  const title = isInv ? 'Faktura' : 'Kvitto';
  const ph = (v) => (v && !/^\[.*\]$/.test(v) ? esc(v) : v ? `<span class="kv-ph">${esc(v)}</span>` : '');
  const seller = [S.person, S.street, S.postal].filter(Boolean).map(ph).join('<br>');
  const contact = [C.email && 'E-post ' + ph(C.email), C.phone && 'Telefon ' + ph(C.phone)].filter(Boolean).join('<br>');
  const kv = (k, v) => (v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : '');
  const pay = esc(PAYMENTS[o.pay] || '');
  const ref = o.no || fmtDate(o.date);
  return `
  <article class="kv-doc${o.paid ? ' kv-is-paid' : ''}" aria-label="${title} ${esc(ref)}">
    <div class="plaid kv-plaid"></div>
    <header class="kv-head">
      <div class="kv-seller">
        <img src="${base}img/logo-olle.webp" alt="Olle" width="131" height="62" class="kv-logo">
        <div><strong>${esc(S.name || CONFIG.appName)}</strong><br>${seller}</div>
      </div>
      <div class="kv-title">
        <h1>${title}</h1>
        <dl class="kv-meta">
          ${kv(isInv ? 'Fakturanr' : 'Kvittonr', esc(o.no || '–'))}
          ${kv(isInv ? 'Fakturadatum' : 'Datum', fmtDate(o.date))}
          ${isInv ? kv('Förfallodatum', `<strong>${fmtDate(due)}</strong>`) : ''}
          ${S.orgNr ? kv('Org.nr', esc(S.orgNr)) : ''}
        </dl>
      </div>
    </header>

    <section class="kv-parties">
      <div>
        <h2>Kund</h2>
        <p><strong>${esc(sub.name || '')}</strong><br>${esc(o.addr).replace(/, /, '<br>')}${sub.email ? '<br>' + esc(sub.email) : ''}</p>
        ${sub.custNo ? `<p class="kv-small">Kundnummer ${esc(sub.custNo)}</p>` : ''}
      </div>
      <div>
        <h2>Leverans</h2>
        <dl class="kv-meta">
          ${kv('Ordernr', esc(o.no || '–'))}
          ${kv('Levererad', fmtDate(o.date))}
          ${kv('Lådor', esc(o.boxes))}
          ${kv('Betalsätt', pay)}
        </dl>
      </div>
    </section>

    <table class="kv-table">
      <thead><tr><th>Beskrivning</th><th>Antal</th><th class="kv-unit">À-pris</th><th>Belopp</th></tr></thead>
      <tbody>
        ${o.lines.map((l) => `<tr><td>${esc(l.text)}${l.note ? `<span class="kv-note">${esc(l.note)}</span>` : ''}<span class="kv-note kv-unit-m">${esc(l.qty)} × ${esc(l.unit)}</span></td><td>${esc(l.qty)}</td><td class="kv-unit">${esc(l.unit)}</td><td>${kr(l.sum)}</td></tr>`).join('')}
      </tbody>
      <tfoot><tr><td colspan="3">${isInv && !o.paid ? 'Att betala' : 'Totalt'}</td><td>${kr(o.total)}</td></tr></tfoot>
    </table>

    ${isInv && !o.paid ? `
    <section class="kv-pay">
      <h2>Så betalar du</h2>
      <dl class="kv-meta">
        ${kv('Belopp', `<strong>${kr(o.total)}</strong>`)}
        ${kv('Senast', `<strong>${fmtDate(due)}</strong>`)}
        ${kv('Swish', ph(I.swish))}
        ${kv('Bankgiro', ph(I.bankgiro))}
        ${kv('Konto', ph(I.account))}
        ${kv('Meddelande', `<strong>${esc(ref)}</strong>`)}
      </dl>
      <p class="kv-small">Skriv ordernumret som meddelande när du betalar.</p>
    </section>` : `
    <section class="kv-pay kv-paid">
      <div class="kv-stamp" aria-hidden="true">Betald</div>
      <div><p><strong>Betald${o.paidAt ? ' ' + fmtDate(o.paidAt) : ''}</strong>${pay ? ` med ${pay.toLowerCase().replace(' (automatiskt)', '')}` : ''}.</p>
      ${isInv ? '<p class="kv-small">Fakturan är betald. Inget mer att betala.</p>' : ''}</div>
    </section>`}

    <footer class="kv-foot">
      <p>Tack för ditt köp.</p>
      <p class="kv-small">${esc(S.name || CONFIG.appName)} · ${[S.street, S.postal].filter(Boolean).map(ph).join(', ')}${contact ? ' · ' + contact.replace('<br>', ' · ') : ''}</p>
    </footer>
  </article>`;
}
