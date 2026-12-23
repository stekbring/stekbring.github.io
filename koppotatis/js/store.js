// Datalager: Firebase (Auth + Firestore) eller demoläge i localStorage.
import { CONFIG } from './config.js';

export const DEMO = !CONFIG.firebase;
const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
let fbReady = null;

// Startas bara en gång, även om flera delar av sidan frågar samtidigt
function initFb() {
  if (!fbReady) fbReady = startFb().catch((e) => { fbReady = null; throw e; });
  return fbReady;
}
async function startFb() {
  const [app, auth, fs] = await Promise.all([
    import(FB + 'firebase-app.js'),
    import(FB + 'firebase-auth.js'),
    import(FB + 'firebase-firestore.js'),
  ]);
  const a = app.initializeApp(CONFIG.firebase);
  const fb = { auth, fs, A: auth.getAuth(a), D: fs.getFirestore(a) };
  fb.A.languageCode = 'sv'; // mejlet för nytt lösenord skickas på svenska
  return fb;
}

/* ───────── demo-databas ───────── */
const KEY = 'koppotatis_demo_db';
const takenErr = () => Object.assign(new Error('Det finns redan ett konto med den e-posten. Logga in i stället, eller tryck Glömt lösenordet? på inloggningssidan.'), { taken: true });
function ddb() {
  try { return JSON.parse(localStorage.getItem(KEY)) || { accounts: {}, subs: {}, users: {}, settings: null, me: null }; }
  catch { return { accounts: {}, subs: {}, users: {}, settings: null, me: null }; }
}
function dsave(d) { localStorage.setItem(KEY, JSON.stringify(d)); }
const listeners = new Set();
function demoUser() { const d = ddb(); return d.me ? d.accounts[d.me] || null : null; }
function emit() { const u = demoUser(); listeners.forEach((cb) => cb(u)); }
const clone = (o) => JSON.parse(JSON.stringify(o));

/* ───────── konto ───────── */
export async function onUser(cb) {
  if (DEMO) { listeners.add(cb); cb(demoUser()); return () => listeners.delete(cb); }
  const { auth, A } = await initFb();
  return auth.onAuthStateChanged(A, (u) => cb(u ? { uid: u.uid, email: u.email, name: u.displayName || '', verified: u.emailVerified } : null));
}

export async function signUp(name, email, pw) {
  email = email.trim().toLowerCase();
  if (DEMO) {
    const d = ddb();
    if (d.accounts[email]) throw takenErr();
    if (pw.length < 6) throw new Error('Lösenordet måste vara minst 6 tecken.');
    d.accounts[email] = { uid: 'demo-' + Date.now().toString(36), email, name, pw };
    d.me = email; dsave(d); emit(); return d.accounts[email];
  }
  const { auth, A } = await initFb();
  try {
    const c = await auth.createUserWithEmailAndPassword(A, email, pw);
    await auth.updateProfile(c.user, { displayName: name });
    return { uid: c.user.uid, email, name };
  } catch (e) { throw String(e && e.code).includes('email-already-in-use') ? takenErr() : new Error(fbErr(e)); }
}

export async function signIn(email, pw) {
  email = email.trim().toLowerCase();
  if (DEMO) {
    const d = ddb(); const a = d.accounts[email];
    if (!a || a.pw !== pw) throw new Error('Fel e-post eller lösenord.');
    d.me = email; dsave(d); emit(); return a;
  }
  const { auth, A } = await initFb();
  try { await auth.signInWithEmailAndPassword(A, email, pw); } catch (e) { throw new Error(fbErr(e)); }
}

export async function resetPassword(email) {
  if (DEMO) throw new Error('I demoläget finns ingen återställning – skapa ett nytt testkonto.');
  const { auth, A } = await initFb();
  if (!email.trim()) throw new Error('Skriv din e-post först.');
  try { await auth.sendPasswordResetEmail(A, email.trim()); } catch (e) { throw new Error(fbErr(e)); }
}

// Bekräftelsemejl till den som är inloggad (används för adminkonton). back = sidan man kommer tillbaka till.
export async function sendVerify(back) {
  if (DEMO) return;
  const { auth, A } = await initFb();
  try { await auth.sendEmailVerification(A.currentUser, back ? { url: back } : undefined); } catch (e) { throw new Error(fbErr(e)); }
}
// Hämtar kontot på nytt, t.ex. för att se om e-posten har bekräftats. Reglerna läser det ur inloggningsbeviset, så det förnyas också.
export async function refreshUser() {
  if (DEMO) return demoUser();
  const { auth, A } = await initFb(), u = A.currentUser;
  if (!u) return null;
  await auth.reload(u);
  if (u.emailVerified) await auth.getIdToken(u, true);
  return { uid: u.uid, email: u.email, name: u.displayName || '', verified: u.emailVerified };
}

