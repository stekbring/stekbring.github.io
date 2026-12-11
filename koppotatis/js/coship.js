// Samfrakt: grannar som går ihop delar lika på frakten.
// 2 i gruppen = halva frakten var, 3 = en tredjedel var, och så vidare.
// En ny granne måste bo inom radien från någon som redan är med (en kedja).
import { CONFIG } from './config.js';
import { getCoGroup, createCoGroup, setCoMember, saveSub } from './store.js';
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
export const firstName = (name) => String(name || '').trim().split(/\s+/)[0].slice(0, 30) || 'Granne';
export const memberEntry = (sub) => ({ n: firstName(sub.name), p: ptStr(sub), a: (sub.status || 'aktiv') === 'aktiv', at: new Date().toISOString() });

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
  best.ok = best.km <= R + 0.05; // 50 m marginal för avrundningen
  return best;
}

// Kundens egen frakt efter samfrakt. group = gruppen kunden är med i (eller null).
export function myShipping(sub, s, group) {
  const r = ringFor(sub.km || 0, s), full = r ? r.price : (sub.shipping || 0);
  const inGroup = coOn(s) && group && group.m && group.m[sub.uid];
  const n = inGroup ? Math.max(1, activeCount(group)) : 1;
  return { full, n, price: shareOf(full, n) };
}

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

export const shareLink = (code) => new URL('prenumerera.html?samfrakt=' + code, location.href).href;
export const coPriceText = (x) => (x.n > 1 ? `${kr(x.price)} (${kr(x.full)} delat på ${x.n})` : kr(x.full));
