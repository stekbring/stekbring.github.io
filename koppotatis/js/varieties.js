// Potatissorter. Kunden väljer en eller flera sorter och fördelar kilona.
// Sparas på prenumerationen som varieties: { kingedward: 2.5, rocket: 2.5 }.
// Tomt objekt (eller saknas) = ingen preferens, vi blandar.
import { esc, kgFmt } from './common.js';

export const VARIETIES = [
  { id: 'kingedward', name: 'King Edward', type: 'Mjölig', short: 'Klassisk mjölig sort med ljust kött och rosa fläckar på skalet.', use: 'Mos, bakpotatis, ugnspotatis och pommes.' },
  { id: 'queenanne', name: 'Queen Anne', type: 'Fast', short: 'Gult skal och gult kött. Håller formen när den kokas.', use: 'Kokt potatis, gratäng, potatissallad och stekt potatis.' },
  { id: 'asterix', name: 'Asterix', type: 'Fast till mjölig', short: 'Rött skal och ljusgult kött. Fungerar till det mesta.', use: 'Pommes, klyftpotatis, hasselback och ugnspotatis.' },
  { id: 'rocket', name: 'Rocket', type: 'Fast', short: 'Tidig sort med tunt skal och vitt kött.', use: 'Kokt potatis, färskpotatis och potatissallad.' },
];
export const VAR = Object.fromEntries(VARIETIES.map((v) => [v.id, v]));
export const NO_PREF = 'Blandade sorter';

const half = (n) => Math.round(n * 2) / 2;

// Rensar bort okända sorter och nollor
export function cleanVarieties(v) {
  const out = {};
  Object.entries(v || {}).forEach(([id, kg]) => { if (VAR[id] && +kg > 0) out[id] = +kg; });
  return out;
}
export const hasVarieties = (v) => Object.keys(cleanVarieties(v)).length > 0;

// Fördelar total kg på valda sorter i halvkilosteg. weights styr andelarna (annars lika).
export function distribute(ids, total, weights) {
  if (!ids.length) return {};
  let w = ids.map((id) => Math.max(0, +(weights && weights[id]) || 0));
  if (!w.some(Boolean)) w = ids.map(() => 1);
  const sumW = w.reduce((a, b) => a + b, 0);
  const exact = ids.map((id, i) => (total * w[i]) / sumW);
  const out = {};
  ids.forEach((id, i) => { out[id] = Math.max(0.5, Math.floor(exact[i] * 2) / 2); });
  let rest = half(total - Object.values(out).reduce((a, b) => a + b, 0));
  // Fördela det som är kvar till de sorter som tappat mest på avrundningen
  const order = ids.map((id, i) => ({ id, f: exact[i] - out[id] })).sort((a, b) => b.f - a.f);
  let k = 0;
  while (rest > 0.001) { out[order[k % order.length].id] += 0.5; rest -= 0.5; k++; }
  while (rest < -0.001) { const big = ids.filter((id) => out[id] > 0.5).sort((a, b) => out[b] - out[a])[0]; if (!big) break; out[big] -= 0.5; rest += 0.5; }
  return out;
}

// "2,5 kg King Edward, 2,5 kg Rocket" eller "Blandade sorter"
export function varietyText(v, { short = false } = {}) {
  const c = cleanVarieties(v), ids = VARIETIES.map((x) => x.id).filter((id) => c[id]);
  if (!ids.length) return NO_PREF;
  if (ids.length === 1 && short) return VAR[ids[0]].name;
  return ids.map((id) => `${kgFmt(c[id])} ${VAR[id].name}`).join(', ');
}

// Summerar kg per sort över många prenumerationer: [{ name, kg }]
export function varietyTotals(subs) {
  const t = {}; let mix = 0;
  subs.forEach((x) => {
    const c = cleanVarieties(x.varieties);
    if (!Object.keys(c).length) { mix += x.kg; return; }
    Object.entries(c).forEach(([id, kg]) => { t[id] = (t[id] || 0) + kg; });
  });
  const out = VARIETIES.filter((v) => t[v.id]).map((v) => ({ name: v.name, kg: t[v.id] }));
  if (mix) out.push({ name: NO_PREF.toLowerCase(), kg: mix });
  return out;
}

