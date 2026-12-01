// All logik mot databasen. Samma kod körs i demoläge och mot Firebase.
import { CONFIG } from './config.js';

let db, auth, F;
export let mode = 'demo';
export const now = () => Date.now();
export const cfg = CONFIG;
// Worker-adressen måste vara en hel adress (https://…) utan / på slutet, annars hamnar anropen på github.io
if (CONFIG.workerUrl) CONFIG.workerUrl = (/^https?:\/\//i.test(CONFIG.workerUrl) ? CONFIG.workerUrl : 'https://' + CONFIG.workerUrl).replace(/\/+$/, '');
export const appBase = () => location.origin + location.pathname;

// ── händelser ──
const subs = {};
export function on(ev, cb) { (subs[ev] ||= new Set()).add(cb); return () => subs[ev].delete(cb); }
function emit(ev, data) { for (const cb of subs[ev] || []) { try { cb(data); } catch (e) { console.error(e); } } }

export let me = null;   // inloggad (auth) användare
export let user = null; // users/{uid}
let userUnsub = null;

export async function init() {
  if (CONFIG.firebase && CONFIG.firebase.apiKey) {
    const m = await import('./adapters/firebase.js');
    ({ db, auth, F } = await m.create(CONFIG.firebase));
    mode = 'firebase';
  } else {
    const m = await import('./adapters/local.js');
    ({ db, auth, F } = m.create());
    mode = 'demo';
    const seeded = await db.get('meta/seed');
    if (!seeded) { const s = await import('./demo-seed.js'); await s.seed({ db, auth, api: apiForSeed() }); }
  }
  let first = true;
  return new Promise((resolve) => {
    auth.onChange(async (u) => {
      me = u;
      userUnsub?.(); userUnsub = null; user = null;
      if (u && !u.isAnonymous) {
        try { await ensureUserDoc(u); } catch (e) { console.error('ensureUserDoc', e); }
        userUnsub = db.watch('users/' + u.uid, (d) => { user = d; emit('user', user); });
        user = await db.get('users/' + u.uid);
      }
      emit('auth', me); emit('user', user);
      if (first) { first = false; resolve(); }
    });
  });
}
export const getAuth = () => auth;
export const isDemo = () => mode === 'demo';
export const uid = () => me?.uid || auth?.current()?.uid || null;
export const isReal = () => !!me && !me.isAnonymous;

// ── koder ──
const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function code(n = 6) { let s = ''; const a = crypto.getRandomValues(new Uint8Array(n)); for (const b of a) s += ALPH[b % ALPH.length]; return s; }
async function uniqueCode(col, n = 6) {
  for (let i = 0; i < 10; i++) { const c = code(n); if (!(await db.get(col + '/' + c))) return c; }
  return code(n + 2);
}
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// ── användare och profil ──
async function ensureUserDoc(u) {
  const existing = await db.get('users/' + u.uid);
  if (existing) return existing;
  const pc = await uniqueCode('profiles');
  const name = u.displayName || (u.email || '').split('@')[0] || 'Jag';
  await db.set('profiles/' + pc, { uid: u.uid, name, username: '', avatar: null, bio: '', birthday: '', lists: [], updatedAt: now() });
  const d = { name, username: '', profileCode: pc, email: u.email || null, theme: 'auto', avatar: null, bio: '', birthday: '', lastList: null, createdAt: now() };
  await db.set('users/' + u.uid, d);
  return d;
}
export async function updateMe(patch) {
  if (!user) return;
  await db.update('users/' + uid(), patch);
  const pub = {};
  for (const k of ['name', 'avatar', 'bio', 'birthday', 'username']) if (k in patch) pub[k] = patch[k];
  if (Object.keys(pub).length) await db.update('profiles/' + user.profileCode, { ...pub, updatedAt: now() });
  if ('name' in patch) {
    await auth.updateName?.(patch.name);
    const lists = (await db.query('lists', { where: [['members', 'array-contains', uid()]] })).filter((l) => l.owner === uid());
    if (lists.length) await db.batch(lists.map((l) => ({ type: 'update', path: 'lists/' + l.id, data: { ownerName: patch.name } })));
  }
}
export const normUsername = (s) => String(s || '').toLowerCase().trim().replace(/^@/, '');
export async function setUsername(name) {
  name = normUsername(name);
  if (!/^[a-z0-9._-]{3,20}$/.test(name)) throw new Error('Användarnamnet får ha 3–20 tecken: a–z, 0–9, punkt, bindestreck eller understreck.');
  if (name === user?.username) return;
  const taken = await db.get('usernames/' + name);
  if (taken && taken.uid !== uid()) throw new Error('Användarnamnet är upptaget.');
  const ops = [{ type: 'set', path: 'usernames/' + name, data: { uid: uid(), email: me.email || null } }];
  if (user?.username) ops.push({ type: 'delete', path: 'usernames/' + user.username });
  await db.batch(ops);
  await updateMe({ username: name });
}
export async function emailForUsername(name) {
  const d = await db.get('usernames/' + normUsername(name));
  return d?.email || null;
}
export const getProfile = (c) => db.get('profiles/' + cleanCode(c));
export const watchProfile = (c, cb) => db.watch('profiles/' + cleanCode(c), cb);

async function syncProfileLists() {
  if (!user) return;
  const mine = (await db.query('lists', { where: [['members', 'array-contains', uid()]] }))
    .filter((l) => l.owner === uid() && !l.deletedAt && l.visibility === 'profile')
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const lists = mine.map((l) => ({ id: l.id, title: l.title, cover: l.cover || null, coverColor: l.coverColor || l.theme?.accent || null, count: l.itemCount || 0, date: l.date || null, forOther: l.forOther || null }));
  await db.update('profiles/' + user.profileCode, { lists, updatedAt: now() });
}

// ── listor ──
export const ACCENTS = ['#24453a', '#1f3a5f', '#7a2e2e', '#5b3a6b', '#8a5a1c', '#2d2d2d', '#3f6b5c', '#b04a5a'];
export function defaultTheme(accent = '#24453a') {
  return { accent, bg: 'standard', font: 'galleri', layout: 'grid', cols: 2, display: 'both', show: { price: true, store: true, fields: true, note: true } };
}
export async function createList({ title, description = '', date = null, forOther = null, accent, kind = 'wish' } = {}) {
  const id = db.newId();
  const sc = await uniqueCode('shareCodes', 7);
  const acc = accent || ACCENTS[Math.floor(Math.random() * 3)];
  const data = {
    owner: uid(), ownerName: user?.name || 'Jag', ownerCode: user?.profileCode || null,
    members: [uid()], memberNames: { [uid()]: user?.name || 'Jag' }, invited: [], viewers: [],
    title: title || 'Ny lista', description, date, cover: null, coverColor: acc,
    kind, theme: defaultTheme(acc), visibility: kind === 'buy' ? 'private' : 'profile', forOther: kind === 'buy' ? null : forOther || null, revealAt: null,
    shareCode: sc, reservationEpoch: 1, sortMode: 'manual', itemCount: 0,
    createdAt: now(), updatedAt: now(), deletedAt: null,
  };
  await db.batch([
    { type: 'set', path: 'shareCodes/' + sc, data: { type: 'list', id, owner: uid() } },
    { type: 'set', path: 'lists/' + id, data },
  ]);
  await syncProfileLists();
  return id;
}
export async function updateList(id, patch) {
  await db.update('lists/' + id, { ...patch, updatedAt: now() });
  if (Object.keys(patch).some((k) => /^(title|cover|coverColor|visibility|date|deletedAt|itemCount|forOther|theme)/.test(k))) await syncProfileLists();
}
export const deleteList = (id) => updateList(id, { deletedAt: now() });
export const restoreList = (id) => updateList(id, { deletedAt: null });
export async function purgeList(list) {
  const items = await db.query('lists/' + list.id + '/items');
  const followers = await db.query('lists/' + list.id + '/followers');
  const ops = items.map((i) => ({ type: 'delete', path: `lists/${list.id}/items/${i.id}` }));
  for (const f of followers) ops.push({ type: 'delete', path: `lists/${list.id}/followers/${f.id}` });
  ops.push({ type: 'delete', path: 'shareCodes/' + list.shareCode });
  ops.push({ type: 'delete', path: 'lists/' + list.id });
  await db.batch(ops);
  await syncProfileLists();
}
export const getList = (id) => db.get('lists/' + id);
export const watchList = (id, cb, err) => db.watch('lists/' + id, cb, err);
export function watchMyLists(cb) {
  return db.watchQuery('lists', { where: [['members', 'array-contains', uid()]] }, (docs) =>
    cb(docs.filter((d) => !d.deletedAt).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))));
}
// Hur gärna: 'high' = Mest önskad (stjärna), 'normal' = Önskad, 'low' = Bonus (kul om det blir)
export const prioOf = (it) => (it?.starred ? 'high' : it?.low ? 'low' : 'normal');
export const PRIO = { high: 'Mest önskad', normal: 'Önskad', low: 'Bonus' };
// Inköpslista: egen lista över saker man vill köpa själv (inga reservationer, följare eller överraskningar)
export const isBuy = (list) => list?.kind === 'buy';
export const prioLabels = (list) => (isBuy(list) ? { high: 'Viktig', normal: 'Vanlig', low: 'Kan vänta' } : PRIO);
export const KIND_NAME = { wish: 'Önskelista', buy: 'Inköpslista' };
export const isMember = (list) => !!list && !!uid() && (list.members || []).includes(uid());
export const isOwner = (list) => !!list && list.owner === uid();
export const canView = (list) => !!list && (list.visibility !== 'private' || isMember(list) || (list.viewers || []).includes(uid()));

