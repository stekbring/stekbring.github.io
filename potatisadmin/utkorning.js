/* Utkörningsläge: en kund i taget i ruttordning, i helskärm på mobilen.
   Läget sparas i webbläsaren, så att man kan fortsätta om sidan laddas om. */
import { esc, kgFmt, kr, boxesFor, depositFor, SIZES, intlPhone } from '../koppotatis/js/common.js';
import { varietyText } from '../koppotatis/js/varieties.js';
import { cap } from '../koppotatis/js/coship.js';

// "olle ahlgren" / "OLLE AHLGREN" → "Olle Ahlgren". Namn med blandade bokstäver (McDonald, von Essen) lämnas som de är.
const nice = (v) => { const w = String(v || '').trim(); return w && (w === w.toLocaleLowerCase('sv') || w === w.toLocaleUpperCase('sv')) ? cap(w) : w; };
const cap1 = (v) => { const w = String(v || '').trim(); return w.charAt(0).toLocaleUpperCase('sv') + w.slice(1); };

const KEY = 'potatis_utkorning';
let opt = null, st = null, el = null, lock = null, busy = false, fsAgain = false, msg = null;

// En påbörjad utkörning gäller i två dygn
const load = () => {
  try { const d = JSON.parse(localStorage.getItem(KEY)); return d && Date.now() - Date.parse(d.startedAt) < 2 * 864e5 ? d : null; } catch { return null; }
};
const save = () => { if (st) localStorage.setItem(KEY, JSON.stringify(st)); else localStorage.removeItem(KEY); };
const subOf = (uid) => opt.getSubs().find((x) => x.uid === uid);
const stops = () => (st ? st.rounds[st.round] || [] : []);
const handled = (uid) => !!(st.done[uid] || st.skipped[uid]);
const doneIn = (r) => r.filter(handled).length;
const time = (iso) => new Date(iso).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });
const pnFmt = (p) => { const d = String(p || '').replace(/\D/g, ''); return d.length === 5 ? d.slice(0, 3) + ' ' + d.slice(3) : String(p || ''); };
// Kundens egen adress till Google Maps (Google känner till husnumren, det gör inte alltid vår karta)
const addr = (x) => `${x.street || ''}, ${pnFmt(x.postnr)} ${x.city || ''}`.replace(/\s+/g, ' ').trim();
const navUrl = (dest) => 'https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=' + encodeURIComponent(dest);

// opt: { getSubs, getSettings, deliver(x) → historikpost, undo(x, post) }
export function initDrive(o) { opt = o; }

// Påbörjad utkörning som inte är klar: { done, total } eller null
export function savedDrive() {
  const d = load();
  if (!d || d.finished) return null;
  const all = d.rounds.flat();
  return { done: all.filter((u) => d.done[u] || d.skipped[u]).length, total: all.length, open: !!d.open };
}
export function clearDrive() { st = null; save(); }

// rounds: [[sub, …], …] i körordning. Fortsätter en sparad utkörning om den har samma kunder.
export function startDrive(rounds, round = null) {
  const ids = rounds.map((r) => r.map((x) => x.uid));
  const old = load();
  const same = old && !old.finished && JSON.stringify(old.rounds) === JSON.stringify(ids);
  if (same) st = old;
  else {
    if (old && !old.finished && savedDrive().done > 0
      && !confirm(`Det finns en påbörjad utkörning (${savedDrive().done} av ${savedDrive().total} klara). Börja en ny ändå? Leveranser som redan är registrerade ligger kvar.`)) return;
    st = { v: 1, startedAt: new Date().toISOString(), rounds: ids, round: 0, idx: 0, done: {}, skipped: {}, picked: ids.length === 1 };
  }
  if (round != null) { st.round = round; st.picked = true; st.idx = firstOpen(0); }
  open();
}
export function resumeDrive() { st = load(); if (st) open(); }

function open() {
  st.open = true; save();
  if (!el) build();
  el.hidden = false; document.body.style.overflow = 'hidden'; document.body.classList.add('dv-on');
  fullscreen();
  if (!history.state?.drive) history.pushState({ drive: 1 }, '');
  wake(); draw();
}
function close() {
  if (st) { st.open = false; save(); }
  el.hidden = true; document.body.style.overflow = ''; document.body.classList.remove('dv-on');
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (lock) { lock.release().catch(() => {}); lock = null; }
  if (history.state?.drive) history.back();
  opt.onClose && opt.onClose();
}
window.addEventListener('popstate', () => { if (el && !el.hidden) close(); });