/* Sortväljare. Kunden klickar i en eller flera sorter.
   Kilona delas lika och kan sedan flyttas mellan sorterna med − och +.
   picker.set(total) när totalen ändras, picker.value() för att läsa. */
export function varietyPicker(root, { total, value, onChange, compact = false }) {
  // w = andelarna kunden senast valde. Används när totalen ändras, så att avrundningen inte glider.
  root.classList.add('variety-root');
  let tot = total, alloc = cleanVarieties(value), w = Object.assign({}, alloc);
  if (Object.keys(alloc).length) alloc = distribute(Object.keys(alloc), tot, w);

  function draw() {
    const ids = Object.keys(alloc);
    root.innerHTML = `<div class="variety-list${compact ? ' compact' : ''}">${VARIETIES.map((v) => {
      const on = alloc[v.id] != null;
      return `<div class="variety${on ? ' on' : ''}">
        <label class="variety-head"><input type="checkbox" data-v="${v.id}" ${on ? 'checked' : ''}>
          <strong>${esc(v.name)}</strong></label>
        ${compact ? '' : `<p class="small">${esc(v.short)}</p><p class="small"><em>Passar till:</em> ${esc(v.use.toLowerCase())}</p>`}
        <div class="variety-foot">
        ${on ? `<div class="variety-kg" ${ids.length > 1 ? '' : 'hidden'}>
          <button type="button" class="icon-btn" data-d="-0.5" data-id="${v.id}" aria-label="Mindre ${esc(v.name)}" ${alloc[v.id] <= 0.5 ? 'disabled' : ''}>−</button>
          <strong>${kgFmt(alloc[v.id])}</strong>
          <button type="button" class="icon-btn" data-d="0.5" data-id="${v.id}" aria-label="Mer ${esc(v.name)}" ${ids.every((o) => o === v.id || alloc[o] <= 0.5) ? 'disabled' : ''}>+</button>
        </div>` : ''}
        <span class="variety-type">${esc(v.type)}</span>
        </div>
      </div>`;
    }).join('')}</div>
    <p class="small variety-sum" aria-live="polite">${ids.length ? (ids.length === 1 ? `Hela ${kgFmt(tot)} blir ${esc(VAR[ids[0]].name)}.` : `${esc(varietyText(alloc))}. Flytta kilon med − och +.`) : 'Ingen sort vald: du får en blandning av det vi har.'}</p>`;
    root.querySelectorAll('[data-v]').forEach((c) => c.onchange = () => {
      const ids2 = VARIETIES.map((v) => v.id).filter((id) => (id === c.dataset.v ? c.checked : alloc[id] != null));
      if (ids2.length * 0.5 > tot) { c.checked = false; return; }
      alloc = distribute(ids2, tot); w = {};
      draw(); onChange && onChange(alloc);
    });
    root.querySelectorAll('[data-d]').forEach((b) => b.onclick = () => {
      const id = b.dataset.id, d = +b.dataset.d, others = Object.keys(alloc).filter((o) => o !== id);
      if (d > 0) { const from = others.filter((o) => alloc[o] > 0.5).sort((a, c) => alloc[c] - alloc[a])[0]; if (!from) return; alloc[from] -= 0.5; }
      else { if (alloc[id] <= 0.5) return; const to = others.sort((a, c) => alloc[a] - alloc[c])[0]; alloc[to] += 0.5; }
      alloc[id] += d; w = Object.assign({}, alloc);
      draw(); onChange && onChange(alloc);
      root.querySelector(`[data-d="${d}"][data-id="${id}"]`)?.focus();
    });
  }
  draw();
  return {
    value: () => Object.assign({}, alloc),
    set(total2) { tot = total2; const ids = Object.keys(alloc); if (ids.length) alloc = distribute(ids, tot, w); draw(); },
    reset(v, total2 = tot) { tot = total2; alloc = cleanVarieties(v); w = Object.assign({}, alloc); if (Object.keys(alloc).length) alloc = distribute(Object.keys(alloc), tot, w); draw(); },
  };
}
