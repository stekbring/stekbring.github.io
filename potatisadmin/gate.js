// Dörren till adminsidorna: logga in, skapa adminkonto och bekräfta e-posten.
// Bara adresserna i adminEmails (koppotatis/js/config.js) behöver bekräftas, vanliga kunder märker inget.
import { onUser, isAdmin, adminEmail, signOut, sendVerify, refreshUser } from '../koppotatis/js/store.js';
import { $, esc, toast } from '../koppotatis/js/common.js';

const SENT = 'potatis_bekrafta_'; // + uid: när bekräftelsemejlet senast skickades från den här webbläsaren
const HOUR = 36e5;

// text = det som står när man inte är inloggad, page = sidans filnamn (tomt för adminstarten), open = körs när man är inne.
// ready = löfte som är klart när resten av sidans kod har laddats. Sidan visas först då.
export function adminGate({ text, page = '', open, ready = Promise.resolve() }) {
  const box = $('#gate-body');
  let opened = false, stop = null, current = null;

  onUser(show);

  async function show(u) {
    if (stop) { stop(); stop = null; }
    current = u;
    const ok = isAdmin(u);
    if (ok) { await ready; if (current !== u) return; }
    $('#gate').hidden = ok; $('#app').hidden = !ok;
    if (ok) { if (!opened) { opened = true; Promise.resolve(open()).catch(failed); } return; }
    opened = false;
    if (!u) loggedOut();
    else if (adminEmail(u)) stop = confirmMail(box, u, { back: location.href.split('#')[0], done: (now) => { stop = null; show(now); toast('E-posten är bekräftad'); } });
    else notAdmin(u);
  }

  function loggedOut() {
    const next = encodeURIComponent('../potatisadmin/' + page);
    box.innerHTML = `<p>${esc(text)}</p>
      <div class="row"><a class="btn btn-primary" href="../koppotatis/konto.html?next=${next}">Logga in</a>
      <a class="btn" href="../koppotatis/konto.html?skapa=1&next=${next}">Skapa adminkonto</a></div>
      <p class="small muted">Adminkonto går bara att skapa med en e-post som står i adminlistan.</p>`;
  }

  // Inloggad, men sidan kunde inte hämta sina uppgifter
  function failed(e) {
    console.error(e);
    const denied = String(e && e.code).includes('permission-denied');
    $('#gate').hidden = false; $('#app').hidden = true;
    box.innerHTML = `<p>${denied ? 'Databasen släpper inte in dig. Kontrollera att reglerna är publicerade i Firebase (Firestore → Regler) och att din adress står i dem.' : 'Uppgifterna kunde inte hämtas. Kontrollera uppkopplingen.'}</p>
      <div class="row"><button type="button" class="btn btn-primary" id="gate-retry">Försök igen</button><button type="button" class="btn" id="gate-out">Logga ut</button></div>`;
    $('#gate-retry').onclick = () => location.reload();
    $('#gate-out').onclick = () => signOut();
  }

  function notAdmin(u) {
    box.innerHTML = `<p>${esc(u.email)} är inte admin. Adressen måste stå i koppotatis/js/config.js och i Firestore-reglerna.</p>
      <button type="button" class="btn" id="gate-out" style="align-self:flex-start">Logga ut</button>`;
    $('#gate-out').onclick = () => signOut();
  }
}

// Rutan "Bekräfta din e-post". Används här och på konto.html direkt när adminkontot skapas.
// back = sidan som länken i mejlet leder tillbaka till, done(u) = körs när adressen är bekräftad.
// Returnerar en funktion som stänger av bevakningen.
export function confirmMail(box, u, { back, done }) {
  box.innerHTML = `<h2 style="font-size:24px">Bekräfta din e-post</h2>
    <p id="gate-info" aria-live="polite">Skickar ett mejl till <strong>${esc(u.email)}</strong>…</p>
    <p class="small muted">Sidan öppnas av sig själv när adressen är bekräftad. Kolla skräpposten om mejlet inte syns.</p>
    <div class="row"><button type="button" class="btn btn-primary" id="gate-check">Jag har bekräftat</button>
    <button type="button" class="btn" id="gate-again">Skicka mejlet igen</button>
    <button type="button" class="btn" id="gate-out">Logga ut</button></div>`;
  const info = $('#gate-info'), key = SENT + u.uid;
  let stopped = false;
  const sentText = () => { info.className = ''; info.innerHTML = `Vi har skickat ett mejl till <strong>${esc(u.email)}</strong>. Öppna länken i mejlet för att komma in.`; };
  const send = async () => {
    const b = $('#gate-again'); b.disabled = true;
    try { await sendVerify(back); try { localStorage.setItem(key, Date.now()); } catch {} sentText(); }
    catch (e) { info.className = 'error'; info.textContent = 'Mejlet kunde inte skickas. ' + e.message; }
    setTimeout(() => { b.disabled = false; }, 15000); // Firebase stoppar den som skickar för tätt
  };
  const check = async (said) => {
    const now = await refreshUser().catch(() => null);
    if (stopped) return true;
    if (now && now.verified) { stop(); done(now); return true; }
    if (said) toast('Adressen är inte bekräftad än. Öppna länken i mejlet först.', 4000);
    return false;
  };
  const timer = setInterval(() => { if (!document.hidden) check(false); }, 5000);
  const stop = () => { stopped = true; clearInterval(timer); };
  $('#gate-check').onclick = () => check(true);
  $('#gate-again').onclick = send;
  $('#gate-out').onclick = () => signOut();
  // Adressen kan ha bekräftats i en annan flik, så kolla det innan ett mejl skickas
  if (Date.now() - (+localStorage.getItem(key) || 0) <= HOUR) sentText();
  check(false).then((ok) => { if (!ok && info.isConnected && Date.now() - (+localStorage.getItem(key) || 0) > HOUR) send(); });
  return stop;
}
