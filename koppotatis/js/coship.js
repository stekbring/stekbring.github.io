// Samfrakt: grannar som går ihop delar lika på frakten.
// 2 i gruppen = halva frakten var, 3 = en tredjedel var, och så vidare.
// En ny granne måste bo inom radien från någon som redan är med (en kedja).
import { CONFIG } from './config.js';
import { getCoGroup, createCoGroup, setCoMember, saveSub, listMyInvites, answerInvite, addCoMembers } from './store.js';
import { haversineKm, roadKm, ringFor, kr } from './common.js';

export const coSettings = (s) => Object.assign({}, CONFIG.defaults.coShip, s.coShip || {});
export const coOn = (s) => !!coSettings(s).on;

// Koden: 6 tecken utan förväxlingsbara tecken (0/O, 1/I)
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => ABC[b % ABC.length]).join('');
export const cleanCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
export const validCode = (c) => /^[A-HJ-NP-Z2-9]{6}$/.test(c);

// Positionen sparas avrundad (ca 100 m) så att exakt adress inte syns för andra i gruppen
export const ptStr = (x) => (+x.lat).toFixed(3) + ',' + (+x.lng).toFixed(3);
export const ptOf = (p) => { const [lat, lng] = String(p || '').split(',').map(Number); return isFinite(lat) && isFinite(lng) ? { lat, lng } : null; };
// Stor bokstav först: "olle" → "Olle", "anna-karin" → "Anna-Karin"
export const cap = (w) => String(w || '').toLocaleLowerCase('sv').replace(/(^|[-\s])(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase('sv'));
export const firstName = (name) => cap(String(name || '').trim().split(/\s+/)[0].slice(0, 30)) || 'Granne';
// Gatan utan husnummer: "Storgatan 9 B" → "Storgatan"
export const streetName = (st) => String(st || '').replace(/\s+\d.*$/, '').trim().slice(0, 60);
// k = kundens avstånd från gården, så att gruppen kan räkna fram den lägsta frakten
const kmOf = (sub) => (sub.km != null && isFinite(sub.km) ? Math.round(sub.km * 10) / 10 : null);
export const memberEntry = (sub) => Object.assign({ n: firstName(sub.name), s: streetName(sub.street), p: ptStr(sub), a: (sub.status || 'aktiv') === 'aktiv', at: new Date().toISOString() }, kmOf(sub) != null ? { k: kmOf(sub) } : {});
export const whoText = (e) => cap(e.n) + (e.s ? ', ' + e.s : '');

export const members = (g) => Object.entries((g && g.m) || {}).map(([uid, e]) => Object.assign({ uid }, e));
// Antal som delar: medlemmar som är aktiva
export const activeCount = (g) => members(g).filter((e) => e.a !== false).length;
export const shareOf = (price, n) => Math.round((price || 0) / Math.max(1, n || 1));
export const shareWord = (n) => (n <= 1 ? 'hela frakten' : n === 2 ? 'halva frakten' : `1/${n} av frakten`);
export const unitWord = (s) => (coSettings(s).mode === 'bil' ? 'på väg' : 'fågelvägen');
export const radiusText = (s) => `${String(coSettings(s).radiusKm).replace('.', ',')} km ${unitWord(s)}`;

// Avstånd mellan två grannar enligt samfraktens inställning. Svarar inte ruttjänsten används fågelvägen.
export async function coDist(a, b, s) {
  const bird = haversineKm(a, b);
  if (coSettings(s).mode !== 'bil') return { km: bird, road: false };
  try { return { km: await roadKm(a, b), road: true }; } catch { return { km: bird, road: false }; }
}

// Bor punkten pt inom radien från någon i gruppen? skip = uid som inte ska räknas (en själv).
// Returnerar { ok, km, road, name } för närmaste medlem.
export async function nearestMember(g, pt, s, skip) {
  const R = coSettings(s).radiusKm;
  const list = members(g).filter((e) => e.uid !== skip).map((e) => Object.assign(e, { pt: ptOf(e.p) })).filter((e) => e.pt)
    .map((e) => Object.assign(e, { bird: haversineKm(pt, e.pt) })).sort((x, y) => x.bird - y.bird);
  if (!list.length) return null;
  let best = null;
  // Vägen är aldrig kortare än fågelvägen, så bara de närmaste behöver kontrolleras på väg
  for (const e of list.slice(0, 5)) {
    if (best && e.bird > best.km) break;
    const d = await coDist(pt, e.pt, s);
    if (!best || d.km < best.km) best = { km: d.km, road: d.road, name: e.n, uid: e.uid };
    if (best.km <= R) break;
  }
  best.name = cap(best.name);
  best.ok = best.km <= R + 0.05; // 50 m marginal för avrundningen
  return best;
}

// Frakt för ett avstånd (null om okänt eller utanför området)
export const priceForKm = (km, s) => { if (km == null) return null; const r = ringFor(km, s); return r ? r.price : null; };
// Lägsta frakten bland de aktiva i gruppen (extraKm = avstånd för fler som ska räknas in)
export function groupBase(g, s, own, extraKm = []) {
  const prices = members(g).filter((e) => e.a !== false).map((e) => priceForKm(e.k, s))
    .concat(extraKm.map((k) => priceForKm(k, s))).filter((p) => p != null);
  return Math.min(own, ...prices);
}
// Kundens egen frakt efter samfrakt. group = gruppen kunden är med i (eller null).
// Gruppen betalar den lägsta frakten bland medlemmarna och delar den lika.
export function myShipping(sub, s, group) {
  const r = ringFor(sub.km || 0, s), full = r ? r.price : (sub.shipping || 0);
  const inGroup = coOn(s) && group && group.m && group.m[sub.uid];
  const n = inGroup ? Math.max(1, activeCount(group)) : 1;
  const base = inGroup && n > 1 ? groupBase(group, s, full) : full;
  return { full, base, n, price: shareOf(base, n) };
}
// Text om hur frakten räknas: "halva frakten" eller "gruppens lägsta frakt, 29 kr, delat på 2"
export const baseText = (sh) => (sh.base < sh.full ? `Ni delar lika på den lägsta frakten i gruppen, ${kr(sh.base)}.` : `Ni betalar ${shareWord(sh.n)} var.`);

// Hämtar kundens grupp. Rensar en kod som inte längre gäller.
export async function myGroup(sub) {
  if (!sub || !sub.coGroup) return null;
  try {
    const g = await getCoGroup(sub.coGroup);
    if (g && g.m && g.m[sub.uid]) return g;
  } catch {}
  return null;
}

// Skapa en egen kod (en grupp där man är ensam tills en granne går med)
export async function createMyCode(sub) {
  for (let i = 0; i < 5; i++) {
    const gid = newCode();
    if (await getCoGroup(gid)) continue;
    await createCoGroup(gid, sub.uid, memberEntry(sub));
    await saveSub(sub.uid, { coGroup: gid });
    sub.coGroup = gid;
    return gid;
  }
  throw new Error('Kunde inte skapa en kod. Försök igen.');
}

// Gå med i en grupp. Kontrollerar avståndet. Lämnar ens gamla grupp om man var ensam där.
export async function joinGroup(sub, code, s) {
  code = cleanCode(code);
  if (!validCode(code)) throw new Error('Koden ska vara sex tecken, t.ex. K7P3QX.');
  if (code === sub.coGroup) throw new Error('Det är din egen kod. Skicka den till en granne.');
  const g = await getCoGroup(code);
  if (!g || !members(g).length) throw new Error('Koden finns inte. Kontrollera stavningen.');
  const near = await nearestMember(g, sub, s, sub.uid);
  if (!near || !near.ok) throw new Error(`Du bor för långt bort för samfrakt med den här gruppen. Närmaste granne i gruppen bor ca ${near ? near.km.toFixed(1).replace('.', ',') : '?'} km ${near && near.road ? 'på väg' : 'fågelvägen'} bort. Gränsen är ${radiusText(s)}.`);
  const old = await myGroup(sub);
  if (old && members(old).length > 1) throw new Error('Lämna din nuvarande samfrakt först.');
  await setCoMember(code, sub.uid, memberEntry(sub));
  if (old) await setCoMember(old.id, sub.uid, null);
  await saveSub(sub.uid, { coGroup: code });
  sub.coGroup = code;
  return { group: await getCoGroup(code), near };
}

export async function leaveGroup(sub) {
  if (sub.coGroup) { try { await setCoMember(sub.coGroup, sub.uid, null); } catch {} }
  await saveSub(sub.uid, { coGroup: '' });
  sub.coGroup = '';
}

// Uppdatera sin rad i gruppen (namn, position, aktiv) efter en ändring
export async function syncMember(sub) {
  if (!sub || !sub.coGroup) return;
  try { const g = await getCoGroup(sub.coGroup); if (g && g.m && g.m[sub.uid]) await setCoMember(sub.coGroup, sub.uid, memberEntry(sub)); } catch {}
}

/* ── förslag om samfrakt ──
   Admin föreslår två grannar. Båda godkänner på potatiskontot. När båda sagt ja
   går var och en in i gruppen (target) nästa gång de öppnar kontot, eller när admin
   öppnar adminsidan. Den som säger nej stänger förslaget. */
export const inviteOther = (v, uid) => v.uids.find((u) => u !== uid);
export const inviteDone = (v) => !v.declined && v.uids.every((u) => v.acc && v.acc[u]);
export const inviteOpen = (v) => !v.declined && !inviteDone(v);

// Går in i gruppen med koden gid (skapar den om ingen har gått in än)
export async function joinTarget(sub, gid) {
  const old = await myGroup(sub);
  if (old && old.id === gid) return;
  const g = await getCoGroup(gid);
  if (g) await setCoMember(gid, sub.uid, memberEntry(sub));
  else { try { await createCoGroup(gid, sub.uid, memberEntry(sub)); } catch { await setCoMember(gid, sub.uid, memberEntry(sub)); } }
  if (old) await setCoMember(old.id, sub.uid, null);
  await saveSub(sub.uid, { coGroup: gid });
  sub.coGroup = gid;
}
// Kundens förslag. Går in i grupper där båda redan sagt ja. Returnerar { open, joined }.
export async function myInvites(sub) {
  let list = [];
  try { list = await listMyInvites(sub.uid); } catch { return { open: [], joined: [] }; }
  const joined = [];
  for (const v of list.filter(inviteDone)) {
    if (sub.coGroup === v.target || (sub.status || 'aktiv') === 'uppsagd') continue;
    if (v.doneAt && sub.coGroup) continue; // redan klart, kunden har bytt grupp eller lämnat sedan dess
    try { await joinTarget(sub, v.target); joined.push(v); } catch {}
  }
  return { open: list.filter(inviteOpen).sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || '')), joined };
}
export async function answer(sub, v, yes) {
  await answerInvite(v.id, sub.uid, yes, yes ? Object.assign({ n: firstName(sub.name), st: streetName(sub.street), p: ptStr(sub) }, kmOf(sub) != null ? { k: kmOf(sub) } : {}) : null);
  if (!yes) { v.declined = sub.uid; return v; }
  v.acc = Object.assign({}, v.acc, { [sub.uid]: true });
  if (inviteDone(v)) {
    // Den som svarar sist lägger in båda i gruppen, så att samfrakten gäller direkt
    const other = inviteOther(v, sub.uid), oi = (v.info || {})[other] || {};
    const entries = { [sub.uid]: memberEntry(sub) };
    if (oi.p) entries[other] = Object.assign({ n: cap(oi.n) || 'Granne', s: oi.st || '', p: oi.p, a: true, at: new Date().toISOString() }, oi.k != null ? { k: oi.k } : {});
    const old = await myGroup(sub);
    try { await addCoMembers(v.target, entries, v.id); } catch { await joinTarget(sub, v.target); return v; }
    if (old && old.id !== v.target) await setCoMember(old.id, sub.uid, null);
    await saveSub(sub.uid, { coGroup: v.target }); sub.coGroup = v.target;
  }
  return v;
}
// Om förslaget går igenom: hur många som delar och kundens nya frakt. v.k = { uid: km } från admin.
export async function inviteShare(v, sub, s) {
  let g = null; try { g = await getCoGroup(v.target); } catch {}
  const set = new Set(members(g).filter((e) => e.a !== false).map((e) => e.uid));
  v.uids.forEach((u) => set.add(u));
  const full = myShipping(sub, s, null).full;
  const otherKm = v.uids.filter((u) => u !== sub.uid).map((u) => (v.k || {})[u] ?? ((v.info || {})[u] || {}).k).filter((k) => k != null);
  const base = groupBase(g, s, full, otherKm), n = set.size;
  return { n, full, base, price: shareOf(base, n) };
}

