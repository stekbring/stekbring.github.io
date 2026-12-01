// Demoläge: en liten lokal databas i webbläsaren med samma gränssnitt som Firebase-adaptern.
// Används när CONFIG.firebase saknas, och för att testa appen utan konto.

const KEY = 'ol_demo_db_v1';
const UKEY = 'ol_demo_users_v1';
const CKEY = 'ol_demo_current_v1';

const OP = Symbol('op');
export const F = {
  inc: (n) => ({ [OP]: 'inc', n }),
  union: (...v) => ({ [OP]: 'union', v }),
  remove: (...v) => ({ [OP]: 'remove', v }),
  del: () => ({ [OP]: 'del' }),
};

function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
let store = load();
let saveTimer = null;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(store)); }
    catch (e) { console.warn('Demo-lagringen är full', e); }
  }, 60);
}

const clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));
const docOut = (path) => (store[path] ? { id: path.split('/').pop(), ...clone(store[path]) } : null);

function setPath(obj, dotted, val) {
  const parts = dotted.split('.');
  let o = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (typeof o[parts[i]] !== 'object' || o[parts[i]] === null) o[parts[i]] = {};
    o = o[parts[i]];
  }
  const last = parts[parts.length - 1];
  if (val && val[OP]) {
    const cur = o[last];
    switch (val[OP]) {
      case 'inc': o[last] = (Number(cur) || 0) + val.n; break;
      case 'union': { const a = Array.isArray(cur) ? cur.slice() : []; for (const x of val.v) if (!a.some((y) => JSON.stringify(y) === JSON.stringify(x))) a.push(x); o[last] = a; break; }
      case 'remove': { const a = Array.isArray(cur) ? cur : []; o[last] = a.filter((y) => !val.v.some((x) => JSON.stringify(x) === JSON.stringify(y))); break; }
      case 'del': delete o[last]; break;
    }
  } else {
    o[last] = clone(val);
  }
}
function getPath(obj, dotted) {
  return dotted.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

// ── bevakare ──
const docWatchers = new Map();   // path -> Set(cb)
const queryWatchers = new Set(); // {col, q, cb}
let notifyQueued = false;
const dirty = new Set();
function touched(path) {
  dirty.add(path);
  if (notifyQueued) return;
  notifyQueued = true;
  queueMicrotask(() => {
    notifyQueued = false;
    const paths = [...dirty]; dirty.clear();
    for (const p of paths) {
      const set = docWatchers.get(p);
      if (set) for (const cb of set) safe(cb, docOut(p));
    }
    const cols = new Set(paths.map((p) => p.split('/').slice(0, -1).join('/')));
    for (const w of queryWatchers) if (cols.has(w.col)) safe(w.cb, runQuery(w.col, w.q));
  });
}
function safe(cb, arg) { try { cb(arg); } catch (e) { console.error(e); } }
window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return;
  store = load();
  for (const p of docWatchers.keys()) touched(p);
  for (const w of queryWatchers) safe(w.cb, runQuery(w.col, w.q));
});

function match(data, [field, op, value]) {
  const v = getPath(data, field);
  switch (op) {
    case '==': return v === value;
    case '!=': return v !== value;
    case '>': return v > value;
    case '>=': return v >= value;
    case '<': return v < value;
    case '<=': return v <= value;
    case 'array-contains': return Array.isArray(v) && v.includes(value);
    case 'in': return value.includes(v);
    default: return false;
  }
}
function runQuery(col, q = {}) {
  const depth = col.split('/').length + 1;
  let out = [];
  for (const path of Object.keys(store)) {
    if (!path.startsWith(col + '/')) continue;
    if (path.split('/').length !== depth) continue;
    const d = store[path];
    if ((q.where || []).every((w) => match(d, w))) out.push(docOut(path));
  }
  if (q.orderBy) {
    const [f, dir = 'asc'] = q.orderBy;
    out.sort((a, b) => ((getPath(a, f) ?? 0) > (getPath(b, f) ?? 0) ? 1 : -1) * (dir === 'desc' ? -1 : 1));
  }
  if (q.limit) out = out.slice(0, q.limit);
  return out;
}

const delay = () => new Promise((r) => setTimeout(r, 0));
let idc = 0;

