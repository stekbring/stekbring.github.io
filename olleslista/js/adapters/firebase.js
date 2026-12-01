// Firebase-adaptern: samma gränssnitt som demo-adaptern, fast mot Firestore + Firebase Auth.
import * as fb from '../vendor/firebase.js';

export async function create(config) {
  const app = fb.initializeApp(config);
  let fs;
  // Chrome, Firefox och Edge på iPhone/iPad klarar inte Firestores lokala cache (IndexedDB) och strömmande anslutning:
  // listor och bilder laddas aldrig. Där körs databasen utan lokal cache och med vanlig long polling.
  const iosOther = /CriOS|FxiOS|EdgiOS|OPiOS/.test(navigator.userAgent);
  const base = { ignoreUndefinedProperties: true, ...(iosOther ? { experimentalForceLongPolling: true } : {}) };
  // Safari på iPhone/iPad pausar flikar i bakgrunden. Med cache delad mellan flikar kan en pausad flik
  // låsa den, och då får nya frågor aldrig svar. Där används en cache per flik.
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  try {
    fs = iosOther ? fb.initializeFirestore(app, base) : fb.initializeFirestore(app, { ...base, localCache: ios ? fb.persistentLocalCache() : fb.persistentLocalCache({ tabManager: fb.persistentMultipleTabManager() }) });
  } catch {
    fs = fb.initializeFirestore(app, base);
  }
  const a = fb.getAuth(app);
  a.languageCode = 'sv';

  const F = {
    inc: (n) => fb.increment(n),
    union: (...v) => fb.arrayUnion(...v),
    remove: (...v) => fb.arrayRemove(...v),
    del: () => fb.deleteField(),
  };
  const ref = (p) => fb.doc(fs, p);
  const col = (p) => fb.collection(fs, p);
  const out = (s) => (s.exists() ? { id: s.id, ...s.data() } : null);
  const buildQ = (c, q = {}) => {
    const parts = [];
    for (const [f, op, v] of q.where || []) parts.push(fb.where(f, op, v));
    if (q.orderBy) parts.push(fb.orderBy(q.orderBy[0], q.orderBy[1] || 'asc'));
    if (q.limit) parts.push(fb.limit(q.limit));
    return fb.query(col(c), ...parts);
  };

  const db = {
    newId: () => fb.doc(col('_ids')).id,
    get: async (p) => out(await fb.getDoc(ref(p))),
    set: (p, d, merge = false) => fb.setDoc(ref(p), d, { merge }),
    update: (p, patch) => fb.updateDoc(ref(p), patch),
    add: async (c, d) => (await fb.addDoc(col(c), d)).id,
    del: (p) => fb.deleteDoc(ref(p)),
    query: async (c, q) => (await fb.getDocs(buildQ(c, q))).docs.map((s) => ({ id: s.id, ...s.data() })),
    watch: (p, cb, err) => fb.onSnapshot(ref(p), (s) => cb(out(s)), (e) => { console.warn('watch', p, e.code); err ? err(e) : cb(null); }),
    watchQuery: (c, q, cb, err) => fb.onSnapshot(buildQ(c, q), (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))), (e) => { console.warn('watchQuery', c, e.code); err ? err(e) : cb([]); }),
    async batch(ops) {
      for (let i = 0; i < ops.length; i += 400) {
        const b = fb.writeBatch(fs);
        for (const o of ops.slice(i, i + 400)) {
          if (o.type === 'delete') b.delete(ref(o.path));
          else if (o.type === 'update') b.update(ref(o.path), o.data);
          else b.set(ref(o.path), o.data, { merge: !!o.merge });
        }
        await b.commit();
      }
    },
  };

  const wrap = (u) => (u ? { uid: u.uid, displayName: u.displayName, email: u.email, isAnonymous: u.isAnonymous, photoURL: u.photoURL } : null);

  // Att koppla ett gästkonto till Google/e-post triggar inte onAuthStateChanged – meddela själva.
  const listeners = new Set();
  const notify = () => { for (const cb of listeners) { try { cb(wrap(a.currentUser)); } catch (e) { console.error(e); } } };

  async function popupOrLink(provider) {
    if (a.currentUser?.isAnonymous) {
      try { await fb.linkWithPopup(a.currentUser, provider); notify(); return; }
      catch (e) { if (!['auth/credential-already-in-use', 'auth/email-already-in-use', 'auth/provider-already-linked'].includes(e.code)) throw e; }
    }
    await fb.signInWithPopup(a, provider);
  }

  const auth = {
    demo: false,
    current: () => wrap(a.currentUser),
    token: () => (a.currentUser ? a.currentUser.getIdToken() : null),
    onChange: (cb) => { listeners.add(cb); const off = fb.onAuthStateChanged(a, (u) => cb(wrap(u))); return () => { listeners.delete(cb); off(); }; },
    google: () => popupOrLink(new fb.GoogleAuthProvider()),
    apple: () => { const p = new fb.OAuthProvider('apple.com'); p.addScope('email'); p.addScope('name'); p.setCustomParameters({ locale: 'sv' }); return popupOrLink(p); },
    emailPassword: (email, pw) => fb.signInWithEmailAndPassword(a, email, pw),
    async signUp(email, pw, name) {
      let cred; let linked = false;
      if (a.currentUser?.isAnonymous) { cred = await fb.linkWithCredential(a.currentUser, fb.EmailAuthProvider.credential(email, pw)); linked = true; }
      else cred = await fb.createUserWithEmailAndPassword(a, email, pw);
      if (name) await fb.updateProfile(cred.user, { displayName: name });
      if (linked) notify();
    },
    async sendEmailLink(email) {
      const url = location.origin + location.pathname + '?inlogg=lank';
      await fb.sendSignInLinkToEmail(a, email, { url, handleCodeInApp: true });
      localStorage.setItem('ol_email_for_link', email);
    },
    async completeEmailLink(askEmail) {
      if (!fb.isSignInWithEmailLink(a, location.href)) return false;
      let email = localStorage.getItem('ol_email_for_link');
      if (!email) email = await askEmail();
      if (!email) return false;
      await fb.signInWithEmailLink(a, email, location.href);
      localStorage.removeItem('ol_email_for_link');
      history.replaceState(null, '', location.pathname + '#/');
      return true;
    },
    async anon() {
      if (a.currentUser) return wrap(a.currentUser);
      return wrap((await fb.signInAnonymously(a)).user);
    },
    signOut: () => fb.signOut(a),
    resetPassword: (email) => fb.sendPasswordResetEmail(a, email),
    updateName: (name) => a.currentUser && fb.updateProfile(a.currentUser, { displayName: name }),
  };

  return { db, auth, F, mode: 'firebase' };
}
