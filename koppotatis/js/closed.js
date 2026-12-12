// Stängt för nya prenumeranter: en ruta i butiken med väntelista.
//
// Inställningar (settings/main, fältet closed): { on: true|false, note: 'text som visas i rutan' }
// Växeln finns överst i adminfliken Lager. Anmälningarna hamnar i kölistan (waitlist/{id}, addQueue i store.js).
// Rutan visas för den som vill teckna en ny prenumeration. Den som redan är kund (aktiv eller pausad) kan ändra som vanligt.
// I demoläget kan rutan stängas, så att man ändå kan testa att teckna.
// Kontrollen görs i kundens webbläsare, precis som lagergränsen. Den är ingen spärr i databasen.
import { esc, kgFmt, roundHalf, cleanPostnr } from './common.js';

export const closedSettings = (s) => Object.assign({ on: false, note: '' }, (s && s.closed) || {});
export const closedOn = (s) => !!closedSettings(s).on;
// Gäller stängningen den här kunden? Bara nya och uppsagda.
export const closedFor = (s, sub) => closedOn(s) && !(sub && (sub.status || 'aktiv') !== 'uppsagd');

let dlg = null;

/* Visar rutan.
   opt: { demo, addQueue, kg, v, uid, prefill: { name, email, phone, postnr }, onClose } */
export function showClosed(s, opt = {}) {
  const c = closedSettings(s), demo = !!opt.demo, p = opt.prefill || {};
  const min = s.minKg || 2.5, max = s.maxKg || 60;
  const kg0 = Math.max(min, Math.min(max, roundHalf(+opt.kg || 5)));
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.className = 'closed-dlg';
    dlg.setAttribute('aria-labelledby', 'cl-title');
    document.body.appendChild(dlg);
    // Utanför demoläget går rutan inte att stänga med Esc
    dlg.addEventListener('cancel', (e) => { if (!dlg.dataset.demo) e.preventDefault(); });
    dlg.addEventListener('close', () => document.documentElement.classList.remove('cl-lock'));
  }
  dlg.dataset.demo = demo ? '1' : '';
  dlg.innerHTML = `<div class="dlg-body">
    ${demo ? '<button type="button" class="cl-x" data-cl-close aria-label="Stäng rutan">×</button>' : ''}
    <img src="img/logo-O.webp" alt="" class="cl-logo" width="56" height="56">
    <h2 id="cl-title">Vi tar inte emot nya prenumeranter just nu</h2>
    <p>Skriv upp dig på väntelistan, så hör vi av oss när det finns plats.</p>
    ${c.note ? `<p class="cl-note">${esc(c.note)}</p>` : ''}
    <form class="cl-form" novalidate>
      <div class="form-grid">
        <div class="field"><label for="cl-name">Namn</label><input id="cl-name" type="text" autocomplete="name" maxlength="80" value="${esc(p.name || '')}"></div>
        <div class="field"><label for="cl-email">E-post</label><input id="cl-email" type="email" autocomplete="email" maxlength="120" value="${esc(p.email || '')}"></div>
        <div class="field"><label for="cl-phone">Telefon <small>(frivilligt)</small></label><input id="cl-phone" type="tel" autocomplete="tel" maxlength="30" value="${esc(p.phone || '')}"></div>
        <div class="field"><label for="cl-postnr">Postnummer</label><input id="cl-postnr" type="text" inputmode="numeric" maxlength="6" autocomplete="postal-code" value="${esc(p.postnr || '')}"></div>
        <div class="field" style="grid-column:1/-1"><label for="cl-kg">Ungefär hur mycket i månaden? <small>(kg)</small></label><input id="cl-kg" type="number" min="${min}" max="${max}" step="0.5" value="${kg0}" style="max-width:140px"></div>
      </div>
      <p class="error small" data-cl-err aria-live="assertive"></p>
      <button type="submit" class="btn btn-primary">Skriv upp mig</button>
    </form>
    <p class="small cl-links"><a href="index.html">Till startsidan</a> · Redan kund? <a href="konto.html?next=prenumerera.html">Logga in</a></p>
    ${demo ? `<div class="cl-demo"><p class="small"><strong>Demoläge:</strong> rutan visas för att Stängt för nya är på i admin. Du kan stänga den och testa att teckna ändå.</p>
      <button type="button" class="btn btn-small" data-cl-close>Stäng och testa ändå</button></div>` : ''}
  </div>`;
  const $ = (q) => dlg.querySelector(q);
  dlg.querySelectorAll('[data-cl-close]').forEach((b) => b.onclick = () => hideClosed(opt.onClose));
  $('.cl-form').onsubmit = async (e) => {
    e.preventDefault();
    const val = (k) => $('#cl-' + k).value.trim(), err = $('[data-cl-err]'), btn = $('.cl-form [type=submit]');
    const kg = Math.max(min, Math.min(max, roundHalf(+val('kg') || kg0)));
    if (!val('name')) { err.textContent = 'Skriv ditt namn.'; $('#cl-name').focus(); return; }
    if (!/^\S+@\S+\.\S+$/.test(val('email'))) { err.textContent = 'Skriv en e-postadress, så vi kan höra av oss.'; $('#cl-email').focus(); return; }
    err.textContent = ''; btn.disabled = true; btn.textContent = 'Skickar…';
    try {
      await opt.addQueue({ name: val('name'), email: val('email'), phone: val('phone'), postnr: cleanPostnr(val('postnr')).slice(0, 5), kg, v: opt.v || {}, uid: opt.uid || '' });
      $('.cl-form').outerHTML = `<p class="ok cl-done">Tack! Du står på väntelistan för ${esc(kgFmt(kg))} i månaden. Vi mejlar till ${esc(val('email'))} när det finns plats.</p>`;
    } catch (ex) { err.textContent = 'Det gick inte att skicka: ' + ex.message; btn.disabled = false; btn.textContent = 'Skriv upp mig'; }
  };
  if (!dlg.open) dlg.showModal();
  document.documentElement.classList.add('cl-lock');
  const first = !p.name ? $('#cl-name') : !p.email ? $('#cl-email') : $('.cl-form [type=submit]');
  setTimeout(() => first && first.focus(), 30);
}

export function hideClosed(cb) {
  if (dlg && dlg.open) dlg.close();
  document.documentElement.classList.remove('cl-lock');
  if (cb) cb();
}