export async function signOut() {
  if (DEMO) { const d = ddb(); d.me = null; dsave(d); emit(); return; }
  const { auth, A } = await initFb();
  await auth.signOut(A);
}

export function isAdmin(user) {
  if (!user) return false;
  if (DEMO) return true; // i demoläget får alla testa adminsidan
  return adminEmail(user) && !!user.verified; // reglerna i Firestore kräver också bekräftad e-post
}
// Står adressen i adminlistan? (Den kan ändå sakna bekräftelse.)
export const adminEmail = (user) => !!user && CONFIG.adminEmails.map((e) => e.toLowerCase()).includes((user.email || '').toLowerCase());

function fbErr(e) {
  const c = e && e.code || '';
  if (c.includes('invalid-email')) return 'E-postadressen ser inte rätt ut.';
  if (c.includes('weak-password')) return 'Lösenordet måste vara minst 6 tecken.';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return 'Fel e-post eller lösenord.';
  if (c.includes('too-many-requests')) return 'För många försök – vänta en stund.';
  return 'Något gick fel (' + (c || e.message) + ').';
}

/* ───────── inställningar ───────── */
// Inställningar sparade innan det fanns en leveransmitt: nya ringar (max 4 mil) och leveransmitt från config.
// Gäller tills inställningarna sparas i admin nästa gång.
function migrate(def, saved) {
  if (saved && Object.keys(saved).length && !saved.center) { saved = Object.assign({}, saved); delete saved.rings; delete saved.maxKm; delete saved.roadZones; }
  return Object.assign(def, saved);
}
export async function getSettings() {
  const def = clone(CONFIG.defaults);
  if (DEMO) return migrate(def, ddb().settings || {});
  const { fs, D } = await initFb();
  try { const s = await fs.getDoc(fs.doc(D, 'settings', 'main')); return migrate(def, s.exists() ? s.data() : {}); }
  catch { return def; }
}
export async function saveSettings(s) {
  if (DEMO) { const d = ddb(); d.settings = s; dsave(d); return; }
  const { fs, D } = await initFb();
  await fs.setDoc(fs.doc(D, 'settings', 'main'), s);
}

/* ───────── prenumerationer ───────── */
// Skriver bara de fält som skickas med, men byter ut varje fält helt. (Med merge: true slås t.ex.
// sorterna ihop, så att en bortvald sort ligger kvar.)
const writeFields = (fs, ref, data) => fs.setDoc(ref, data, { mergeFields: Object.keys(data) });
export async function getSub(uid) {
  if (DEMO) return ddb().subs[uid] || null;
  const { fs, D } = await initFb();
  const s = await fs.getDoc(fs.doc(D, 'subscriptions', uid));
  return s.exists() ? s.data() : null;
}
// Kunden sparar sin prenumeration (stats/history/pant-fält rörs inte här)
export async function saveSub(uid, data) {
  const clean = Object.assign({}, data);
  ['stats', 'history', 'depositRefunded', 'custNo'].forEach((k) => delete clean[k]);
  clean.updatedAt = new Date().toISOString();
  if (DEMO) { const d = ddb(); d.subs[uid] = Object.assign({ stats: { deliveredKg: 0, deliveries: 0 }, history: [] }, d.subs[uid] || {}, clean, { uid }); dsave(d); return; }
  const { fs, D } = await initFb();
  await writeFields(fs, fs.doc(D, 'subscriptions', uid), Object.assign(clean, { uid }));
  if (['kg', 'varieties', 'status'].some((k) => k in clean)) await mirrorDemand(uid).catch(() => {});
}
// Admin: alla prenumerationer
export async function listSubs() {
  if (DEMO) return Object.values(ddb().subs);
  const { fs, D } = await initFb();
  const q = await fs.getDocs(fs.collection(D, 'subscriptions'));
  return q.docs.map((x) => x.data());
}
// Admin: ändra valfria fält
export async function adminUpdateSub(uid, patch) {
  if (DEMO) { const d = ddb(); d.subs[uid] = Object.assign(d.subs[uid] || {}, patch); dsave(d); return; }
  const { fs, D } = await initFb();
  await writeFields(fs, fs.doc(D, 'subscriptions', uid), patch);
  if (['kg', 'varieties', 'status'].some((k) => k in patch)) await mirrorDemand(uid).catch(() => {});
}
export async function adminDeleteSub(uid) {
  if (DEMO) { const d = ddb(); delete d.subs[uid]; dsave(d); return; }
  const { fs, D } = await initFb();
  await fs.deleteDoc(fs.doc(D, 'subscriptions', uid));
  await fs.deleteDoc(fs.doc(D, 'demand', uid)).catch(() => {});
}

