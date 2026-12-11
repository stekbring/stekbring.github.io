// Recensioner: hjälpfunktioner och delar av gränssnittet.
import { esc, fmtDate, $$ } from './common.js';

const MONTH_MS = 30 * 864e5;

// Förnamn från kontot eller prenumerationen
export const firstName = (...names) => (names.find((n) => n && String(n).trim()) || '').trim().split(/\s+/)[0].slice(0, 30);

// Kunden får recensera när minst en leverans är levererad och betald
export const canReviewSub = (sub) => (sub?.stats?.paidDeliveries || 0) >= 1;

// Antal månader sedan första leveransen (första månaden räknas som 1)
export function monthsSubscribed(sub) {
  const first = sub?.stats?.firstDeliveryMs || (sub?.history?.[0] ? Date.parse(sub.history[0].date) : 0);
  if (!first) return 1;
  return Math.max(1, Math.floor((Date.now() - first) / MONTH_MS) + 1);
}
export const monthsText = (n) => `Prenumererat i ${n} ${n === 1 ? 'månad' : 'månader'}`;

// { avg, n, dist[0..5] }
export function summarize(list) {
  const dist = [0, 0, 0, 0, 0, 0];
  list.forEach((r) => { dist[r.stars] = (dist[r.stars] || 0) + 1; });
  const n = list.length;
  return { n, avg: n ? list.reduce((t, r) => t + r.stars, 0) / n : 0, dist };
}
export const avgFmt = (a) => a.toLocaleString('sv-SE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const countText = (n) => `${n} ${n === 1 ? 'recension' : 'recensioner'}`;

// Stjärnor som visar ett snitt, t.ex. 4,3
export function stars(value, size = '') {
  const p = Math.max(0, Math.min(100, (value / 5) * 100));
  return `<span class="stars ${size}" role="img" aria-label="${avgFmt(value)} av 5 stjärnor"><span aria-hidden="true" style="--p:${p}%">★★★★★</span></span>`;
}

// Sammanfattning: snitt, antal och fördelning
export function summaryHtml(sum, { bars = true } = {}) {
  if (!sum.n) return '<p class="muted">Inga recensioner än.</p>';
  const max = Math.max(...sum.dist);
  return `<div class="review-sum">
    <div class="review-avg"><b>${avgFmt(sum.avg)}</b>${stars(sum.avg, 'stars-lg')}<span class="small muted">${countText(sum.n)}</span></div>
    ${bars ? `<div class="review-bars">${[5, 4, 3, 2, 1, 0].map((k) => `<div class="review-bar"><span>${k}</span><i><em style="width:${max ? (sum.dist[k] / max) * 100 : 0}%"></em></i><span>${sum.dist[k]}</span></div>`).join('')}</div>` : ''}
  </div>`;
}

// En recension i listan
export function reviewHtml(r, { months = false } = {}) {
  return `<article class="review">
    <div class="row" style="justify-content:space-between;gap:6px 12px">
      <div><strong>${esc(r.firstName)}</strong>${months && r.months ? `<span class="small muted"> · ${monthsText(r.months)}</span>` : ''}</div>
      <span class="small muted">${fmtDate(r.updatedAt || r.createdAt)}</span>
    </div>
    <div>${stars(r.stars)} <span class="small">${r.stars} av 5</span></div>
    ${r.text ? `<p>${esc(r.text)}</p>` : ''}
  </article>`;
}

// Formulär för betyg 0–5 och text. Returnerar html; koppla med bindForm.
export function formHtml(prefix, old) {
  return `<form class="stack review-form" id="${prefix}-form" style="gap:12px">
    <fieldset class="star-input"><legend>Betyg</legend>
      ${[0, 1, 2, 3, 4, 5].map((v) => `<label class="${v ? 'star' : 'zero'}"><input type="radio" name="${prefix}-stars" value="${v}" ${old && old.stars === v ? 'checked' : ''}><span aria-hidden="true">${v ? '★' : '0'}</span><span class="vh">${v} av 5</span></label>`).join('')}
      <span class="small muted" data-star-text>${old ? old.stars + ' av 5' : 'Välj 0–5'}</span>
    </fieldset>
    <div class="field"><label for="${prefix}-text">Kommentar <small>(valfritt)</small></label><textarea id="${prefix}-text" maxlength="500">${esc(old?.text || '')}</textarea></div>
    <p class="error small" data-err hidden></p>
    <div class="row"><button class="btn btn-primary" type="submit">${old ? 'Spara ändringen' : 'Skicka recension'}</button>
      ${old ? '<button class="btn" type="button" data-del>Ta bort</button>' : ''}</div>
  </form>`;
}

export function bindForm(root, prefix, { onSave, onDelete }) {
  const form = root.querySelector('#' + prefix + '-form');
  if (!form) return;
  const radios = $$(`input[name="${prefix}-stars"]`, form);
  const paint = () => {
    const v = radios.find((r) => r.checked)?.value;
    radios.forEach((r) => r.parentElement.classList.toggle('on', v != null && +r.value > 0 && +r.value <= +v));
    form.querySelector('[data-star-text]').textContent = v != null ? v + ' av 5' : 'Välj 0–5';
  };
  radios.forEach((r) => r.addEventListener('change', paint));
  paint();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = radios.find((r) => r.checked)?.value;
    const err = form.querySelector('[data-err]');
    if (v == null) { err.textContent = 'Välj ett betyg.'; err.hidden = false; return; }
    err.hidden = true;
    const btn = form.querySelector('[type=submit]'); btn.disabled = true;
    try { await onSave({ stars: +v, text: form.querySelector('#' + prefix + '-text').value.trim().slice(0, 500) }); }
    catch (x) { err.textContent = 'Kunde inte spara: ' + (x.message || x); err.hidden = false; btn.disabled = false; }
  });
  const del = form.querySelector('[data-del]');
  if (del) del.addEventListener('click', async () => { if (confirm('Ta bort din recension?')) await onDelete(); });
}