export const db = {
  newId() {
    const a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let s = ''; for (let i = 0; i < 20; i++) s += a[Math.floor(Math.random() * a.length)];
    return s + (idc++).toString(36);
  },
  async get(path) { await delay(); return docOut(path); },
  async set(path, data, merge = false) {
    await delay();
    const base = merge && store[path] ? clone(store[path]) : {};
    for (const [k, v] of Object.entries(data)) setPath(base, k, v);
    store[path] = base; persist(); touched(path);
  },
  async update(path, patch) {
    await delay();
    if (!store[path]) throw new Error('Dokumentet finns inte: ' + path);
    const base = clone(store[path]);
    for (const [k, v] of Object.entries(patch)) setPath(base, k, v);
    store[path] = base; persist(); touched(path);
  },
  async add(col, data) { const id = db.newId(); await db.set(col + '/' + id, data); return id; },
  async del(path) {
    await delay();
    // ta även bort underdokument (som en "rekursiv" radering)
    for (const p of Object.keys(store)) if (p === path || p.startsWith(path + '/')) { delete store[p]; touched(p); }
    persist();
  },
  async query(col, q) { await delay(); return runQuery(col, q); },
  watch(path, cb) {
    if (!docWatchers.has(path)) docWatchers.set(path, new Set());
    docWatchers.get(path).add(cb);
    setTimeout(() => safe(cb, docOut(path)), 0);
    return () => docWatchers.get(path)?.delete(cb);
  },
  watchQuery(col, q, cb) {
    const w = { col, q, cb };
    queryWatchers.add(w);
    setTimeout(() => safe(cb, runQuery(col, q)), 0);
    return () => queryWatchers.delete(w);
  },
  async batch(ops) {
    await delay();
    for (const o of ops) {
      if (o.type === 'delete') { delete store[o.path]; touched(o.path); continue; }
      const base = (o.type === 'update' || o.merge) && store[o.path] ? clone(store[o.path]) : {};
      if (o.type === 'update' && !store[o.path]) continue;
      for (const [k, v] of Object.entries(o.data)) setPath(base, k, v);
      store[o.path] = base; touched(o.path);
    }
    persist();
  },
};

// ── demo-inloggning ──
function users() { try { return JSON.parse(localStorage.getItem(UKEY)) || []; } catch { return []; } }
function saveUsers(u) { localStorage.setItem(UKEY, JSON.stringify(u)); }
const authCbs = new Set();
let current = (() => { const id = localStorage.getItem(CKEY); return users().find((u) => u.uid === id) || null; })();
function setCurrent(u) {
  current = u;
  if (u) localStorage.setItem(CKEY, u.uid); else localStorage.removeItem(CKEY);
  for (const cb of authCbs) safe(cb, current);
}
function makeUser({ name, email, anonymous }) {
  const list = users();
  let u = email ? list.find((x) => x.email === email && !x.isAnonymous) : null;
  if (!u) {
    u = { uid: 'demo_' + db.newId().slice(0, 10), displayName: name || (email ? email.split('@')[0] : 'Gäst'), email: email || null, isAnonymous: !!anonymous };
    list.push(u); saveUsers(list);
  }
  return u;
}

export const auth = {
  demo: true,
  current: () => current,
  async token() { return current ? 'demo.' + current.uid : null; },
  onChange(cb) { authCbs.add(cb); setTimeout(() => safe(cb, current), 0); return () => authCbs.delete(cb); },
  async google() { setCurrent(makeUser({ name: 'Olle Ekbring', email: 'olle@demo.se' })); },
  async apple() { setCurrent(makeUser({ name: 'Olle Ekbring', email: 'olle@demo.se' })); },
  async emailPassword(email) { setCurrent(makeUser({ email })); },
  async signUp(email, _pw, name) {
    if (current?.isAnonymous) { // "uppgradera" gästkontot så reservationerna följer med
      const list = users(); const u = list.find((x) => x.uid === current.uid);
      Object.assign(u, { email, displayName: name || u.displayName, isAnonymous: false }); saveUsers(list); setCurrent(u); return;
    }
    setCurrent(makeUser({ email, name }));
  },
  async sendEmailLink(email) { setCurrent(makeUser({ email })); return 'demo'; },
  async completeEmailLink() { return false; },
  async anon(name) { if (current) return current; setCurrent(makeUser({ name: name || 'Gäst', anonymous: true })); return current; },
  async signOut() { setCurrent(null); },
  async resetPassword() {},
  async updateName(name) {
    const list = users(); const u = list.find((x) => x.uid === current?.uid);
    if (u) { u.displayName = name; saveUsers(list); current = u; }
  },
  // bara i demoläget: byt användare för att testa hur andra ser listan
  listUsers: () => users(),
  switchTo(uid) { setCurrent(users().find((u) => u.uid === uid) || null); },
  newDemoUser(name) { const u = { uid: 'demo_' + db.newId().slice(0, 10), displayName: name, email: name.toLowerCase().replace(/\W+/g, '') + '@demo.se', isAnonymous: false }; const l = users(); l.push(u); saveUsers(l); setCurrent(u); return u; },
  resetAll() { localStorage.removeItem(KEY); localStorage.removeItem(UKEY); localStorage.removeItem(CKEY); store = {}; location.reload(); },
};

export function create() { return { db, auth, F, mode: 'demo' }; }