/* ───────── lager och behov ─────────
   stock/main: { kg: { sort: kg }, updatedAt } – alla får läsa, bara admin ändrar.
   stock/log: { entries: [{ at, type, sort, kg, after, note }] } – bara admin.
   demand/{uid}: { kg, v, a, at } – kopia av kundens mängd och sorter (inga namn eller adresser),
   så att butiken kan räkna ut vad som är ledigt. I demoläget räknas det direkt från prenumerationerna. */
const demandDoc = (x) => {
  const v = {}; Object.entries(x.varieties || {}).forEach(([k, n]) => { if (+n > 0) v[k] = +n; });
  return { kg: +x.kg || 0, v, a: (x.status || 'aktiv') === 'aktiv', at: new Date().toISOString() };
};
async function mirrorDemand(uid) {
  const { fs, D } = await initFb();
  const s = await fs.getDoc(fs.doc(D, 'subscriptions', uid));
  if (!s.exists()) { await fs.deleteDoc(fs.doc(D, 'demand', uid)); return; }
  await fs.setDoc(fs.doc(D, 'demand', uid), demandDoc(s.data()));
}
export async function listDemand() {
  if (DEMO) return Object.values(ddb().subs).map((x) => Object.assign({ uid: x.uid }, demandDoc(x)));
  const { fs, D } = await initFb();
  const q = await fs.getDocs(fs.collection(D, 'demand'));
  return q.docs.map((x) => Object.assign({ uid: x.id }, x.data()));
}
// Admin: ser till att kopiorna stämmer med prenumerationerna (t.ex. efter att kopplingen till Firebase gjorts)
export async function syncAllDemand(subs) {
  if (DEMO) return 0;
  const { fs, D } = await initFb();
  const have = Object.fromEntries((await listDemand()).map((d) => [d.uid, d]));
  let n = 0;
  for (const x of subs) {
    const want = demandDoc(x), cur = have[x.uid];
    if (!cur || cur.kg !== want.kg || cur.a !== want.a || JSON.stringify(Object.entries(cur.v || {}).sort()) !== JSON.stringify(Object.entries(want.v).sort())) { await fs.setDoc(fs.doc(D, 'demand', x.uid), want); n++; }
    delete have[x.uid];
  }
  for (const uid of Object.keys(have)) { await fs.deleteDoc(fs.doc(D, 'demand', uid)); n++; }
  return n;
}
export async function getStock() {
  if (DEMO) return clone(ddb().stock || { kg: {} });
  const { fs, D } = await initFb();
  try { const s = await fs.getDoc(fs.doc(D, 'stock', 'main')); return s.exists() ? Object.assign({ kg: {} }, s.data()) : { kg: {} }; }
  catch { return { kg: {} }; }
}
export async function saveStock(stock) {
  const doc = { kg: stock.kg || {}, updatedAt: new Date().toISOString() };
  if (DEMO) { const d = ddb(); d.stock = doc; dsave(d); return doc; }
  const { fs, D } = await initFb();
  await fs.setDoc(fs.doc(D, 'stock', 'main'), doc);
  return doc;
}
export async function getStockLog() {
  if (DEMO) return clone(ddb().stockLog || []);
  const { fs, D } = await initFb();
  const s = await fs.getDoc(fs.doc(D, 'stock', 'log'));
  return s.exists() ? s.data().entries || [] : [];
}
// Lägger till rader i loggen (nyast först, högst 400 rader sparas)
export async function addStockLog(rows) {
  const list = [...rows, ...(await getStockLog())].slice(0, 400);
  if (DEMO) { const d = ddb(); d.stockLog = list; dsave(d); return list; }
  const { fs, D } = await initFb();
  await fs.setDoc(fs.doc(D, 'stock', 'log'), { entries: list });
  return list;
}

