// Exempeldata för demoläget, så att man kan klicka runt direkt.
const IMG = {"horlurar": "PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgMjAwIiB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCI+PGcgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMWQxZDFiIiBzdHJva2Utd2lkdGg9IjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTQ4IDExOCBWMTAwIGE1MiA1MiAwIDAgMSAxMDQgMCBWMTE4Ii8+PHJlY3QgeD0iMzYiIHk9IjExMCIgd2lkdGg9IjI2IiBoZWlnaHQ9IjQ2IiByeD0iMTEiLz48cmVjdCB4PSIxMzgiIHk9IjExMCIgd2lkdGg9IjI2IiBoZWlnaHQ9IjQ2IiByeD0iMTEiLz48cGF0aCBkPSJNNjIgMTI0IGgtNiBNMTM4IDEyNCBoNiIvPjwvZz48L3N2Zz4=", "kaffebryggare": "PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgMjAwIiB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCI+PGcgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMWQxZDFiIiBzdHJva2Utd2lkdGg9IjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTU2IDM2IEgxMzggVjU4IEg1NiBaIi8+PHBhdGggZD0iTTEyNiA1OCBWMTUwIi8+PHBhdGggZD0iTTUwIDE2NCBIMTUwIi8+PHBhdGggZD0iTTYwIDU4IEw3NCA4NiBIMTE4IEwxMzIgNTgiLz48cGF0aCBkPSJNNzAgMTEwIEgxMTIgUTExOCAxMTAgMTE2IDExOCBMMTEwIDE1NiBINzIgTDY2IDExOCBRNjQgMTEwIDcwIDExMCBaIi8+PHBhdGggZD0iTTExMiAxMjIgUTEyOCAxMjQgMTI0IDE0MCBRMTIyIDE0OCAxMTIgMTQ4Ii8+PHBhdGggZD0iTTg0IDkyIFYxMDAiLz48L2c+PC9zdmc+", "troja": "PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgMjAwIiB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCI+PGcgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMWQxZDFiIiBzdHJva2Utd2lkdGg9IjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTc0IDQ0IEw0OCA1NCBMMjggOTggTDQ2IDEwNiBMNTggODIgVjE2MCBIMTQyIFY4MiBMMTU0IDEwNiBMMTcyIDk4IEwxNTIgNTQgTDEyNiA0NCBRMTAwIDY0IDc0IDQ0IFoiLz48cGF0aCBkPSJNNTggMTQ4IEgxNDIgTTg2IDQ2IFExMDAgNTYgMTE0IDQ2Ii8+PC9nPjwvc3ZnPg==", "ryggsack": "PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgMjAwIiB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCI+PGcgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMWQxZDFiIiBzdHJva2Utd2lkdGg9IjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTYyIDY0IFE2MiA0MCAxMDAgNDAgUTEzOCA0MCAxMzggNjQgVjE1NiBRMTM4IDE2NiAxMjggMTY2IEg3MiBRNjIgMTY2IDYyIDE1NiBaIi8+PHBhdGggZD0iTTg0IDQwIFE4NCAyNiAxMDAgMjYgUTExNiAyNiAxMTYgNDAiLz48cmVjdCB4PSI3NCIgeT0iMTEyIiB3aWR0aD0iNTIiIGhlaWdodD0iMzYiIHJ4PSI4Ii8+PHBhdGggZD0iTTc0IDEyNCBIMTI2Ii8+PGNpcmNsZSBjeD0iMTAwIiBjeT0iODAiIHI9IjkiLz48L2c+PC9zdmc+", "kamera": "PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgMjAwIiB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCI+PGcgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMWQxZDFiIiBzdHJva2Utd2lkdGg9IjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHJlY3QgeD0iMzQiIHk9IjY0IiB3aWR0aD0iMTMyIiBoZWlnaHQ9IjkwIiByeD0iMTIiLz48cGF0aCBkPSJNNzIgNjQgTDgyIDQ2IEgxMTggTDEyOCA2NCIvPjxjaXJjbGUgY3g9IjEwMCIgY3k9IjEwOCIgcj0iMjYiLz48Y2lyY2xlIGN4PSIxMDAiIGN5PSIxMDgiIHI9IjEyIi8+PHBhdGggZD0iTTE0NiA4MCBoNCIvPjwvZz48L3N2Zz4=", "ljus": "PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgMjAwIiB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCI+PGcgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMWQxZDFiIiBzdHJva2Utd2lkdGg9IjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHJlY3QgeD0iNzAiIHk9Ijg2IiB3aWR0aD0iNjAiIGhlaWdodD0iNzgiIHJ4PSI2Ii8+PHBhdGggZD0iTTEwMCA4NiBWNzQiLz48cGF0aCBkPSJNMTAwIDMwIFExMTggNTIgMTAwIDcwIFE4MiA1MiAxMDAgMzAgWiIvPjxwYXRoIGQ9Ik03MCAxMDQgSDEzMCIvPjwvZz48L3N2Zz4=", "bok": "PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgMjAwIiB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCI+PGcgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMWQxZDFiIiBzdHJva2Utd2lkdGg9IjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTEwMCA1NiBRNzYgNDIgNDAgNDYgVjE1MCBRNzYgMTQ2IDEwMCAxNjAgUTEyNCAxNDYgMTYwIDE1MCBWNDYgUTEyNCA0MiAxMDAgNTYgWiIvPjxwYXRoIGQ9Ik0xMDAgNTYgVjE2MCIvPjxwYXRoIGQ9Ik01NiA3MiBRNzQgNzAgODggNzYgTTU2IDkyIFE3NCA5MCA4OCA5NiBNMTEyIDc2IFExMjYgNzAgMTQ0IDcyIE0xMTIgOTYgUTEyNiA5MCAxNDQgOTIiLz48L2c+PC9zdmc+", "sko": "PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgMjAwIiB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCI+PGcgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMWQxZDFiIiBzdHJva2Utd2lkdGg9IjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTI0IDEzNiBRMjIgMTEyIDM0IDEwNCBMNjYgOTYgUTg0IDkyIDkyIDc2IEwxMDQgNzAgUTExOCA5OCAxNTAgMTA0IFExNzYgMTEwIDE3OCAxMzIgVjE0MCBIMjQgWiIvPjxwYXRoIGQ9Ik0yNCAxNDAgUTI0IDE1MiAzNiAxNTIgSDE3MCBRMTc4IDE1MiAxNzggMTQwIi8+PHBhdGggZD0iTTk2IDg4IEwxMDggOTQgTTkwIDk4IEwxMDQgMTA0Ii8+PHBhdGggZD0iTTY2IDEyMCBIMTUwIi8+PC9nPjwvc3ZnPg=="};