/* ── mejltexter (används av adminsidan) ── */
const kontoLink = () => new URL('../koppotatis/konto.html#co', location.href).href;
export function inviteMail({ name, km, full, share, n }, appName) {
  return {
    subject: 'Dela frakten med en granne',
    body: `Hej ${firstName(name)}!\n\nEn annan kund bor ca ${String(km).replace('.', ',')} km från dig. Om ni går ihop delar ni lika på den lägsta frakten bland er. Du betalar då ${share} kr i månaden i stället för ${full} kr${n > 2 ? ` (ni blir ${n} som delar)` : ''}.\n\nJu fler grannar som går med, desto lägre frakt: tre grannar betalar en tredjedel var, fyra en fjärdedel, och så vidare.\n\nSvara ja eller nej på ditt potatiskonto:\n${kontoLink()}\n\nNär ni båda har sagt ja ser ni varandras förnamn och gata.\n\nHälsningar\n${appName}`,
  };
}
export function doneMail({ name, others, full, share, code }, appName) {
  return {
    subject: 'Nu delar ni frakten',
    body: `Hej ${firstName(name)}!\n\nNu delar du frakten med ${others}. Din frakt blir ${share} kr i månaden i stället för ${full} kr.\n\nFler grannar kan gå med med koden ${code}. Ju fler ni är, desto lägre frakt.\n\nDitt potatiskonto:\n${kontoLink()}\n\nHälsningar\n${appName}`,
  };
}

export const shareLink = (code) => new URL('prenumerera.html?samfrakt=' + code, location.href).href;
export const coPriceText = (x) => (x.n > 1 ? `${kr(x.price)} (${kr(x.full)} delat på ${x.n})` : kr(x.full));
