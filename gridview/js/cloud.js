// Inloggningen och databasen. Laddas först när den behövs, så att sidan startar snabbt.
// Ett uppdrag ligger i gridview/{uid}/missions/{id} som {data: JSON-text, updated, deleted}.
import { FIREBASE } from './config.js';

let ready;
function start() {
  ready ??= (async () => {
    const fb = await import('./vendor/firebase.js');
    // Eget namn, så att inloggningen är skild från Olles lista.
    const app = fb.initializeApp(FIREBASE, 'gridview');
    const ua = navigator.userAgent;
    const iosOther = /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
    const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    let store;
    // Samma undantag som i Olles lista: lokal kopia fungerar inte i alla webbläsare på iPhone.
    try {
      store = iosOther ? fb.initializeFirestore(app, { experimentalForceLongPolling: true })
        : fb.initializeFirestore(app, { localCache: fb.persistentLocalCache(ios ? undefined : { tabManager: fb.persistentMultipleTabManager() }) });
    } catch { store = fb.initializeFirestore(app, {}); }
    const auth = fb.getAuth(app);
    auth.languageCode = 'sv';
    return { fb, auth, store };
  })();
  ready.catch(() => { ready = undefined; });
  return ready;
}

export async function onUser(tell) {
  const { fb, auth } = await start();
  return fb.onAuthStateChanged(auth, (u) => tell(u && { uid: u.uid, email: u.email }));
}
export async function signIn(email, password) { const { fb, auth } = await start(); await fb.signInWithEmailAndPassword(auth, email, password); }
export async function signUp(email, password) { const { fb, auth } = await start(); await fb.createUserWithEmailAndPassword(auth, email, password); }
export async function google() { const { fb, auth } = await start(); await fb.signInWithPopup(auth, new fb.GoogleAuthProvider()); }
export async function reset(email) { const { fb, auth } = await start(); await fb.sendPasswordResetEmail(auth, email); }
export async function signOut() { const { fb, auth } = await start(); await fb.signOut(auth); }

/** Följer alla uppdrag. tell får [{id, data, updated, deleted}] för det som ändrats, och om svaret kommer från servern. */
export async function watch(uid, tell, fail) {
  const { fb, store } = await start();
  return fb.onSnapshot(fb.collection(store, `gridview/${uid}/missions`), { includeMetadataChanges: true }, (s) => {
    tell(s.docChanges().filter((c) => c.type !== 'removed').map((c) => ({ id: c.doc.id, ...c.doc.data() })), !s.metadata.fromCache);
  }, fail);
}
/** Klar när servern har tagit emot. Utan nät ligger ändringen kvar och skickas senare. */
export async function put(uid, id, doc) {
  const { fb, store } = await start();
  await fb.setDoc(fb.doc(store, `gridview/${uid}/missions/${id}`), doc);
}

const WORDS = {
  'auth/invalid-credential': 'Fel e-post eller lösenord.', 'auth/wrong-password': 'Fel e-post eller lösenord.', 'auth/user-not-found': 'Fel e-post eller lösenord.',
  'auth/invalid-email': 'E-postadressen stämmer inte.', 'auth/missing-email': 'Skriv din e-postadress.', 'auth/missing-password': 'Skriv ett lösenord.',
  'auth/email-already-in-use': 'Det finns redan ett konto med den adressen. Logga in i stället.', 'auth/weak-password': 'Lösenordet behöver minst sex tecken.',
  'auth/too-many-requests': 'För många försök. Vänta en stund.', 'auth/network-request-failed': 'Ingen kontakt med servern. Kolla internet.',
  'auth/popup-blocked': 'Webbläsaren stoppade fönstret från Google. Tillåt popup-fönster och försök igen.',
  'permission-denied': 'Databasen nekar. Reglerna för Gridview saknas i Firebase.',
};
export const explain = (e) => (['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code) ? '' : WORDS[e.code] || 'Det gick inte. Försök igen om en stund.');
