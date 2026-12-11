/* En fraktsedel: lappen som sitter i fickan på lådan.
   Mallen är fristående så att den kan återanvändas för en kvittoskrivare senare:
   samma HTML, bara en annan storlek via CSS-variablerna --sedel-w och --sedel-h
   (t.ex. 58 mm bred rulle) och en sedel per utskrift. */
import { esc, kr, boxesFor, boxText } from '../koppotatis/js/common.js';
import { CONFIG } from '../koppotatis/js/config.js';
import { SIZE, MIX, SORTS, num, sizeOf, isNew, pantOf, sortsOf } from './packdata.js';

export const LOGO = '../koppotatis/img/logo-O.webp';

// x = prenumerationen, opt = { s, round, stop, date }
export function sedelHtml(x, { s, round = 0, stop = 0, date = '' }) {
  const c = sortsOf(x), nu = isNew(x);
  const sorts = SORTS.filter((v) => c[v.id]).map((v) => `${num(c[v.id])} kg ${esc(v.id === MIX ? 'blandade sorter' : v.name)}`).join(' · ');
  const tag = stop ? (round ? `R${round}·${stop}` : `#${stop}`) : '';
  return `<div class="sedel">
    <div class="sedel-top">
      <img class="sedel-logo" src="${LOGO}" alt="">
      <span class="sedel-brand">${esc(CONFIG.appName)}${date ? `<br><span>${esc(date)}</span>` : ''}</span>
      ${tag ? `<span class="sedel-stop">${tag}</span>` : ''}
    </div>
    <div class="sedel-name">${esc(x.name || '')}</div>
    <div class="sedel-addr">${esc(x.street || '')}<br>${esc([x.postnr, x.city].filter(Boolean).join(' '))}</div>
    <div class="sedel-mid"><span class="sedel-kg">${num(x.kg)}<small> kg</small></span><span class="sedel-box">${esc(boxText(boxesFor(x.kg, s)))}<br>${SIZE[sizeOf(x)]}${sizeOf(x) === 'ingen' ? ' storlek' : ''}</span></div>
    <div class="sedel-sorts">${sorts}</div>
    ${nu ? `<div class="sedel-new">Ny kund · pant ${kr(pantOf(x, s))}</div>` : ''}
  </div>`;
}