export async function seed({ db, auth }) {
  const t = Date.now();
  const day = 86400000;
  const anna = auth.newDemoUser('Anna Lind');
  const erik = auth.newDemoUser('Erik');
  const olle = auth.newDemoUser('Olle Ekbring');
  const people = [
    [anna, 'ANNA42', 'anna', '03-14'],
    [erik, 'ERIK77', 'erik', '12-02'],
    [olle, 'OLLE23', 'olle', '10-08'],
  ];
  const ops = [];
  const set = (path, data) => ops.push({ type: 'set', path, data });
  for (const [u, code, un, bday] of people) {
    set('users/' + u.uid, { name: u.displayName, username: un, profileCode: code, email: u.email, theme: 'auto', avatar: null, bio: '', birthday: bday, lastList: null, createdAt: t });
    set('profiles/' + code, { uid: u.uid, name: u.displayName, username: un, avatar: null, bio: '', birthday: bday, lists: [], updatedAt: t });
    set('usernames/' + un, { uid: u.uid, email: u.email });
  }
  for (const [k, v] of Object.entries(IMG)) set('images/demo_' + k, { owner: olle.uid, mime: 'image/svg+xml', data: v, at: t });
  const theme = (accent) => ({ accent, bg: 'standard', font: 'galleri', layout: 'grid', cols: 2, display: 'both', show: { price: true, store: true, fields: true, note: true } });
  const list = (id, owner, code, name, title, accent, extra = {}) => {
    set('lists/' + id, { owner: owner.uid, ownerName: name, ownerCode: code, members: [owner.uid], memberNames: { [owner.uid]: name }, invited: [], viewers: [], title, description: '', date: null, cover: null, coverColor: accent, theme: theme(accent), visibility: 'profile', forOther: null, revealAt: null, shareCode: id.toUpperCase().slice(0, 7), reservationEpoch: 1, sortMode: 'manual', itemCount: 0, createdAt: t, updatedAt: t, deletedAt: null, ...extra });
    set('shareCodes/' + id.toUpperCase().slice(0, 7), { type: 'list', id, owner: owner.uid });
  };
  list('juldemo', olle, 'OLLE23', 'Olle Ekbring', 'Jul 2026', '#24453a', { date: new Date('2026-12-24').getTime(), description: 'Reservera det du köper, så blir det inga dubbletter.' });
  list('fodelsedagdemo', olle, 'OLLE23', 'Olle Ekbring', 'Födelsedag', '#1f3a5f', { createdAt: t + 1 });
  list('annasjul', anna, 'ANNA42', 'Anna Lind', 'Annas jul', '#7a2e2e', { date: new Date('2026-12-24').getTime() });
  const items = [
    ['juldemo', 'Sony WH-1000XM5', 'horlurar', 3990, 'elgiganten.se', [['Färg', 'Svart', ['Svart', 'Silver', 'Midnattsblå']]], true, true, 'Brusreducerande, helst svarta.'],
    ['juldemo', 'Moccamaster KBG Select', 'kaffebryggare', 3290, 'cervera.se', [['Färg', 'Matt svart', ['Matt svart', 'Polerad silver', 'Röd']]], false, false, ''],
    ['juldemo', 'Merinotröja, rund hals', 'troja', 1190, 'arket.com', [['Färg', 'Mörkblå', ['Mörkblå', 'Grå', 'Svart']], ['Storlek', 'M', ['S', 'M', 'L', 'XL']]], false, false, ''],
    ['juldemo', 'Kånken ryggsäck', 'ryggsack', 1100, 'fjallraven.com', [['Färg', 'Frost Green', []], ['Volym', '16 l', []]], false, false, ''],
    ['juldemo', 'Instax Mini 12', 'kamera', 999, 'kjell.com', [['Färg', 'Pastellblå', []]], false, false, ''],
    ['juldemo', 'Doftljus, stort', 'ljus', 495, 'designtorget.se', [['Doft', 'Fikon och ceder', []]], false, false, ''],
    ['fodelsedagdemo', 'Löparskor', 'sko', 1599, 'stadium.se', [['Storlek', '43', []]], false, false, 'Neutrala, inte för mjuka.'],
    ['annasjul', 'En bra deckare', 'bok', 249, 'adlibris.com', [], false, false, 'Gärna svensk.'],
    ['annasjul', 'Doftljus', 'ljus', 395, 'designtorget.se', [['Doft', 'Vanilj', []]], true, false, ''],
  ];
  const counts = {};
  items.forEach(([lid, title, img, price, store, fields, starred, groupGift, note], i) => {
    counts[lid] = (counts[lid] || 0) + 1;
    set(`lists/${lid}/items/demo${i}`, {
      title, image: 'img:demo_' + img, images: [], imgFit: 'contain',
      links: [{ url: 'https://' + store + '/', store, price, currency: 'SEK' }],
      price, currency: 'SEK', fields: fields.map(([k, v, opts]) => ({ k, v, opts })), qty: 1, starred, groupGift, note,
      status: 'open', linkCheck: null, order: i, createdAt: t - i * 1000, updatedAt: t, deletedAt: null, addedBy: lid === 'annasjul' ? anna.uid : olle.uid,
    });
  });
  for (const [lid, n] of Object.entries(counts)) ops.push({ type: 'update', path: 'lists/' + lid, data: { itemCount: n } });
  // Anna har reserverat kaffebryggaren på Olles lista (Olle ser det inte)
  set('lists/juldemo/reservations/demo1__' + anna.uid, { itemId: 'demo1', byUid: anna.uid, byName: 'Anna', qty: 1, kind: 'full', amount: null, epoch: 1, at: t });
  set('lists/juldemo/reservations/demo0__' + erik.uid, { itemId: 'demo0', byUid: erik.uid, byName: 'Erik', qty: 1, kind: 'part', amount: 1000, epoch: 1, at: t });
  // Olle följer Annas lista och Annas profil, Anna följer Olles julista
  set(`lists/annasjul/followers/${olle.uid}`, { name: 'Olle Ekbring', at: t });
  set(`users/${olle.uid}/following/annasjul`, { listId: 'annasjul', title: 'Annas jul', ownerName: 'Anna Lind', ownerCode: 'ANNA42', cover: null, coverColor: '#7a2e2e', date: new Date('2026-12-24').getTime(), at: t, lastSeen: t - 2 * day });
  set(`profiles/ANNA42/followers/${olle.uid}`, { name: 'Olle Ekbring', at: t });
  set(`users/${olle.uid}/followingProfiles/ANNA42`, { code: 'ANNA42', name: 'Anna Lind', avatar: null, at: t });
  set(`lists/juldemo/followers/${anna.uid}`, { name: 'Anna Lind', at: t });
  set(`users/${anna.uid}/following/juldemo`, { listId: 'juldemo', title: 'Jul 2026', ownerName: 'Olle Ekbring', ownerCode: 'OLLE23', cover: null, coverColor: '#24453a', date: null, at: t, lastSeen: t });
  set(`users/${olle.uid}/inbox/demo1`, { type: 'new_item', listId: 'annasjul', listTitle: 'Annas jul', text: 'Doftljus', fromUid: anna.uid, fromName: 'Anna Lind', fromCode: 'ANNA42', at: t - 3600000, read: false });
  set(`users/${olle.uid}/inbox/demo2`, { type: 'nudge', text: 'vill gärna se din önskelista', fromUid: erik.uid, fromName: 'Erik', fromCode: 'ERIK77', at: t - 7200000, read: false });
  // Secret Santa
  set('santaCodes/FAMILJ', { gid: 'santademo' });
  set('santas/santademo', { name: 'Familjens julklappslek', date: new Date('2026-12-24').getTime(), budget: '300 kr', owner: olle.uid, ownerName: 'Olle Ekbring', joinCode: 'FAMILJ', members: { [olle.uid]: { name: 'Olle Ekbring', listId: 'juldemo', listTitle: 'Jul 2026' }, [anna.uid]: { name: 'Anna Lind', listId: 'annasjul', listTitle: 'Annas jul' }, [erik.uid]: { name: 'Erik', listId: null, listTitle: null } }, memberIds: [olle.uid, anna.uid, erik.uid], drawn: false, createdAt: t });
  set('meta/seed', { at: t });
  await db.batch(ops);
  // profilernas listsammanfattning
  await db.update('profiles/OLLE23', { lists: [
    { id: 'juldemo', title: 'Jul 2026', cover: null, coverColor: '#24453a', count: 6, date: new Date('2026-12-24').getTime(), forOther: null },
    { id: 'fodelsedagdemo', title: 'Födelsedag', cover: null, coverColor: '#1f3a5f', count: 1, date: null, forOther: null },
  ] });
  await db.update('profiles/ANNA42', { lists: [{ id: 'annasjul', title: 'Annas jul', cover: null, coverColor: '#7a2e2e', count: 2, date: new Date('2026-12-24').getTime(), forOther: null }] });
  await db.update('users/' + olle.uid, { lastList: 'juldemo' });
}
