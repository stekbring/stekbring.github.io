// Uppdragen: sparade i webbläsaren, och synkade med kontot när man är inloggad.
// Den senaste ändringen vinner. Borttagna ligger kvar som borttagna, så att appen får veta det.
import * as cloud from './cloud.js';
import { clean, ready } from './model.js';

const WAIT = 500;
const KEEP = 30 * 24 * 3600e3;
const key = (uid) => `gridview:${uid || 'lokalt'}`;
const listeners = new Set();
const pending = new Map();

let user = null;
let stop = null;
let items = load(null);
let watching = 0;
export let status = 'local';   // local, loading, saving, synced, offline, denied
export const currentUser = () => user;
/** Ropas med id:t på det som ändrats någon annanstans, eller null när hela listan är ny. */
export const listen = (f) => { listeners.add(f); };
const tell = (id = null) => listeners.forEach((f) => f(id));
const say = (s) => { if (s !== status) { status = s; tell('status'); } };

function load(uid) {
  const out = new Map();
  try {
    for (const r of JSON.parse(localStorage.getItem(key(uid))) || []) {
      const data = clean(r.data);
      if (data && !(r.deleted && Date.now() - r.updated > KEEP)) out.set(r.id, { id: r.id, data, updated: r.updated, deleted: !!r.deleted });
    }
  } catch { /* Tomt eller trasigt: börja om. */ }
  return out;
}
function keep() {
  try { localStorage.setItem(key(user?.uid), JSON.stringify([...items.values()])); return true; } catch { return false; }
}

export const list = () => [...items.values()].filter((r) => !r.deleted).sort((a, b) => b.updated - a.updated);
export const get = (id) => { const r = items.get(id); return r && !r.deleted ? r : null; };
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(15)), (b) => 'abcdefghijklmnopqrstuvwxyz012345'[b % 32]).join('');

/** Sparar direkt i webbläsaren och strax därefter på kontot. */
export function put(id, data, deleted = false) {
  const before = items.get(id);
  items.set(id, { id, data: structuredClone(data), updated: Math.max(Date.now(), (before?.updated || 0) + 1), deleted });
  const kept = keep();
  if (user) { send(id); } 
  return kept || !!user;
}
export const remove = (id) => { const r = items.get(id); if (r) { put(id, r.data, true); flush(id); } };

function send(id) {
  clearTimeout(pending.get(id));
  pending.set(id, setTimeout(() => flush(id), WAIT));
  if (status !== 'denied') say(navigator.onLine ? 'saving' : 'offline');
}
let inFlight = 0;
async function flush(id) {
  if (!pending.has(id)) return;
  clearTimeout(pending.get(id)); pending.delete(id);
  const r = items.get(id); const uid = user?.uid;
  if (!r || !uid) return;
  inFlight++;
  try {
    await cloud.put(uid, id, { data: JSON.stringify(r.data), updated: r.updated, deleted: r.deleted });
    if (user?.uid === uid && inFlight === 1 && !pending.size) say('synced');
  } catch (e) { if (user?.uid === uid) say(e.code === 'permission-denied' ? 'denied' : 'offline'); }
  finally { inFlight--; }
}
export const flushAll = () => [...pending.keys()].forEach(flush);

function receive(docs, live) {
  for (const d of docs) {
    const mine = items.get(d.id);
    if (mine && mine.updated >= d.updated) continue;
    let data = null;
    try { data = clean(JSON.parse(d.data)); } catch { /* Oläsligt, hoppa över. */ }
    if (!data) { console.warn('Uppdraget går inte att läsa', d.id); continue; }
    items.set(d.id, { id: d.id, data, updated: d.updated, deleted: !!d.deleted });
    clearTimeout(pending.get(d.id)); pending.delete(d.id);
    tell(d.id);
  }
  keep();
  if (live && !inFlight && !pending.size) say('synced');
}

async function follow(next) {
  flushAll();
  stop?.(); stop = null;
  const round = ++watching;
  const guest = user ? null : items;
  user = next;
  items = load(user?.uid);
  if (!user) { say('local'); tell(); return; }

  // Det som ritades före inloggningen följer med till kontot.
  const moved = guest ? [...guest.values()].filter((r) => !r.deleted && ready(r.data)) : [];
  for (const r of moved) items.set(r.id, r);
  if (moved.length && keep()) localStorage.removeItem(key(null));
  say('loading'); tell();

  const known = new Map(); let first = true;
  try {
    const off = await cloud.watch(user.uid, (docs, live) => {
      if (round !== watching) return;
      for (const d of docs) known.set(d.id, d.updated);
      receive(docs, live);
      if (live && first) {
        // Skicka det som är nyare här, till exempel ändringar som gjordes utan nät.
        first = false;
        for (const r of items.values()) if (!(known.get(r.id) >= r.updated) && !(r.deleted && !known.has(r.id))) { send(r.id); flush(r.id); }
      }
    }, (e) => { if (round === watching) say(e.code === 'permission-denied' ? 'denied' : 'offline'); });
    if (round === watching) stop = off; else off();
  } catch { say('offline'); }
}

export async function start() {
  addEventListener('pagehide', flushAll);
  addEventListener('visibilitychange', () => { if (document.hidden) flushAll(); });
  addEventListener('offline', () => { if (user) say('offline'); });
  addEventListener('online', () => { if (user && status === 'offline') say(pending.size || inFlight ? 'saving' : 'synced'); });
  try { await cloud.onUser((u) => { if (u?.uid !== user?.uid) follow(u); else if (!u) tell(); }); } catch { /* Utan nät: fortsätt lokalt. */ }
}