/* ───────── kölista ─────────
   waitlist/{id}: { name, email, phone, postnr, kg, v, uid, at, contacted }
   Vem som helst kan ställa sig i kö. Bara admin kan läsa och ta bort. */
export async function addQueue(e) {
  const doc = { name: String(e.name || '').slice(0, 80), email: String(e.email || '').slice(0, 120), phone: String(e.phone || '').slice(0, 30), postnr: String(e.postnr || '').slice(0, 5),
    kg: +e.kg || 0, v: e.v || {}, uid: e.uid || '', at: new Date().toISOString(), contacted: '' };
  if (DEMO) { const d = ddb(); d.waitlist = d.waitlist || {}; d.waitlist['q-' + Date.now().toString(36)] = doc; dsave(d); return; }
  const { fs, D } = await initFb();
  await fs.addDoc(fs.collection(D, 'waitlist'), doc);
}
export async function listQueue() {
  if (DEMO) return Object.entries(ddb().waitlist || {}).map(([id, v]) => Object.assign({ id }, v)).sort((a, b) => a.at.localeCompare(b.at));
  const { fs, D } = await initFb();
  const q = await fs.getDocs(fs.collection(D, 'waitlist'));
  return q.docs.map((x) => Object.assign({ id: x.id }, x.data())).sort((a, b) => (a.at || '').localeCompare(b.at || ''));
}
export async function updateQueue(id, patch) {
  if (DEMO) { const d = ddb(); if (d.waitlist && d.waitlist[id]) Object.assign(d.waitlist[id], patch); dsave(d); return; }
  const { fs, D } = await initFb();
  await fs.setDoc(fs.doc(D, 'waitlist', id), patch, { merge: true });
}
export async function deleteQueue(id) {
  if (DEMO) { const d = ddb(); if (d.waitlist) delete d.waitlist[id]; dsave(d); return; }
  const { fs, D } = await initFb();
  await fs.deleteDoc(fs.doc(D, 'waitlist', id));
}

/* ───────── samfrakt ─────────
   coGroups/{kod}: { m: { uid: { n: förnamn, p: 'lat,lng' (avrundat), a: aktiv, at } }, createdAt }
   Koden är dokument-id. Kunden kan bara lägga till, ändra eller ta bort sig själv. */
export async function getCoGroup(gid) {
  if (!gid) return null;
  if (DEMO) { const g = (ddb().coGroups || {})[gid]; return g ? Object.assign({ id: gid }, clone(g)) : null; }
  const { fs, D } = await initFb();
  const s = await fs.getDoc(fs.doc(D, 'coGroups', gid));
  return s.exists() ? Object.assign({ id: gid }, s.data()) : null;
}
export async function createCoGroup(gid, uid, entry) {
  const doc = { m: { [uid]: entry }, createdAt: new Date().toISOString() };
  if (DEMO) { const d = ddb(); d.coGroups = d.coGroups || {}; if (d.coGroups[gid]) throw new Error('Koden finns redan'); d.coGroups[gid] = doc; dsave(d); return; }
  const { fs, D } = await initFb();
  await fs.setDoc(fs.doc(D, 'coGroups', gid), doc);
}
// Lägg till eller uppdatera en medlem (entry = null tar bort medlemmen)
export async function setCoMember(gid, uid, entry) {
  if (DEMO) {
    const d = ddb(), g = (d.coGroups || {})[gid];
    if (!g) throw new Error('Koden finns inte.');
    if (entry) g.m[uid] = entry; else delete g.m[uid];
    if (!Object.keys(g.m).length) delete d.coGroups[gid];
    dsave(d); return;
  }
  const { fs, D } = await initFb();
  const ref = fs.doc(D, 'coGroups', gid);
  if (entry) { await fs.updateDoc(ref, { ['m.' + uid]: entry }); return; }
  const s = await fs.getDoc(ref);
  if (!s.exists()) return;
  const keys = Object.keys(s.data().m || {});
  if (keys.length <= 1 && keys.includes(uid)) await fs.deleteDoc(ref);
  else await fs.updateDoc(ref, { ['m.' + uid]: fs.deleteField() });
}
// Lägger in flera medlemmar på en gång efter ett förslag där båda sagt ja (invId krävs av reglerna)
export async function addCoMembers(gid, entries, invId) {
  if (DEMO) {
    const d = ddb(); d.coGroups = d.coGroups || {};
    const g = d.coGroups[gid] || (d.coGroups[gid] = { m: {}, createdAt: new Date().toISOString() });
    Object.assign(g.m, entries); g.lastInv = invId; dsave(d); return;
  }
  const { fs, D } = await initFb();
  const ref = fs.doc(D, 'coGroups', gid), s = await fs.getDoc(ref);
  if (!s.exists()) { await fs.setDoc(ref, { m: entries, createdAt: new Date().toISOString(), lastInv: invId }); return; }
  const patch = { lastInv: invId };
  Object.entries(entries).forEach(([u, e]) => { patch['m.' + u] = e; });
  await fs.updateDoc(ref, patch);
}
// Admin
export async function listCoGroups() {
  if (DEMO) return Object.entries(ddb().coGroups || {}).map(([id, g]) => Object.assign({ id }, g));
  const { fs, D } = await initFb();
  const q = await fs.getDocs(fs.collection(D, 'coGroups'));
  return q.docs.map((x) => Object.assign({ id: x.id }, x.data()));
}
export async function adminDeleteCoGroup(gid) {
  if (DEMO) { const d = ddb(); if (d.coGroups) delete d.coGroups[gid]; dsave(d); return; }
  const { fs, D } = await initFb();
  await fs.deleteDoc(fs.doc(D, 'coGroups', gid));
}