// ── önskningar ──
export const watchItems = (listId, cb, err) => db.watchQuery('lists/' + listId + '/items', {}, cb, err);
export function blankItem() {
  return { title: '', image: null, images: [], imgFit: 'contain', links: [], price: null, currency: 'SEK', fields: [], qty: 1, starred: false, low: false, groupGift: false, note: '', status: 'open', linkCheck: null };
}
export async function addItem(list, data, { silent = false } = {}) {
  const id = db.newId();
  const item = { ...blankItem(), ...data, order: -now(), createdAt: now(), updatedAt: now(), deletedAt: null, addedBy: uid() };
  await db.set(`lists/${list.id}/items/${id}`, item);
  await db.update('lists/' + list.id, { updatedAt: now(), itemCount: F.inc(1) });
  if (!silent) notifyFollowers(list, [item.title]).catch((e) => console.warn('notis', e));
  return id;
}
export async function updateItem(listId, itemId, patch) {
  await db.update(`lists/${listId}/items/${itemId}`, { ...patch, updatedAt: now() });
}
export async function deleteItem(listId, itemId, item) {
  await db.update(`lists/${listId}/items/${itemId}`, { deletedAt: now() });
  if (item?.watch) unwatchItem(listId, item).catch(() => {});
  await db.update('lists/' + listId, { itemCount: F.inc(-1), updatedAt: now() });
}
export async function restoreItem(listId, itemId) {
  await db.update(`lists/${listId}/items/${itemId}`, { deletedAt: null });
  await db.update('lists/' + listId, { itemCount: F.inc(1), updatedAt: now() });
}
export async function purgeItem(listId, item) {
  await db.del(`lists/${listId}/items/${item.id}`);
  const imgs = [item.image, ...(item.images || [])].filter((r) => typeof r === 'string' && r.startsWith('img:'));
  for (const r of new Set(imgs)) db.del('images/' + r.slice(4)).catch(() => {});
}
export async function setItemStatus(listId, item, status) {
  await updateItem(listId, item.id, { status });
  if (status !== 'open' && item.watch) unwatchItem(listId, item).catch(() => {}); // köpt – sluta bevaka priset
  const delta = (status === 'open' ? 1 : 0) - (item.status === 'open' ? 1 : 0);
  if (delta) await db.update('lists/' + listId, { itemCount: F.inc(delta) });
}
export async function reorder(listId, ids) {
  await db.batch(ids.map((id, i) => ({ type: 'update', path: `lists/${listId}/items/${id}`, data: { order: i } })));
  await updateList(listId, { sortMode: 'manual' });
}
export function cleanCopy(item) {
  const { title, image, images, imgFit, links, price, currency, fields, qty, groupGift } = item;
  return { ...blankItem(), title, image, images: images || [], imgFit: imgFit || 'contain', links: links || [], price, currency: currency || 'SEK', fields: fields || [], qty: qty || 1, groupGift: !!groupGift, ...(item.bundle ? { bundle: item.bundle } : {}) };
}
export async function copyItemTo(item, toList) { return addItem(toList, cleanCopy(item)); }
export async function moveItem(fromListId, item, toList) {
  const newId = await addItem(toList, { ...cleanCopy(item), note: item.note || '', starred: !!item.starred, low: !!item.low }, { silent: true });
  await db.del(`lists/${fromListId}/items/${item.id}`);
  if (item.watch) { // prisbevakningen följer med till en annan inköpslista
    unwatchItem(fromListId, item, { keepFlag: true }).catch(() => {});
    if (isBuy(toList)) watchItem(toList, { ...item, id: newId }, item.watch.target).catch(() => {});
  }
  await db.update('lists/' + fromListId, { itemCount: F.inc(item.status === 'open' && !item.deletedAt ? -1 : 0) });
}
export async function getTrash() {
  const all = await db.query('lists', { where: [['members', 'array-contains', uid()]] });
  const out = { lists: all.filter((l) => l.deletedAt && l.owner === uid()), items: [] };
  for (const l of all.filter((x) => !x.deletedAt)) {
    const items = await db.query(`lists/${l.id}/items`, { where: [['deletedAt', '>', 0]] });
    for (const i of items) out.items.push({ ...i, list: l });
  }
  return out;
}
export async function getArchive() {
  const all = (await db.query('lists', { where: [['members', 'array-contains', uid()]] })).filter((l) => !l.deletedAt);
  const out = [];
  for (const l of all) {
    const items = await db.query(`lists/${l.id}/items`, { where: [['status', 'in', ['bought', 'received']]] });
    for (const i of items) if (!i.deletedAt) out.push({ ...i, list: l });
  }
  return out.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

// ── reservationer ──
export function canSeeReservations(list) {
  if (!list) return false;
  if (!isMember(list)) return true;
  if (list.forOther) return true;
  return !!(list.revealAt && now() > list.revealAt);
}
export function watchReservations(list, cb) {
  if (!canSeeReservations(list) || !uid()) { cb(null); return () => {}; }
  return db.watchQuery(`lists/${list.id}/reservations`, { where: [['epoch', '==', list.reservationEpoch || 1]] }, cb, () => cb(null));
}
export async function reserve(list, item, { name, qty = 1, kind = 'full', amount = null }) {
  const u = me || (await auth.anon(name));
  const resId = item.id + '__' + u.uid;
  const img = item.image || null;
  await db.batch([
    { type: 'set', path: `lists/${list.id}/reservations/${resId}`, data: { itemId: item.id, byUid: u.uid, byName: name, qty, kind, amount, epoch: list.reservationEpoch || 1, at: now() } },
    { type: 'set', path: `users/${u.uid}/myres/${list.id}__${item.id}`, data: {
      listId: list.id, itemId: item.id, listTitle: list.title, ownerName: list.forOther || list.ownerName, shareCode: list.shareCode,
      itemTitle: item.title, image: img, url: item.links?.[0]?.url || null, store: item.links?.[0]?.store || null,
      price: item.price ?? null, currency: item.currency || 'SEK', fields: item.fields || [], kind, amount, qty, at: now(), bought: false, date: list.date || null,
    } },
  ]);
  try { localStorage.setItem('ol_res_name', name); } catch {}
}
export async function unreserve(listId, itemId) {
  const u = uid();
  await db.batch([
    { type: 'delete', path: `lists/${listId}/reservations/${itemId}__${u}` },
    { type: 'delete', path: `users/${u}/myres/${listId}__${itemId}` },
  ]);
}
export const watchMyReservations = (cb) => (uid() ? db.watchQuery(`users/${uid()}/myres`, {}, (d) => cb(d.sort((a, b) => b.at - a.at))) : (cb([]), () => {}));
export const setResBought = (id, bought) => db.update(`users/${uid()}/myres/${id}`, { bought });
export const resetReservations = (list) => updateList(list.id, { reservationEpoch: F.inc(1) });
export function summarizeRes(item, resList) {
  const rs = (resList || []).filter((r) => r.itemId === item.id);
  const fullQty = rs.filter((r) => r.kind === 'full').reduce((s, r) => s + (r.qty || 1), 0);
  const parts = rs.filter((r) => r.kind === 'part');
  const partSum = parts.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const mine = rs.find((r) => r.byUid === uid());
  const want = item.qty || 1;
  const full = fullQty >= want || (item.groupGift && item.price && partSum >= item.price);
  return { rs, fullQty, parts, partSum, mine, full, left: Math.max(0, want - fullQty) };
}

// ── följa ──
export async function followList(list) {
  await db.batch([
    { type: 'set', path: `lists/${list.id}/followers/${uid()}`, data: { name: user?.name || me?.displayName || 'Någon', at: now() } },
    { type: 'set', path: `users/${uid()}/following/${list.id}`, data: { listId: list.id, title: list.title, ownerName: list.forOther || list.ownerName, ownerCode: list.ownerCode || null, cover: list.cover || null, coverColor: list.coverColor || null, date: list.date || null, at: now(), lastSeen: now() } },
  ]);
}
export async function unfollowList(listId) {
  await db.batch([
    { type: 'delete', path: `lists/${listId}/followers/${uid()}` },
    { type: 'delete', path: `users/${uid()}/following/${listId}` },
  ]);
}
export const watchFollowing = (cb) => (uid() ? db.watchQuery(`users/${uid()}/following`, {}, cb) : (cb([]), () => {}));
export const watchFollowers = (listId, cb) => db.watchQuery(`lists/${listId}/followers`, {}, cb, () => cb([]));
export async function removeFollower(listId, fid) {
  await db.batch([
    { type: 'delete', path: `lists/${listId}/followers/${fid}` },
    { type: 'delete', path: `users/${fid}/following/${listId}` },
  ]);
}
export async function markSeen(list) {
  if (!uid()) return;
  const f = await db.get(`users/${uid()}/following/${list.id}`);
  if (f) await db.update(`users/${uid()}/following/${list.id}`, { lastSeen: now(), title: list.title, cover: list.cover || null, coverColor: list.coverColor || null, date: list.date || null });
}
export async function followProfile(p, c) {
  await db.batch([
    { type: 'set', path: `profiles/${c}/followers/${uid()}`, data: { name: user?.name || 'Någon', at: now() } },
    { type: 'set', path: `users/${uid()}/followingProfiles/${c}`, data: { code: c, name: p.name, avatar: p.avatar || null, at: now() } },
  ]);
}
export async function unfollowProfile(c) {
  await db.batch([
    { type: 'delete', path: `profiles/${c}/followers/${uid()}` },
    { type: 'delete', path: `users/${uid()}/followingProfiles/${c}` },
  ]);
}
export const watchFollowingProfiles = (cb) => (uid() ? db.watchQuery(`users/${uid()}/followingProfiles`, {}, cb) : (cb([]), () => {}));

// ── inkorg / notiser ──
export async function sendInbox(toUid, data) {
  if (!toUid || toUid === uid()) return;
  await db.add(`users/${toUid}/inbox`, { ...data, fromUid: uid(), fromName: user?.name || 'Någon', fromCode: user?.profileCode || null, at: now(), read: false });
}
export async function notifyFollowers(list, titles) {
  if (!titles.length || isBuy(list)) return;
  const ids = new Set();
  for (const f of await db.query(`lists/${list.id}/followers`)) ids.add(f.id);
  if (list.visibility === 'profile' && list.ownerCode) {
    try { for (const f of await db.query(`profiles/${list.ownerCode}/followers`)) ids.add(f.id); } catch {}
  }
  ids.delete(uid());
  if (list.visibility === 'private') for (const id of [...ids]) if (!(list.viewers || []).includes(id) && !(list.members || []).includes(id)) ids.delete(id);
  const text = titles.length === 1 ? titles[0] : `${titles.length} nya önskningar`;
  await db.batch([...ids].map((id) => ({ type: 'set', path: `users/${id}/inbox/${db.newId()}`, data: {
    type: 'new_item', listId: list.id, listTitle: list.title, text, fromUid: uid(), fromName: list.forOther || user?.name || 'Någon', fromCode: user?.profileCode || null, at: now(), read: false,
  } })));
}
export const watchInbox = (cb) => (isReal() ? db.watchQuery(`users/${uid()}/inbox`, { orderBy: ['at', 'desc'], limit: 60 }, cb) : (cb([]), () => {}));
export async function markInboxRead(items) {
  const unread = items.filter((i) => !i.read);
  if (unread.length) await db.batch(unread.map((i) => ({ type: 'update', path: `users/${uid()}/inbox/${i.id}`, data: { read: true } })));
}
export const deleteInbox = (id) => db.del(`users/${uid()}/inbox/${id}`);
export async function nudge(profile) {
  await sendInbox(profile.uid, { type: 'nudge', text: 'vill gärna se din önskelista' });
}

// ── samarbete och privata listor ──
export async function inviteByCode(list, c, role) {
  const p = await getProfile(c);
  if (!p) throw new Error('Hittade ingen profil med koden ' + cleanCode(c) + '.');
  if (p.uid === uid()) throw new Error('Det där är din egen kod.');
  if (role === 'member') {
    await db.update('lists/' + list.id, { invited: F.union(p.uid), updatedAt: now() });
    await sendInbox(p.uid, { type: 'invite', listId: list.id, listTitle: list.title, text: 'bjöd in dig att skriva i listan' });
  } else {
    await db.update('lists/' + list.id, { viewers: F.union(p.uid), updatedAt: now() });
    await sendInbox(p.uid, { type: 'access', listId: list.id, listTitle: list.title, text: 'gav dig tillgång till en privat lista' });
  }
  return p;
}
export async function acceptInvite(listId) {
  await db.update('lists/' + listId, { members: F.union(uid()), invited: F.remove(uid()), ['memberNames.' + uid()]: user?.name || 'Någon' });
}
export const removeMember = (listId, id) => db.update('lists/' + listId, { members: F.remove(id), invited: F.remove(id), viewers: F.remove(id) });

// ── bilder ──
const imgCache = new Map();
export async function saveImage(dataUrl) {
  if (!me) await auth.anon();
  const m = /^data:([^;]+);base64,(.*)$/.exec(dataUrl);
  if (!m) throw new Error('Ogiltig bild');
  const id = db.newId();
  await db.set('images/' + id, { owner: uid(), mime: m[1], data: m[2], at: now() });
  imgCache.set('img:' + id, dataUrl);
  return 'img:' + id;
}
export async function resolveImg(ref) {
  if (!ref) return null;
  if (!ref.startsWith('img:')) return ref;
  if (imgCache.has(ref)) return imgCache.get(ref);
  const p = db.get('images/' + ref.slice(4)).then((d) => (d ? `data:${d.mime};base64,${d.data}` : null)).catch(() => null);
  imgCache.set(ref, p);
  const v = await p; imgCache.set(ref, v); return v;
}
export const publicImg = (ref) => (ref?.startsWith('img:') && CONFIG.workerUrl ? `${CONFIG.workerUrl}/i/${ref.slice(4)}` : ref?.startsWith('http') ? ref : null);
export const proxied = (url) => (CONFIG.workerUrl && url?.startsWith('http') ? `${CONFIG.workerUrl}/api/img?u=${encodeURIComponent(url)}` : url);

// ── länkar via Cloudflare Worker ──
async function worker(path, params) {
  if (!CONFIG.workerUrl) throw new Error('NO_WORKER');
  const res = await fetch(CONFIG.workerUrl + path + '?' + new URLSearchParams(params), { headers: { accept: 'application/json' } });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.error) throw new Error(j.error || 'Fel ' + res.status);
  return j;
}
export function hostOf(url) { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } }
// Sidor som butikens robotskydd visar i stället för produkten
const BLOCKED_TITLE = /^(just a moment|attention required|access denied|pardon our interruption|are you a (human|robot)|robot check|security check|one more step|captcha|bot verification|403\b|forbidden|404\b|not found|sidan (kunde inte|finns inte))/i;
export const looksBlocked = (p) => !p?.title || BLOCKED_TITLE.test(String(p.title).trim());