// Helskärm kräver ett tryck. Lyckas det inte direkt (t.ex. efter omladdning) prövas det vid första trycket.
function fullscreen() {
  const d = document.documentElement;
  if (!d.requestFullscreen || document.fullscreenElement) return;
  d.requestFullscreen({ navigationUI: 'hide' }).then(() => { fsAgain = false; }).catch(() => { fsAgain = true; });
}
// Skärmen ska inte släckas under utkörningen
async function wake() {
  if (lock || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
  try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch {}
}
document.addEventListener('visibilitychange', () => { if (el && !el.hidden) wake(); });

function firstOpen(from) {
  const r = stops();
  for (let i = from; i < r.length; i++) if (!handled(r[i])) return i;
  for (let i = 0; i < from && i < r.length; i++) if (!handled(r[i])) return i;
  return r.length; // alla klara → sammanfattning
}

function build() {
  el = document.createElement('div');
  el.id = 'drive'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Utkörning');
  document.body.appendChild(el);
  el.addEventListener('click', onClick);
  el.addEventListener('pointerdown', () => { wake(); if (fsAgain) { fsAgain = false; fullscreen(); } }, { passive: true });
  document.addEventListener('keydown', (e) => {
    if (el.hidden || e.target.closest('input,textarea,select')) return;
    if (e.key === 'ArrowRight') go(1);
    if (e.key === 'ArrowLeft') go(-1);
  });
}

function go(d) {
  const n = stops().length;
  st.idx = Math.max(0, Math.min(n, st.idx + d)); save(); draw();
}

async function onClick(e) {
  const b = e.target.closest('[data-d]'); if (!b || busy) return;
  const a = b.dataset.d, r = stops(), uid = r[st.idx], x = uid && subOf(uid);
  if (a === 'close') return close();
  if (a === 'prev') return go(-1);
  if (a === 'next') return go(1);
  if (a === 'round') { st.round = +b.dataset.i; st.picked = true; st.idx = firstOpen(0); save(); return draw(); }
  if (a === 'pick') { st.picked = false; save(); return draw(); }
  if (a === 'goto') { st.idx = +b.dataset.i; save(); return draw(); }
  if (a === 'end') { if (!confirm('Avsluta utkörningen? Det som är registrerat ligger kvar.')) return; st.finished = true; save(); st = null; save(); return close(); }
  if (a === 'skip' && uid) { st.skipped[uid] = new Date().toISOString(); st.idx = firstOpen(st.idx + 1); save(); return draw(); }
  if (a === 'unskip' && uid) { delete st.skipped[uid]; st.finished = false; save(); return draw(); }
  if (a === 'done' && x) {
    busy = true; b.disabled = true; b.textContent = 'Sparar…';
    try {
      const h = await opt.deliver(x);
      st.done[uid] = { at: h.date, kg: h.kg };
      delete st.skipped[uid]; save();
      msg = { ok: true, t: `✓ ${nice(x.name)}: ${kgFmt(h.kg)} registrerat` };
      el.querySelector('.dv-main')?.classList.add('dv-flash');
      await new Promise((ok) => setTimeout(ok, 450));
      st.idx = firstOpen(st.idx + 1); save();
    } catch (err) { msg = { t: 'Kunde inte spara: ' + err.message + '. Försök igen.' }; }
    busy = false; return draw();
  }
  if (a === 'undo' && x && st.done[uid]) {
    if (!confirm(`Ta bort leveransen till ${nice(x.name)} från kundens konto?`)) return;
    busy = true;
    try { await opt.undo(x, st.done[uid]); delete st.done[uid]; st.finished = false; save(); msg = { ok: true, t: `Leveransen till ${nice(x.name)} är borttagen` }; }
    catch (err) { msg = { t: 'Kunde inte ångra: ' + err.message }; }
    busy = false; return draw();
  }
}

function draw() {
  if (!st) return;
  const m = msg && !msg.ok ? `<p class="dv-msg" role="alert">${esc(msg.t)}</p>` : '';
  const okMsg = msg && msg.ok ? `<span class="dv-topmsg" role="status">${esc(msg.t)}</span>` : '';
  msg = null;
  const s = opt.getSettings();
  // Flera rundor: välj runda först
  if (!st.picked && st.rounds.length > 1) {
    el.innerHTML = `<div class="dv-top"><strong style="flex:1">Börja utkörning</strong><button class="dv-x" data-d="close" aria-label="Stäng">✕</button></div>
      <div class="dv-main"><div class="dv-pick">${st.rounds.map((r, i) => {
        const kg = r.reduce((t, u) => t + (subOf(u)?.kg || 0), 0);
        return `<button class="btn btn-lg ${doneIn(r) === r.length ? '' : 'btn-green'}" data-d="round" data-i="${i}">Runda ${i + 1}<small>${r.length} stopp · ${kgFmt(kg)}${doneIn(r) ? ` · ${doneIn(r)} klara` : ''}</small></button>`;
      }).join('')}</div></div>`;
    return fit();
  }
  const r = stops(), n = r.length, i = st.idx, nDone = doneIn(r);
  const top = `<div class="dv-top">
      <span class="dv-where">${st.rounds.length > 1 ? `<button class="dv-link" data-d="pick">Runda ${st.round + 1}</button> · ` : ''}${i < n ? `<b>${i + 1}</b>/${n}` : `${n}/${n}`}</span>
      ${okMsg}
      <button class="dv-x" data-d="close" aria-label="Stäng">✕</button>
      <div class="dv-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${nDone}" aria-label="${nDone} av ${n} klara"><i style="width:${n ? (nDone / n) * 100 : 0}%"></i></div></div>`;

  // Sammanfattning när alla stopp i rundan är klara (eller man bläddrat förbi sista)
  if (i >= n) {
    const done = r.filter((u) => st.done[u]), skipped = r.filter((u) => st.skipped[u] && !st.done[u]), left = r.filter((u) => !handled(u));
    const kg = done.reduce((t, u) => t + st.done[u].kg, 0);
    const list = (arr) => arr.map((u) => `<button class="dv-row" data-d="goto" data-i="${r.indexOf(u)}">${r.indexOf(u) + 1}. ${esc(nice(subOf(u)?.name) || 'Okänd kund')}<span>${esc(nice(subOf(u)?.city))}</span></button>`).join('');
    const nextRound = st.rounds.findIndex((rr, j) => j !== st.round && doneIn(rr) < rr.length);
    const allDone = st.rounds.every((rr) => doneIn(rr) === rr.length);
    if (allDone) { st.finished = true; save(); }
    el.innerHTML = top + `<div class="dv-main dv-sum">${m}
        <h2>${left.length ? 'Nästan klart' : st.rounds.length > 1 ? `Runda ${st.round + 1} klar` : 'Utkörningen klar'}</h2>
        <p class="dv-big">${done.length} levererade · ${kgFmt(kg)}</p>
        ${skipped.length ? `<h3>Hoppade över (${skipped.length})</h3>${list(skipped)}` : ''}
        ${left.length ? `<h3>Inte klara (${left.length})</h3>${list(left)}` : ''}
      </div>
      <div class="dv-act">
        <button class="btn btn-lg dv-nav" data-d="prev" aria-label="Tillbaka">‹</button>
        ${nextRound >= 0 ? `<button class="btn btn-lg btn-green dv-main-btn dv-sum-btn" data-d="round" data-i="${nextRound}">Runda ${nextRound + 1} ›</button>`
          : `<a class="btn btn-lg btn-green dv-main-btn dv-sum-btn" href="${navUrl(`${s.origin.lat},${s.origin.lng}`)}" target="_blank" rel="noopener">Kör hem</a>`}
        <button class="btn btn-lg dv-wide" data-d="${allDone ? 'close' : 'end'}">${allDone ? 'Stäng' : 'Avsluta utkörningen'}</button>
      </div>`;
    return fit();
  }

  const uid = r[i], x = subOf(uid);
  if (!x) {
    el.innerHTML = top + `<div class="dv-main"><h2>Kunden finns inte längre</h2><p>Den här prenumerationen har tagits bort.</p></div>
      <div class="dv-act"><button class="btn btn-lg dv-nav" data-d="prev">‹</button><button class="btn btn-lg btn-green dv-main-btn" data-d="skip">Hoppa till nästa</button><button class="btn btn-lg dv-nav" data-d="next">›</button></div>`;
    return fit();
  }
  const done = st.done[uid], skipped = !done && st.skipped[uid];
  const boxes = boxesFor(x.kg, s), first = !(x.stats?.deliveries || 0) || (done && (x.stats?.deliveries || 0) === 1);
  const boxTxt = esc(x.boxes || boxes.map((b) => b.name).join(' + ') || '–');
  const dep = x.deposit ?? depositFor(x.kg, s);
  // "Bra att veta" står under lådplatsen på stående skärm och överst i högra spalten på liggande, så att spalterna blir lika långa
  const note = (cls) => x.driverNote ? `<div class="dv-card dv-note ${cls}"><span class="dv-label">Bra att veta</span><p>${esc(cap1(x.driverNote))}</p></div>` : '';
  const unpaid = (x.stats?.deliveries || 0) - (x.stats?.paidDeliveries || 0) - (done ? 1 : 0);
  const phone = intlPhone(x.phone);
  const nextUid = r.slice(i + 1).find((u) => !handled(u)), nx = nextUid && subOf(nextUid);
  const vt = varietyText(x.varieties);

  el.innerHTML = top + `<div class="dv-main">${m}
      ${done ? `<div class="dv-state dv-ok">✓ Levererad ${time(done.at)} <button class="btn btn-small" data-d="undo">Ångra</button></div>` : ''}
      ${skipped ? `<div class="dv-state">Överhoppad <button class="btn btn-small" data-d="unskip">Ångra</button></div>` : ''}
      <div class="dv-grid">
        <section class="dv-who">
          <h2 class="dv-name">${esc(nice(x.name))}</h2>
          <p class="dv-addr">${esc(x.street)}<br>${esc(x.postnr)} ${esc(nice(x.city))}</p>
          <div class="dv-btns">
            <a class="btn btn-lg btn-green" href="${navUrl(addr(x))}" target="_blank" rel="noopener">Navigera</a>
            ${phone ? `<a class="btn btn-lg" href="tel:${esc(phone)}">Ring</a><a class="btn btn-lg" href="sms:${esc(phone)}">SMS</a>` : ''}
          </div>
          ${phone ? `<p class="dv-small">${esc(x.phone)}</p>` : '<p class="dv-small">Inget telefonnummer</p>'}
          <div class="dv-card dv-place"><span class="dv-label">Lådan står</span><p>${esc(cap1(x.boxPlace) || 'Ingen plats angiven')}</p></div>
          ${note('dv-note-p')}
        </section>
        <section class="dv-order">
          ${note('dv-note-l')}
          <div class="dv-card"><span class="dv-label">Order</span>
            <p class="dv-kg">${kgFmt(x.kg)}</p>
            <p class="dv-vars ${vt.split(', ').length > 2 ? 'dv-vars-many' : ''}">${esc(vt).replace(/, /g, '<br>')}</p>
            <p class="dv-small">${esc(!x.size || x.size === 'ingen' ? 'Blandade storlekar' : SIZES[x.size] || '')}</p>
            <div class="dv-box ${first ? 'dv-first' : ''}">
              ${first ? `<p><b>Första leveransen:</b> lämna ${boxTxt}. Ingen tom låda att hämta.</p>${dep ? `<p class="dv-small">Pant ${kr(dep)}</p>` : ''}`
                : `<p>Byt mot tom: <b>${boxTxt}</b></p>`}
            </div>
          </div>
          ${unpaid > 0 ? `<p class="dv-small">${unpaid === 1 ? '1 tidigare leverans' : unpaid + ' tidigare leveranser'} inte betalda än.</p>` : ''}
          ${nx ? `<p class="dv-small dv-next">Sedan: ${esc(nice(nx.name))}, ${esc(nice(nx.city))}</p>` : '<p class="dv-small dv-next">Sista stoppet</p>'}
        </section>
      </div>
    </div>
    <div class="dv-act">
      <button class="btn btn-lg dv-nav" data-d="prev" ${i === 0 ? 'disabled' : ''} aria-label="Föregående kund">‹</button>
      ${done ? `<button class="btn btn-lg btn-green dv-main-btn" data-d="next">Nästa kund ›</button>`
        : `<button class="btn btn-lg btn-primary dv-main-btn" data-d="done">✓ Leverans klar</button>`}
      <button class="btn btn-lg dv-nav" data-d="next" aria-label="Nästa kund">›</button>
      ${done ? '' : `<button class="btn dv-wide" data-d="skip">Hoppa över</button>`}
    </div>`;
  fit();
}

// Största textstorlek där allt får plats i rutan utan att scrolla (binärsökning, 8 steg)
function fit() {
  const m = el && el.querySelector('.dv-main'); if (!m || el.hidden) return;
  m.style.overflowY = 'hidden';
  const fits = () => m.scrollHeight <= m.clientHeight + 1 && m.scrollWidth <= m.clientWidth + 1;
  const max = Math.max(14, Math.min(24, m.clientWidth / 18, m.clientHeight / 15));
  let lo = 7, hi = max;
  m.style.fontSize = hi + 'px'; if (fits()) return;
  for (let k = 0; k < 9; k++) { const mid = (lo + hi) / 2; m.style.fontSize = mid + 'px'; if (fits()) lo = mid; else hi = mid; }
  m.style.fontSize = lo + 'px';
  m.style.overflowY = fits() ? 'hidden' : 'auto'; // nödfall: går det ändå inte, kan man scrolla
}
let rz = 0;
const refit = () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(fit); };
window.addEventListener('resize', refit);
screen.orientation?.addEventListener?.('change', () => setTimeout(fit, 250));
document.fonts?.ready.then(refit);
document.fonts?.addEventListener?.('loadingdone', refit);
