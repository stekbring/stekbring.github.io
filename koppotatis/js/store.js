// Datalager: Firebase (Auth + Firestore) eller demoläge i localStorage.
import { CONFIG } from './config.js';

export const DEMO = !CONFIG.firebase;
const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
let fb = null;

async function initFb() {
  if (fb) return fb;
  const [app, auth, fs] = await Promise.all([
    import(FB + 'firebase-app.js'),
    import(FB + 'firebase-auth.js'),
    import(FB + 'firebase-firestore.js'),
  ]);
  const a = app.initializeApp(CONFIG.firebase);
  fb = { auth, fs, A: auth.getAuth(a), D: fs.getFirestore(a) };
  return fb;
}

/* ───────── demo-databas ───────── */
const KEY = 'koppotatis_demo_db';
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
  return auth.onAuthStateChanged(A, (u) => cb(u ? { uid: u.uid, email: u.email, name: u.displayName || '' } : null));
}

export async function signUp(name, email, pw) {
  email = email.trim().toLowerCase();
  if (DEMO) {
    const d = ddb();
    if (d.accounts[email]) throw new Error('Det finns redan ett konto med den e-posten.');
    if (pw.length < 6) throw new Error('Lösenordet måste vara minst 6 tecken.');
    d.accounts[email] = { uid: 'demo-' + Date.now().toString(36), email, name, pw };
    d.me = email; dsave(d); emit(); return d.accounts[email];
  }
  const { auth, A } = await initFb();
  try {
    const c = await auth.createUserWithEmailAndPassword(A, email, pw);
    await auth.updateProfile(c.user, { displayName: name });
    return { uid: c.user.uid, email, name };
  } catch (e) { throw new Error(fbErr(e)); }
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
  await auth.sendPasswordResetEmail(A, email.trim());
}

export async function signOut() {
  if (DEMO) { const d = ddb(); d.me = null; dsave(d); emit(); return; }
  const { auth, A } = await initFb();
  await auth.signOut(A);
}

export function isAdmin(user) {
  if (!user) return false;
  if (DEMO) return true; // i demoläget får alla testa adminsidan
  return CONFIG.adminEmails.map((e) => e.toLowerCase()).includes((user.email || '').toLowerCase());
}

function fbErr(e) {
  const c = e && e.code || '';
  if (c.includes('email-already-in-use')) return 'Det finns redan ett konto med den e-posten.';
  if (c.includes('invalid-email')) return 'E-postadressen ser inte rätt ut.';
  if (c.includes('weak-password')) return 'Lösenordet måste vara minst 6 tecken.';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return 'Fel e-post eller lösenord.';
  if (c.includes('too-many-requests')) return 'För många försök – vänta en stund.';
  return 'Något gick fel (' + (c || e.message) + ').';
}

/* ───────── inställningar ───────── */
export async function getSettings() {
  const def = clone(CONFIG.defaults);
  if (DEMO) return Object.assign(def, ddb().settings || {});
  const { fs, D } = await initFb();
  try { const s = await fs.getDoc(fs.doc(D, 'settings', 'main')); return Object.assign(def, s.exists() ? s.data() : {}); }
  catch { return def; }
}
export async function saveSettings(s) {
  if (DEMO) { const d = ddb(); d.settings = s; dsave(d); return; }
  const { fs, D } = await initFb();
  await fs.setDoc(fs.doc(D, 'settings', 'main'), s);
}

/* ───────── prenumerationer ───────── */
export async function getSub(uid) {
  if (DEMO) return ddb().subs[uid] || null;
  const { fs, D } = await initFb();
  const s = await fs.getDoc(fs.doc(D, 'subscriptions', uid));
  return s.exists() ? s.data() : null;
}
// Kunden sparar sin prenumeration (stats/history/pant-fält rörs inte här)
export async function saveSub(uid, data) {
  const clean = Object.assign({}, data);
  ['stats', 'history', 'depositRefunded'].forEach((k) => delete clean[k]);
  clean.updatedAt = new Date().toISOString();
  if (DEMO) { const d = ddb(); d.subs[uid] = Object.assign({ stats: { deliveredKg: 0, deliveries: 0 }, history: [] }, d.subs[uid] || {}, clean, { uid }); dsave(d); return; }
  const { fs, D } = await initFb();
  await fs.setDoc(fs.doc(D, 'subscriptions', uid), Object.assign(clean, { uid }), { merge: true });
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
  await fs.setDoc(fs.doc(D, 'subscriptions', uid), patch, { merge: true });
}
export async function adminDeleteSub(uid) {
  if (DEMO) { const d = ddb(); delete d.subs[uid]; dsave(d); return; }
  const { fs, D } = await initFb();
  await fs.deleteDoc(fs.doc(D, 'subscriptions', uid));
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

/* ───────── demo: testkunder ───────── */
export function demoSeed(settings) {
  if (!DEMO) return;
  const d = ddb();
  const o = settings.origin;
  const orter = ['Lenhovda', 'Alstermo', 'Fröseke', 'Älghult', 'Norrhult', 'Klavreström', 'Nybro', 'Växjö', 'Vetlanda', 'Lessebo', 'Emmaboda', 'Kosta', 'Hultsfred', 'Eriksmåla', 'Braås', 'Rydaholm'];
  const sizes = ['sma', 'ingen', 'stora'];
  const pays = ['kort', 'kort', 'swish', 'swish', 'autogiro'];
  for (let i = 0; i < 16; i++) {
    const ang = Math.random() * Math.PI * 2, km = 4 + Math.random() * 85;
    const lat = o.lat + (km / 111) * Math.sin(ang), lng = o.lng + (km / (111 * Math.cos(o.lat * Math.PI / 180))) * Math.cos(ang);
    const uid = 'test-' + i;
    const kg = [2.5, 5, 7.5, 10, 12.5, 15, 20][Math.floor(Math.random() * 7)];
    const n = Math.floor(Math.random() * 6);
    d.subs[uid] = {
      uid, name: 'Testkund ' + (i + 1), email: 'testkund' + (i + 1) + '@exempel.se', phone: '070-000 00 ' + String(i).padStart(2, '0'),
      street: 'Testvägen ' + (i + 1), postnr: '360 ' + String(10 + i), city: orter[i % orter.length], lat, lng,
      boxPlace: ['Vid garaget', 'På trappan', 'Vid brevlådan', 'I förrådet, olåst'][i % 4],
      kg, size: sizes[i % 3], payment: pays[i % 5], remind: i % 3 !== 0, remindSms: i % 2 === 0, status: i === 5 ? 'pausad' : 'aktiv', skip: [],
      createdAt: new Date(Date.now() - (n + 1) * 30 * 864e5).toISOString(),
      stats: { deliveredKg: kg * n, deliveries: n }, history: [],
    };
  }
  dsave(d);
}
export function demoReset() { localStorage.removeItem(KEY); emit(); }