// Reserv: Microlink läser sidan med en riktig webbläsare (gratis, ca 25 sidor/dag per nätverk).
// Anropet görs härifrån så att det är din egen kvot som används, inte Cloudflares.
async function microlink(url) {
  const r = await fetch('https://api.microlink.io/?' + new URLSearchParams({ url }), { headers: { accept: 'application/json' } });
  const j = await r.json().catch(() => ({}));
  const m = j?.data;
  if (j.status !== 'success' || !m?.title) throw new Error(j.message || 'Gick inte att läsa sidan');
  let title = String(m.title).replace(/\s+/g, ' ').trim();
  const pub = String(m.publisher || '').trim();
  if (pub && title.length > pub.length + 3) title = title.replace(new RegExp(`\\s*[|–—-]\\s*${pub.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i'), '');
  const img = m.image?.url || null;
  const p = { ok: true, url, title, store: hostOf(url), images: img ? [img] : [], image: img, price: null, currency: null, options: [], via: 'microlink' };
  if (looksBlocked(p)) throw new Error('Butiken blockerar automatisk läsning');
  return p;
}

export async function fetchProduct(url) {
  let err;
  try {
    const p = await worker('/api/fetch', { url });
    if (/(^|\.)(gowish|onskeskyen)\./.test(hostOf(url))) p.title = String(p.title || '').replace(/^[^:]{0,80}(önskelista|ønskeliste|wish ?list)[^:]*:\s*/i, '');
    if (!looksBlocked(p)) return p;
    err = new Error('Butiken blockerar automatisk läsning');
  } catch (e) { err = e; }
  const host = hostOf(url);
  if (err.message === 'GOWISH_LIST' || (/(^|\.)(gowish|onskeskyen)\./.test(host) && /\/wishlists\/[^/]+\/?$/.test(new URL(url).pathname))) throw new Error('GOWISH_LIST');
  try {
    const p = await microlink(url);
    if (/(^|\.)(gowish|onskeskyen)\./.test(host)) p.title = p.title.replace(/^[^:]{0,80}(önskelista|ønskeliste|wish ?list)[^:]*:\s*/i, '');
    return p;
  } catch {}
  if (err.message !== 'NO_WORKER') throw err;
  // Utan Worker: gissa så gott det går från själva länken
  const u = new URL(url);
  const slug = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '').replace(/\.(html?|aspx|php)$/i, '').replace(/[-_]+/g, ' ').replace(/\b\d{5,}\b/g, '').trim();
  const options = [];
  const map = { color: 'Färg', colour: 'Färg', farg: 'Färg', 'färg': 'Färg', size: 'Storlek', storlek: 'Storlek' };
  for (const [k, v] of u.searchParams) if (map[k.toLowerCase()]) options.push({ name: map[k.toLowerCase()], values: [v], selected: v });
  return { ok: true, url, title: slug ? slug[0].toUpperCase() + slug.slice(1) : hostOf(url), store: hostOf(url), images: [], image: null, price: null, currency: 'SEK', options, guessed: true };
}
export const checkLink = (url) => worker('/api/check', { url });
// skärmdump av en kundvagn → varor, via AI:n i workern (kräver AI_PROVIDER + AI_API_KEY där)
export async function visionCart(image) {
  if (!CONFIG.workerUrl) throw new Error('NO_WORKER');
  const res = await fetch(CONFIG.workerUrl + '/api/vision', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ image }) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.error) throw new Error(j.error || 'Fel ' + res.status);
  return j;
}
export const importList = (url) => worker('/api/import', { url });

// ── delningslänkar ──
const viaWorker = () => CONFIG.shareVia === 'worker' && !!CONFIG.workerUrl;
const appUrl = () => appBase().replace(/index\.html$/, '');
export const shareUrl = (list) => (viaWorker() ? `${CONFIG.workerUrl}/l/${list.shareCode}` : `${appUrl()}#/s/${list.shareCode}`);
export const profileUrl = (c) => (viaWorker() ? `${CONFIG.workerUrl}/p/${c}` : `${appUrl()}#/p/${c}`);
export const santaUrl = (c) => (viaWorker() ? `${CONFIG.workerUrl}/s/${c}` : `${appUrl()}#/santa/join/${c}`);
export const resolveShare = (c) => db.get('shareCodes/' + cleanCode(c));

// ── Secret Santa ──
export async function createSanta({ name, date, budget }) {
  const id = db.newId();
  const jc = await uniqueCode('santaCodes');
  await db.batch([
    { type: 'set', path: 'santaCodes/' + jc, data: { gid: id } },
    { type: 'set', path: 'santas/' + id, data: { name, date: date || null, budget: budget || '', owner: uid(), ownerName: user?.name || 'Jag', joinCode: jc, members: { [uid()]: { name: user?.name || 'Jag', listId: null, listTitle: null } }, memberIds: [uid()], drawn: false, createdAt: now() } },
  ]);
  return id;
}
export async function joinSanta(c) {
  const sc = await db.get('santaCodes/' + cleanCode(c));
  if (!sc) throw new Error('Hittade ingen grupp med den koden.');
  const s = await db.get('santas/' + sc.gid);
  if (!s) throw new Error('Gruppen finns inte längre.');
  if ((s.memberIds || []).includes(uid())) return sc.gid;
  if (s.drawn) throw new Error('Namnen är redan dragna i den gruppen.');
  await db.update('santas/' + sc.gid, { ['members.' + uid()]: { name: user?.name || 'Någon', listId: null, listTitle: null }, memberIds: F.union(uid()) });
  return sc.gid;
}
export const watchSanta = (gid, cb) => db.watch('santas/' + gid, cb);
export const watchMySantas = (cb) => (uid() ? db.watchQuery('santas', { where: [['memberIds', 'array-contains', uid()]] }, cb) : (cb([]), () => {}));
export const watchMyAssign = (gid, cb) => db.watch(`santas/${gid}/assign/${uid()}`, cb, () => cb(null));
export const setSantaList = (gid, list) => db.update('santas/' + gid, { ['members.' + uid() + '.listId']: list?.id || null, ['members.' + uid() + '.listTitle']: list?.title || null });
export async function drawSanta(s) {
  const ids = [...s.memberIds];
  if (ids.length < 3) throw new Error('Det behövs minst tre personer.');
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  const ops = ids.map((from, i) => { const to = ids[(i + 1) % ids.length]; return { type: 'set', path: `santas/${s.id}/assign/${from}`, data: { toUid: to, toName: s.members[to]?.name || '?', at: now() } }; });
  ops.push({ type: 'update', path: 'santas/' + s.id, data: { drawn: true, drawnAt: now() } });
  await db.batch(ops);
  for (const m of ids) sendInbox(m, { type: 'santa', gid: s.id, text: `Namnen är dragna i ”${s.name}”` }).catch(() => {});
}
export async function leaveSanta(s) {
  await db.update('santas/' + s.id, { ['members.' + uid()]: F.del(), memberIds: F.remove(uid()) });
}
export async function deleteSanta(s) {
  const ops = (s.memberIds || []).map((m) => ({ type: 'delete', path: `santas/${s.id}/assign/${m}` }));
  ops.push({ type: 'delete', path: 'santas/' + s.id });
  await db.batch(ops);
}

function apiForSeed() { return { code, now, defaultTheme }; }


// ── prisbevakning (via workern, kräver inloggning) ──
async function authed(path, { method = 'GET', body, params } = {}) {
  if (!CONFIG.workerUrl) throw new Error('Prisbevakning kräver workern');
  const t = await auth?.token?.();
  if (!t) throw new Error('Logga in först');
  const res = await fetch(CONFIG.workerUrl + path + (params ? '?' + new URLSearchParams(params) : ''), {
    method,
    headers: { authorization: 'Bearer ' + t, accept: 'application/json', ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.error) throw new Error(j.error || 'Fel ' + res.status);
  return j;
}
export const canWatch = () => !!CONFIG.workerUrl;
export const watchId = (listId, it) => `${listId}_${it.id}`;
export const watchUrl = (it) => (it.links || []).find((l) => l.url && !(it.bundle?.cart && l.url === it.bundle.cart.url))?.url || null;
export const getNotifySettings = () => authed('/api/notify');
export const saveNotifySettings = (patch) => authed('/api/notify', { method: 'POST', body: patch });
export const testNotify = () => authed('/api/notify/test', { method: 'POST', body: {} });
export const getWatches = (listId) => authed('/api/watch', { params: listId ? { list: listId } : undefined }).then((j) => j.watches || []);
export async function watchItem(list, it, target = null) {
  const url = watchUrl(it);
  if (!url) throw new Error('Lägg till en länk till butiken först');
  await authed('/api/watch', { method: 'POST', body: { id: watchId(list.id, it), listId: list.id, itemId: it.id, title: it.title, url, price: it.price, currency: it.currency, target } });
  await updateItem(list.id, it.id, { watch: { target: target ?? null, since: it.watch?.since || now() } });
}
export async function unwatchItem(listId, it, { keepFlag = false } = {}) {
  await authed('/api/watch', { method: 'DELETE', params: { id: watchId(listId, it) } });
  if (!keepFlag) await updateItem(listId, it.id, { watch: null });
}
// Hämtar senaste priserna från bevakningen och uppdaterar varorna i listan
export async function syncWatches(list, items) {
  const ws = await getWatches(list.id);
  const byItem = new Map(ws.map((w) => [w.itemId, w]));
  for (const it of items) {
    const w = byItem.get(it.id);
    if (!w || !it.watch) continue;
    const patch = {};
    if (w.lastPrice != null && w.lastPrice !== it.price && (!w.currency || !it.currency || w.currency === it.currency)) {
      patch.price = w.lastPrice;
      patch.links = (it.links || []).map((l) => (l.url === w.url ? { ...l, price: w.lastPrice } : l));
    }
    if (w.drop && w.drop.at > (it.priceDrop?.at || 0)) patch.priceDrop = { from: w.drop.from, to: w.drop.to, at: w.drop.at };
    const chk = { at: w.checkedAt || 0, status: w.status || null };
    if (chk.at && chk.at !== it.watch.checkedAt) patch.watch = { ...it.watch, checkedAt: chk.at, status: chk.status };
    if (Object.keys(patch).length) await updateItem(list.id, it.id, patch);
  }
  return ws;
}
// Webbappens egna notiser på den här enheten
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && typeof Notification !== 'undefined';
export const isIosBrowser = () => /iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator.standalone || matchMedia('(display-mode: standalone)').matches);
const keyBytes = (s) => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };
export async function currentPushEndpoint() {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return (await reg?.pushManager.getSubscription())?.endpoint || null;
}
export async function enablePush() {
  if (!pushSupported()) throw new Error(isIosBrowser() ? 'På iPhone: lägg först till sidan på hemskärmen (Dela → Lägg till på hemskärmen) och öppna den därifrån' : 'Den här webbläsaren kan inte ta emot notiser');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Notiser är blockerade för sidan – tillåt dem i webbläsarens inställningar');
  const reg = await navigator.serviceWorker.ready;
  const { key } = await authed('/api/push-key');
  let sub = await reg.pushManager.getSubscription();
  const same = sub && sub.options?.applicationServerKey && btoa(String.fromCharCode(...new Uint8Array(sub.options.applicationServerKey))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') === key;
  if (sub && !same) { await sub.unsubscribe(); sub = null; }
  sub ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) });
  const name = /iPhone/.test(navigator.userAgent) ? 'iPhone' : /iPad/.test(navigator.userAgent) ? 'iPad' : /Android/.test(navigator.userAgent) ? 'Android' : /Mac/.test(navigator.userAgent) ? 'Mac' : /Windows/.test(navigator.userAgent) ? 'Windows' : 'Webbläsare';
  return saveNotifySettings({ push: { on: true, add: sub.toJSON(), name } });
}
export async function disablePush() {
  const ep = await currentPushEndpoint();
  if (ep) (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription().then((s) => s?.unsubscribe());
  return saveNotifySettings({ push: { remove: ep || '' } });
}
