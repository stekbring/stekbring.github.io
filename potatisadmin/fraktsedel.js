/* En fraktsedel: lappen som sitter i fickan på lådan.
   Mallen är fristående så att den kan återanvändas för en kvittoskrivare senare:
   samma HTML, bara en annan storlek via CSS-variablerna --sedel-w och --sedel-h
   (t.ex. 58 mm bred rulle) och en sedel per utskrift. */
import { esc, kr, boxesFor, boxText } from '../koppotatis/js/common.js';
import { CONFIG } from '../koppotatis/js/config.js';
import { SIZE, MIX, SORTS, num, sizeOf, isNew, pantOf, sortsOf, nice, orderOf } from './packdata.js';

// Färgloggan (fotot) eller Olles line art-version (svarta linjer, genomskinlig bakgrund) för svartvita skrivare
export const LOGOS = { farg: '../koppotatis/img/logo-O.webp', linje: '../koppotatis/img/logo-O-linje.png' };

// Långa namn får mindre text så att de ryms på en rad
const nameClass = (n) => (n.length > 26 ? ' l4' : n.length > 21 ? ' l3' : n.length > 17 ? ' l2' : '');

// x = prenumerationen, opt = { s, month, date, logo: 'farg' | 'linje' }
export function sedelHtml(x, { s, month, date = '', logo = 'farg' }) {
  const c = sortsOf(x), nu = isNew(x), order = orderOf(x, month);
  const sorts = SORTS.filter((v) => c[v.id]).map((v) => `${num(c[v.id])} kg ${esc(v.id === MIX ? 'blandade sorter' : v.name)}`).join(' · ');
  return `<div class="sedel">
    <div class="sedel-top">
      <img class="sedel-logo" src="${LOGOS[logo] || LOGOS.farg}" alt="">
      <span class="sedel-brand">${esc(CONFIG.appName)}${date ? `<br><span>${esc(date)}</span>` : ''}</span>
      ${order ? `<span class="sedel-order"><small>Order</small>${esc(order)}</span>` : ''}
    </div>
    <div class="sedel-who">
      <div class="sedel-name${nameClass(nice(x.name))}">${esc(nice(x.name))}</div>
      <div class="sedel-addr">${esc(nice(x.street))}<br>${esc([x.postnr, nice(x.city)].filter(Boolean).join(' '))}</div>
    </div>
    <div class="sedel-mid"><span class="sedel-kg">${num(x.kg)}<small> kg</small></span><span class="sedel-box">${esc(boxText(boxesFor(x.kg, s)))}<br>${SIZE[sizeOf(x)]}${sizeOf(x) === 'ingen' ? ' storlek' : ''}</span></div>
    <div class="sedel-sorts">${sorts}</div>
    ${nu ? `<div class="sedel-new">Ny kund · pant ${kr(pantOf(x, s))}</div>` : ''}
  </div>`;
}