/* Samfraktsförslag: coInvites/{id}: { uids: [a, b], target: kod, km, road, by, createdAt,
   acc: { uid: true }, info: { uid: { n, st } }, declined: uid | '', mailed: {…}, doneAt }
   Admin skapar förslag. Kunden kan bara svara för sig själv. Förnamn och gata skrivs in
   först när kunden godkänner. */
export async function listMyInvites(uid) {
  if (DEMO) return Object.entries(ddb().coInvites || {}).map(([id, v]) => Object.assign({ id }, clone(v))).filter((v) => v.uids.includes(uid));
  const { fs, D } = await initFb();
  const q = await fs.getDocs(fs.query(fs.collection(D, 'coInvites'), fs.where('uids', 'array-contains', uid)));
  return q.docs.map((x) => Object.assign({ id: x.id }, x.data()));
}
// Kunden svarar: accept = true/false, info = { n, st } (bara vid ja)
export async function answerInvite(id, uid, accept, info) {
  if (DEMO) {
    const d = ddb(), v = (d.coInvites || {})[id]; if (!v) throw new Error('Förslaget finns inte längre.');
    if (accept) { v.acc[uid] = true; v.info[uid] = info; } else { v.declined = uid; delete v.acc[uid]; delete v.info[uid]; }
    dsave(d); return;
  }
  const { fs, D } = await initFb();
  const ref = fs.doc(D, 'coInvites', id);
  if (accept) await fs.updateDoc(ref, { ['acc.' + uid]: true, ['info.' + uid]: info });
  else await fs.updateDoc(ref, { declined: uid, ['acc.' + uid]: fs.deleteField(), ['info.' + uid]: fs.deleteField() });
}
// Admin
export async function listInvites() {
  if (DEMO) return Object.entries(ddb().coInvites || {}).map(([id, v]) => Object.assign({ id }, clone(v)));
  const { fs, D } = await initFb();
  const q = await fs.getDocs(fs.collection(D, 'coInvites'));
  return q.docs.map((x) => Object.assign({ id: x.id }, x.data()));
}
export async function createInvite(v) {
  const doc = Object.assign({ acc: {}, info: {}, declined: '', mailed: {}, createdAt: new Date().toISOString() }, v);
  if (DEMO) { const d = ddb(); d.coInvites = d.coInvites || {}; const id = 'inv-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); d.coInvites[id] = doc; dsave(d); return Object.assign({ id }, doc); }
  const { fs, D } = await initFb();
  const r = await fs.addDoc(fs.collection(D, 'coInvites'), doc);
  return Object.assign({ id: r.id }, doc);
}
export async function adminUpdateInvite(id, patch) {
  if (DEMO) { const d = ddb(); if (d.coInvites && d.coInvites[id]) Object.assign(d.coInvites[id], patch); dsave(d); return; }
  const { fs, D } = await initFb();
  await fs.setDoc(fs.doc(D, 'coInvites', id), patch, { merge: true });
}
export async function deleteInvite(id) {
  if (DEMO) { const d = ddb(); if (d.coInvites) delete d.coInvites[id]; dsave(d); return; }
  const { fs, D } = await initFb();
  await fs.deleteDoc(fs.doc(D, 'coInvites', id));
}

/* ───────── användardata (egen receptbok) ───────── */
export async function getUserDoc(uid) {
  if (DEMO) return ddb().users[uid] || { recipes: {} };
  const { fs, D } = await initFb();
  const s = await fs.getDoc(fs.doc(D, 'users', uid));
  return s.exists() ? Object.assign({ recipes: {} }, s.data()) : { recipes: {} };
}
export async function saveUserDoc(uid, data) {
  if (DEMO) { const d = ddb(); d.users[uid] = data; dsave(d); return; }
  const { fs, D } = await initFb();
  await fs.setDoc(fs.doc(D, 'users', uid), data);
}

/* ───────── adminanteckningar ───────── */
// adminNotes/{uid}: Olles egna anteckningar om en kund. Bara admin kan läsa och skriva (kunden ser dem inte).
export async function listAdminNotes() {
  if (DEMO) return Object.assign({}, ddb().adminNotes || {});
  const { fs, D } = await initFb();
  const q = await fs.getDocs(fs.collection(D, 'adminNotes'));
  return Object.fromEntries(q.docs.map((x) => [x.id, x.data()]));
}
export async function saveAdminNote(uid, text) {
  const doc = { text: String(text || '').slice(0, 5000), updatedAt: new Date().toISOString() };
  if (DEMO) { const d = ddb(); d.adminNotes = d.adminNotes || {}; if (doc.text) d.adminNotes[uid] = doc; else delete d.adminNotes[uid]; dsave(d); return doc; }
  const { fs, D } = await initFb();
  if (doc.text) await fs.setDoc(fs.doc(D, 'adminNotes', uid), doc);
  else await fs.deleteDoc(fs.doc(D, 'adminNotes', uid));
  return doc;
}

/* ───────── recensioner ───────── */
// reviews/{uid}: en recension av prenumerationen per kund.
// recipeReviews/{receptId}__{uid}: en recension per recept och konto.
const rrId = (recipeId, uid) => recipeId + '__' + uid;
const sortNew = (a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '');

export async function listReviews() {
  if (DEMO) return Object.values(ddb().reviews || {}).sort(sortNew);
  const { fs, D } = await initFb();
  const q = await fs.getDocs(fs.collection(D, 'reviews'));
  return q.docs.map((x) => x.data()).sort(sortNew);
}
export async function saveReview(uid, r) {
  const now = new Date().toISOString();
  const doc = { uid, firstName: r.firstName, stars: r.stars, text: r.text || '', months: r.months, createdAt: r.createdAt || now, updatedAt: now };
  if (DEMO) { const d = ddb(); d.reviews = d.reviews || {}; d.reviews[uid] = doc; dsave(d); return doc; }
  const { fs, D } = await initFb();
  await fs.setDoc(fs.doc(D, 'reviews', uid), doc);
  return doc;
}
export async function deleteReview(uid) {
  if (DEMO) { const d = ddb(); if (d.reviews) delete d.reviews[uid]; dsave(d); return; }
  const { fs, D } = await initFb();
  await fs.deleteDoc(fs.doc(D, 'reviews', uid));
}

export async function listRecipeReviews() {
  if (DEMO) return Object.values(ddb().recipeReviews || {}).sort(sortNew);
  const { fs, D } = await initFb();
  const q = await fs.getDocs(fs.collection(D, 'recipeReviews'));
  return q.docs.map((x) => x.data()).sort(sortNew);
}
export async function saveRecipeReview(recipeId, uid, r) {
  const now = new Date().toISOString();
  const doc = { recipeId, uid, firstName: r.firstName, stars: r.stars, text: r.text || '', createdAt: r.createdAt || now, updatedAt: now };
  if (DEMO) { const d = ddb(); d.recipeReviews = d.recipeReviews || {}; d.recipeReviews[rrId(recipeId, uid)] = doc; dsave(d); return doc; }
  const { fs, D } = await initFb();
  await fs.setDoc(fs.doc(D, 'recipeReviews', rrId(recipeId, uid)), doc);
  return doc;
}
export async function deleteRecipeReview(recipeId, uid) {
  if (DEMO) { const d = ddb(); if (d.recipeReviews) delete d.recipeReviews[rrId(recipeId, uid)]; dsave(d); return; }
  const { fs, D } = await initFb();
  await fs.deleteDoc(fs.doc(D, 'recipeReviews', rrId(recipeId, uid)));
}

/* ───────── demo: testkunder ───────── */
export function demoSeed(settings) { // 16 + 2 grannar
  if (!DEMO) return;
  const d = ddb();
  const o = settings.center || settings.origin;
  const orter = ['Lenhovda', 'Alstermo', 'Fröseke', 'Älghult', 'Norrhult', 'Klavreström', 'Nybro', 'Växjö', 'Vetlanda', 'Lessebo', 'Emmaboda', 'Kosta', 'Hultsfred', 'Eriksmåla', 'Braås', 'Rydaholm'];
  const sizes = ['sma', 'ingen', 'stora'];
  const pays = ['kort', 'kort', 'swish', 'swish', 'autogiro'];
  let custNo = Math.max(100, ...Object.values(d.subs).map((x) => +x.custNo || 0));
  const boxFor = (kg) => { const b = [...settings.boxes].sort((a, c) => a.maxKg - c.maxKg); const out = []; let r = kg; const big = b[b.length - 1]; while (r > big.maxKg + 1e-9) { out.push(big.name); r -= big.maxKg; } out.push((b.find((x) => x.maxKg >= r - 1e-9) || big).name); const c = {}; out.forEach((n) => { c[n] = (c[n] || 0) + 1; }); return Object.entries(c).map(([n, k]) => (k > 1 ? k + ' × ' : '') + n).join(' + '); };
  const shipFor = (km) => ([...settings.rings].sort((a, b) => a.toKm - b.toKm).find((r) => km <= r.toKm) || settings.rings[settings.rings.length - 1]).price;
  // Påhittad leveranshistorik med ordernummer, så att Orderregistret har något att visa. Senaste leveransen är ibland obetald.
  const fakeHistory = (x, n, km, unpaidLast) => Array.from({ length: n }, (_, k) => {
    const dt = new Date(); dt.setMonth(dt.getMonth() - (n - k), 2); dt.setHours(9 + (k % 6), 15 + k * 7 % 40, 0, 0);
    const m = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
    return { date: dt.toISOString(), kg: x.kg, order: m.slice(2, 4) + m.slice(5, 7) + '-' + x.custNo, paid: !(unpaidLast && k === n - 1), sorts: x.varieties, size: x.size, boxes: boxFor(x.kg),
      kr: Math.round(x.kg * settings.pricePerKg), ship: shipFor(km), pay: x.payment, first: k === 0, pant: k === 0 ? x.deposit : 0, co: '', coN: 1, via: 'demo',
      addr: x.street + ', ' + x.postnr + ' ' + x.city, round: 1 + (x.custNo % 2), stop: 1 + (x.custNo * 3 + k) % 8, rounds: 2 };
  });
  for (let i = 0; i < 16; i++) {
    const ang = Math.random() * Math.PI * 2, km = 2 + Math.random() * ((settings.maxKm || 40) * 0.85);
    const lat = o.lat + (km / 111) * Math.sin(ang), lng = o.lng + (km / (111 * Math.cos(o.lat * Math.PI / 180))) * Math.cos(ang);
    const uid = 'test-' + i;
    const kg = [2.5, 5, 7.5, 10, 12.5, 15, 20][Math.floor(Math.random() * 7)];
    const n = Math.floor(Math.random() * 6);
    d.subs[uid] = {
      uid, name: 'Testkund ' + (i + 1), email: 'testkund' + (i + 1) + '@exempel.se', phone: '070-000 00 ' + String(i).padStart(2, '0'),
      street: 'Testvägen ' + (i + 1), postnr: '360 ' + String(10 + i), city: orter[i % orter.length], lat, lng,
      boxPlace: ['Vid garaget', 'På trappan', 'Vid brevlådan', 'I förrådet, olåst'][i % 4],
      driverNote: ['', 'Portkod 1234', '', 'Lös hund, stäng grinden', '', ''][i % 6],
      kg, size: sizes[i % 3], varieties: [{}, { kingedward: kg }, { rocket: kg }, { kingedward: Math.ceil(kg) / 2, queenanne: kg - Math.ceil(kg) / 2 }, { asterix: kg }, { queenanne: kg }][i % 6], payment: pays[i % 5], remind: i % 3 !== 0, remindSms: i % 2 === 0, status: i === 5 ? 'pausad' : 'aktiv', skip: [],
      createdAt: new Date(Date.now() - (n + 1) * 30 * 864e5).toISOString(),
      stats: { deliveredKg: kg * n, deliveries: n, paidDeliveries: n, firstDeliveryMs: n ? Date.now() - n * 30 * 864e5 : null }, history: [],
      custNo: ++custNo, km: Math.round(km * 10) / 10,
    };
    const x = d.subs[uid], unpaid = n > 0 && i % 4 === 1;
    x.deposit = [...settings.boxes].sort((a, c) => a.maxKg - c.maxKg).find((b) => b.maxKg >= kg)?.price ?? 199;
    x.history = fakeHistory(x, n, km, unpaid);
    if (n) { x.lastDelivery = x.history[n - 1].date; x.stats.paidDeliveries = n - (unpaid ? 1 : 0); }
  }
  // Två grannar nära Testkund 1 som delar frakt med varandra (grupp GRANNE)
  const t0 = d.subs['test-0'], gm = {};
  [0, 16, 17].forEach((i, j) => {
    const uid = 'test-' + i;
    if (i) {
      d.subs[uid] = Object.assign(clone(t0), {
        uid, name: 'Testkund ' + (i + 1), email: 'testkund' + (i + 1) + '@exempel.se', phone: '070-000 00 ' + i, street: 'Testvägen ' + (i + 1),
        lat: t0.lat + 0.006 * j, lng: t0.lng + 0.008 * j, kg: 5, stats: { deliveredKg: 0, deliveries: 0, paidDeliveries: 0, firstDeliveryMs: null }, history: [], lastDelivery: null,
        custNo: ++custNo,
      });
    }
    const x = d.subs[uid];
    x.coGroup = 'GRANNE';
    gm[uid] = { n: 'Testkund', p: x.lat.toFixed(3) + ',' + x.lng.toFixed(3), a: true, at: new Date().toISOString() };
  });
  d.coGroups = Object.assign(d.coGroups || {}, { GRANNE: { m: gm, createdAt: new Date().toISOString() } });
  // Några påhittade recensioner
  const texts = ['Bra potatis och smidigt med lådan.', '', 'Jämn kvalitet varje månad.', 'Lite för stora för min smak, men goda.', ''];
  const rIds = ['ugnspommes', 'mos', 'hasselback', 'gratang', 'raggmunk', 'chips'];
  d.reviews = d.reviews || {}; d.recipeReviews = d.recipeReviews || {};
  Object.values(d.subs).filter((x) => x.uid.startsWith('test-') && x.stats.paidDeliveries).slice(0, 6).forEach((x, i) => {
    const at = new Date(Date.now() - i * 5 * 864e5).toISOString();
    d.reviews[x.uid] = { uid: x.uid, firstName: 'Testkund', stars: [5, 4, 5, 3, 4, 5][i], text: texts[i % texts.length], months: x.stats.paidDeliveries, createdAt: at, updatedAt: at };
    rIds.slice(0, 6 - i).forEach((rid, j) => {
      d.recipeReviews[rid + '__' + x.uid] = { recipeId: rid, uid: x.uid, firstName: 'Testkund', stars: [5, 4, 3, 5, 4][(i + j) % 5], text: j === 0 ? 'Blev riktigt bra.' : '', createdAt: at, updatedAt: at };
    });
  });
  // Påhittat lager och en person i kö, så att fliken Lager har något att visa
  if (!d.stock || !Object.keys(d.stock.kg || {}).length) {
    d.stock = { kg: { kingedward: 420, queenanne: 260, asterix: 180, rocket: 45 }, updatedAt: new Date().toISOString() };
    d.stockLog = [{ at: new Date().toISOString(), type: 'inv', sort: 'kingedward', kg: 420, after: 420, note: 'Demo: inräknat lager' },
      { at: new Date().toISOString(), type: 'inv', sort: 'queenanne', kg: 260, after: 260, note: 'Demo' }, { at: new Date().toISOString(), type: 'inv', sort: 'asterix', kg: 180, after: 180, note: 'Demo' },
      { at: new Date().toISOString(), type: 'inv', sort: 'rocket', kg: 45, after: 45, note: 'Demo' }];
  }
  d.waitlist = d.waitlist || {};
  if (!Object.keys(d.waitlist).length) d.waitlist['q-demo'] = { name: 'Kö Kundsson', email: 'ko@exempel.se', phone: '', postnr: '36030', kg: 5, v: { rocket: 5 }, uid: '', at: new Date().toISOString(), contacted: '' };
  dsave(d);
}
export function demoReset() { localStorage.removeItem(KEY); emit(); }
