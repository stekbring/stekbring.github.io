// Följer (aktivitet), profiler, reserverat, Secret Santa, papperskorg, arkiv, inställningar, hjälp.
import * as api from '../api.js';
import { state, go, genitive } from '../state.js';
import { $, $$, esc, icon, toast, errorToast, openSheet, confirmBox, promptBox, imgTag, hydrate, fmtPrice, toLocal, priceText, priceOrder, setPriceOrder, fmtDate, untilText, daysUntil, timeAgo, avatarHtml, contrastOn, compressImage, pickFile, copyText, dateInput, fromDateInput, menu } from '../ui.js';
import { requireLogin, loginSheet } from './auth.js';
import { logos, openCode } from './lists.js';
import { openShareProfile, openShareList } from '../share.js';
import { chooseList } from './item.js';

const top = (title, back = true) => `<header class="top">${back ? `<button class="icon-btn" data-back aria-label="Tillbaka">${icon('back', 19)}</button>` : title ? '' : `<a class="brand" href="#/">${logos()}<b>Olles lista</b></a>`}${title ? `<h1 style="font-size:${back ? 30 : 40}px;flex:1;margin-left:${back ? 6 : 0}px">${esc(title)}</h1>` : ''}<div class="top-actions" data-ta></div></header>`;
const bindBack = (el, fallback = '#/') => $('[data-back]', el)?.addEventListener('click', () => (history.length > 1 ? history.back() : go(fallback)));
const needLogin = async (el, reason) => {
  if (api.isReal()) return true;
  el.innerHTML = `${top('', false)}<div class="empty"><div class="big">Logga in</div><p>${esc(reason)}</p><button class="btn primary" data-login>${icon('login', 18)} Logga in</button></div>`;
  $('[data-login]', el).onclick = async () => { if (await loginSheet()) go(location.hash); };
  return false;
};
const listCard = (l, i, extra = '') => {
  const c = l.coverColor || '#24453a';
  return `<a class="listcard ${l.cover ? 'has-cover' : ''}" href="#/l/${l.id || l.listId}" style="--i:${i};--c:${esc(c)};--oc:${contrastOn(c)}">
    ${l.cover ? imgTag(l.cover, { cls: 'bg', fit: 'cover', alt: '' }) : l.buy ? `<span class="li li-cart">${icon('cart', 44, 1.4)}</span>` : '<img class="li" src="icons/ikon-A-mork-transparent.png" alt="">'}
    ${extra}<div class="lt">${esc(l.title)}</div><div class="lm">${[l.ownerName ? esc(l.ownerName) : '', l.count != null ? `${l.count} ${l.buy ? (l.count === 1 ? 'sak' : 'saker') : 'önskningar'}` : '', l.date ? untilText(l.date) : ''].filter(Boolean).join(' · ')}</div></a>`;
};

// ── Följer: aktivitet, påminnelser, listor och personer ──
export async function followingPage(el) {
  if (!(await needLogin(el, 'Logga in för att följa andras listor.'))) return;
  el.innerHTML = `${top('Följer', false)}
    <div class="pad"><form class="input-group" data-find><span aria-hidden="true">${icon('search', 18)}</span><input placeholder="Ange profilkod eller listkod" aria-label="Profilkod" autocapitalize="characters"><button class="btn sm primary">Hitta</button></form></div>
    <div data-soon></div>
    <div class="h-sec"><h2>Aktivitet</h2><button class="btn sm ghost" data-readall>Markera som läst</button></div><div class="feed" data-feed></div>
    <div class="h-sec"><h2>Personer</h2></div><div class="people" data-people></div>
    <div class="h-sec"><h2>Listor du följer</h2></div><div class="cards" data-lists></div>`;
  $('[data-find]', el).onsubmit = (e) => { e.preventDefault(); openCode($('input', e.target).value); };
  const st = { inbox: [], following: [], people: [], profiles: {} };
  const renderFeed = () => {
    const f = $('[data-feed]', el);
    if (!st.inbox.length) { f.innerHTML = `<p class="muted small" style="margin:0 2px">Här dyker det upp när någon du följer lägger till önskningar, bjuder in dig eller ber om din lista.</p>`; return; }
    f.innerHTML = st.inbox.map((n, i) => feedItem(n, i)).join('');
    $$('[data-n]', f).forEach((a) => (a.onclick = (e) => { e.preventDefault(); onFeed(st.inbox.find((x) => x.id === a.dataset.n)); }));
  };
  const renderSoon = () => {
    const soon = [];
    for (const l of st.following) { const d = daysUntil(l.date); if (d != null && d >= 0 && d <= 21) soon.push({ d, html: `<a class="feed-item" href="#/l/${l.listId}">${icon('calendar', 22)}<div class="ft"><b>${esc(l.title)}</b> ${untilText(l.date)}<small>${esc(l.ownerName)} · ${fmtDate(l.date)}</small></div>${icon('right', 18)}</a>` }); }
    for (const p of st.people) {
      const pr = st.profiles[p.code]; if (!pr?.birthday) continue;
      const [mm, dd] = pr.birthday.split('-').map(Number); if (!mm || !dd) continue;
      const nowD = new Date(); let b = new Date(nowD.getFullYear(), mm - 1, dd, 12); if (daysUntil(b.getTime()) < 0) b = new Date(nowD.getFullYear() + 1, mm - 1, dd, 12);
      const d = daysUntil(b.getTime());
      if (d <= 30) soon.push({ d, html: `<a class="feed-item" href="#/p/${esc(p.code)}">${icon('gift', 22)}<div class="ft"><b>${esc(genitive(pr.name))}</b> födelsedag ${untilText(b.getTime())}<small>${fmtDate(b.getTime()).replace(/ \d{4}$/, '')}</small></div>${icon('right', 18)}</a>` });
    }
    soon.sort((a, b) => a.d - b.d);
    $('[data-soon]', el).innerHTML = soon.length ? `<div class="h-sec"><h2>Snart</h2></div><div class="feed">${soon.map((s) => s.html).join('')}</div>` : '';
  };
  const renderPeople = () => {
    $('[data-people]', el).innerHTML = st.people.length ? st.people.map((p, i) => `<a class="person" href="#/p/${esc(p.code)}" style="animation-delay:${i * 40}ms">${avatarHtml(p.name, st.profiles[p.code]?.avatar || p.avatar, 60)}<span>${esc(p.name.split(' ')[0])}</span></a>`).join('')
      : `<p class="muted small" style="margin:0">Skriv in någons profilkod ovan för att följa dem.</p>`;
    hydrate($('[data-people]', el));
  };
  const renderLists = async () => {
    const box = $('[data-lists]', el);
    if (!st.following.length) { box.innerHTML = `<p class="muted small" style="margin:0 2px;grid-column:1/-1">Du följer inga listor än. Öppna en lista du fått länk till och tryck Följ.</p>`; return; }
    const lists = await Promise.all(st.following.map(async (f) => { try { return { f, l: await api.getList(f.listId) }; } catch { return { f, l: null }; } }));
    box.innerHTML = lists.map(({ f, l }, i) => {
      const fresh = l && l.updatedAt > (f.lastSeen || 0) + 1000;
      return listCard({ listId: f.listId, title: l?.title || f.title, ownerName: l ? (l.forOther || l.ownerName) : f.ownerName, cover: l?.cover ?? f.cover, coverColor: l?.theme?.accent || l?.coverColor || f.coverColor, count: l?.itemCount, date: l?.date ?? f.date }, i, fresh ? '<span class="new">Nytt</span>' : '');
    }).join('');
    hydrate(box);
  };
  const u1 = api.watchInbox((n) => { st.inbox = n; renderFeed(); });
  const u2 = api.watchFollowing((f) => { st.following = f; renderSoon(); renderLists(); });
  const u3 = api.watchFollowingProfiles(async (p) => {
    st.people = p;
    await Promise.all(p.map(async (x) => { if (!st.profiles[x.code]) st.profiles[x.code] = await api.getProfile(x.code).catch(() => null); }));
    renderPeople(); renderSoon();
  });
  $('[data-readall]', el).onclick = () => api.markInboxRead(st.inbox).catch(errorToast);
  return () => { u1(); u2(); u3(); api.markInboxRead(st.inbox).catch(() => {}); };
}
function feedItem(n, i) {
  const ic = { new_item: 'gift', nudge: 'heart', invite: 'users', access: 'lock', santa: 'gift' }[n.type] || 'bell';
  const txt = {
    new_item: `<b>${esc(n.fromName)}</b> lade till <b>${esc(n.text)}</b> i ${esc(n.listTitle)}`,
    nudge: `<b>${esc(n.fromName)}</b> ${esc(n.text)}`,
    invite: `<b>${esc(n.fromName)}</b> bjöd in dig att skriva i <b>${esc(n.listTitle)}</b>`,
    access: `<b>${esc(n.fromName)}</b> gav dig tillgång till <b>${esc(n.listTitle)}</b>`,
    santa: `${esc(n.text)}`,
  }[n.type] || esc(n.text);
  return `<a class="feed-item ${n.read ? '' : 'unread'}" href="#" data-n="${n.id}" style="--i:${Math.min(i, 12)}">${avatarHtml(n.fromName, null, 40)}<div class="ft">${txt}<small>${icon(ic, 12)} ${timeAgo(n.at)}</small></div>${icon('right', 18)}</a>`;
}
async function onFeed(n) {
  if (!n) return;
  api.markInboxRead([n]).catch(() => {});
  if (n.type === 'nudge') {
    const pick = await menu([{ label: 'Dela en av mina listor', k: 'share', icon: 'share' }, { label: `Visa ${genitive(n.fromName)} profil`, k: 'prof', icon: 'user' }, { label: 'Ta bort', k: 'del', icon: 'trash', danger: true }]);
    if (pick?.k === 'share') { const l = state.lists.length === 1 ? state.lists[0] : await chooseList(state.lists, 'Vilken lista vill du dela?'); if (l) openShareList(l); }
    if (pick?.k === 'prof' && n.fromCode) go('#/p/' + n.fromCode);
    if (pick?.k === 'del') api.deleteInbox(n.id);
  } else if (n.type === 'santa') go('#/santa/' + n.gid);
  else if (n.listId) go('#/l/' + n.listId);
}

// ── profil (någon annans) ──
export async function profilePage(el, m) {
  const c = api.cleanCode(m[1]);
  if (api.user?.profileCode === c) return mePage(el);
  el.innerHTML = `${top('')}<div class="empty"><p>Laddar…</p></div>`;
  bindBack(el);
  const st = { following: false };
  const render = (p) => {
    if (!p) { el.innerHTML = `${top('')}<div class="empty"><div class="big">Hittade ingen profil</div><p>Kolla att koden är rätt.</p></div>`; bindBack(el); return; }
    el.innerHTML = `${top('')}
      <div class="profile-head">${avatarHtml(p.name, p.avatar, 96)}<h1>${esc(p.name)}</h1>${p.username ? `<div class="handle">@${esc(p.username)}</div>` : ''}${p.bio ? `<p class="muted" style="margin:0;max-width:420px">${esc(p.bio)}</p>` : ''}
        <div class="row wrap" style="justify-content:center;margin-top:8px">
          <button class="btn ${st.following ? '' : 'primary'}" data-follow>${st.following ? icon('check', 18) + ' Följer' : icon('plus', 18) + ' Följ'}</button>
          <button class="btn" data-nudge>${icon('heart', 18)} Be om en lista</button>
          <button class="icon-btn" data-share aria-label="Dela profilen">${icon('share', 18)}</button>
        </div></div>
      <div class="h-sec"><h2>Listor</h2></div>
      <div class="cards">${(p.lists || []).length ? p.lists.map((l, i) => listCard({ ...l, ownerName: l.forOther ? 'åt ' + l.forOther : '' }, i)).join('') : `<p class="muted" style="grid-column:1/-1">${esc(p.name.split(' ')[0])} har inga listor på profilen än.</p>`}</div>`;
    bindBack(el); hydrate(el);
    $('[data-share]', el).onclick = () => openShareProfile(p, c);
    $('[data-follow]', el).onclick = async () => {
      if (!(await requireLogin('Logga in för att följa ' + p.name + '.'))) return;
      try { if (st.following) { await api.unfollowProfile(c); toast('Du följer inte ' + p.name + ' längre'); } else { await api.followProfile(p, c); toast('Du följer ' + p.name); } } catch (e) { errorToast(e); }
    };
    $('[data-nudge]', el).onclick = async () => {
      if (!(await requireLogin('Logga in för att be om en lista.'))) return;
      try { await api.nudge(p); toast(p.name.split(' ')[0] + ' får en knuff'); } catch (e) { errorToast(e); }
    };
  };
  let prof = null;
  const u1 = api.watchProfile(c, (p) => { prof = p; render(p); });
  const u2 = api.watchFollowingProfiles((list) => { st.following = list.some((x) => x.code === c); if (prof) render(prof); });
  return () => { u1(); u2(); };
}

// ── min profil ──
export async function mePage(el) {
  if (!(await needLogin(el, 'Logga in för att se din profil.'))) return;
  const render = (u) => {
    if (!u) return;
    el.innerHTML = `${top('', false)}
      <div class="profile-head">
        <button class="avatar" data-avatar aria-label="Byt profilbild" style="border:0;padding:0;width:96px;height:96px;font-size:36px">${u.avatar ? imgTag(u.avatar, { alt: '' }) : esc((u.name || '?').split(' ').map((w) => w[0]).slice(0, 2).join(''))}</button>
        <h1>${esc(u.name)}</h1>${u.username ? `<div class="handle">@${esc(u.username)}</div>` : ''}
        <div class="label" style="margin-top:6px">Din profilkod</div>
        <button class="code-big" data-code style="border:0;cursor:pointer">${esc(u.profileCode)}</button>
        <div class="row wrap" style="justify-content:center"><button class="btn primary" data-share>${icon('qr', 18)} Visa QR och dela</button></div>
      </div>
      <div class="h-sec"><h2>Mina listor</h2><button class="btn sm ghost" data-new>${icon('plus', 16)} Ny</button></div>
      <div class="cards" data-mylists></div>
      <div class="h-sec"><h2>Mer</h2></div>
      <div class="menu-group">
        <a href="#/santa">${icon('gift', 20)} Secret Santa<span class="chev">${icon('right', 18)}</span></a>
        <a href="#/arkiv">${icon('archive', 20)} Mina gåvor (köpt och fått)<span class="chev">${icon('right', 18)}</span></a>
        <a href="#/papperskorg">${icon('trash', 20)} Papperskorgen<span class="chev">${icon('right', 18)}</span></a>
        <a href="#/installningar">${icon('settings', 20)} Inställningar<span class="chev">${icon('right', 18)}</span></a>
        <a href="#/hjalp">${icon('phone', 20)} Appen på hemskärmen och genvägar<span class="chev">${icon('right', 18)}</span></a>
        <button data-logout>${icon('logout', 20)} Logga ut</button>
      </div>
      ${api.isDemo() ? `<div class="h-sec"><h2>Demoläge</h2></div><div class="menu-group"><button data-switch>${icon('users', 20)} Byt demo-användare</button><button data-reset style="color:var(--danger)">${icon('refresh', 20)} Återställ demodata</button></div>` : ''}`;
    hydrate(el);
    $('[data-code]', el).onclick = () => copyText(u.profileCode, 'Profilkoden är kopierad');
    $('[data-share]', el).onclick = () => openShareProfile(u, u.profileCode);
    $('[data-new]', el).onclick = () => import('./listsettings.js').then((m) => m.newListSheet());
    $('[data-avatar]', el).onclick = async () => {
      const f = await pickFile(); if (!f) return;
      try { const d = await compressImage(f, { max: 400, maxBytes: 120000 }); const ref = await api.saveImage(d); await api.updateMe({ avatar: ref }); toast('Profilbilden är uppdaterad'); } catch (e) { errorToast(e); }
    };
    $('[data-logout]', el).onclick = async () => { await api.getAuth().signOut(); go('#/'); };
    $('[data-switch]', el)?.addEventListener('click', async () => { if (await loginSheet()) go('#/'); });
    $('[data-reset]', el)?.addEventListener('click', async () => { if (await confirmBox({ title: 'Återställ demodata?', text: 'Allt du gjort i demoläget försvinner.', ok: 'Återställ', danger: true })) api.getAuth().resetAll(); });
    renderLists();
  };
  const renderLists = () => {
    const box = $('[data-mylists]', el); if (!box) return;
    box.innerHTML = state.lists.length ? state.lists.map((l, i) => listCard({ id: l.id, title: l.title, cover: l.cover, coverColor: l.theme?.accent || l.coverColor, count: l.itemCount, date: l.date, buy: api.isBuy(l), ownerName: api.isBuy(l) ? 'Inköpslista' : l.visibility === 'private' ? 'Privat' : l.visibility === 'link' ? 'Bara via länk' : 'På profilen' }, i)).join('') : '<p class="muted" style="grid-column:1/-1">Inga listor än.</p>';
    hydrate(box);
  };
  render(api.user);
  const u1 = api.on('user', render);
  const u2 = api.watchMyLists((l) => { state.lists = l; renderLists(); });
  return () => { u1(); u2(); };
}

// ── reserverat ──
export async function reservedPage(el) {
  el.innerHTML = `${top('Reserverat', false)}<p class="pad muted" style="margin-top:0">Det du har lovat att köpa åt andra. Bocka av när det är köpt.</p><div data-res></div>`;
  if (!api.me) { $('[data-res]', el).innerHTML = `<div class="empty"><p>Här hamnar det du reserverar på andras listor.</p></div>`; return; }
  const unsub = api.watchMyReservations((rs) => {
    const box = $('[data-res]', el);
    if (!rs.length) { box.innerHTML = `<div class="empty"><img src="icons/ikon-A-transparent.png" alt=""><div class="big">Inget reserverat</div><p>Öppna någons lista och tryck Reservera på något.</p></div>`; return; }
    const groups = {};
    for (const r of rs) (groups[r.listId] ||= { title: r.listTitle, owner: r.ownerName, date: r.date, items: [] }).items.push(r);
    const total = rs.reduce((s, r) => s + (r.kind === 'part' ? +r.amount || 0 : (toLocal(r.price || 0, r.currency) ?? (r.price || 0)) * (r.qty || 1)), 0); // allt i kronor
    box.innerHTML = `<p class="pad small muted" style="margin-top:0">Totalt ungefär <b>${fmtPrice(total)}</b> · ${rs.filter((r) => r.bought).length} av ${rs.length} köpta</p>` +
      Object.entries(groups).map(([lid, g], gi) => `<section class="res-group" style="animation-delay:${gi * 60}ms">
        <div class="row" style="justify-content:space-between;align-items:baseline"><h3>${esc(g.owner)}</h3><a class="small" href="#/l/${lid}">${esc(g.title)}${g.date ? ' · ' + untilText(g.date) : ''}</a></div>
        ${g.items.map((r) => `<div class="res-row ${r.bought ? 'bought' : ''}">
          <button class="check" data-bought="${r.id}" aria-pressed="${!!r.bought}" aria-label="Köpt">${icon('check', 16)}</button>
          <div class="thumb">${imgTag(r.image, { alt: '' })}</div>
          <div class="mid"><div class="t">${esc(r.itemTitle)}${r.qty > 1 ? ` × ${r.qty}` : ''}</div>
            <div class="tiny muted">${esc([(r.fields || []).filter((f) => f.v).map((f) => f.v).join(', '), r.kind === 'part' ? `din del: ${fmtPrice(r.amount)}` : r.price != null ? priceText(r.price, r.currency) : ''].filter(Boolean).join(' · '))}</div>
            <div class="row" style="gap:12px;margin-top:4px">${r.url ? `<a class="small" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${icon('cart', 14)} ${esc(r.store || 'Butik')}</a>` : ''}<button class="btn link small" data-unres="${r.listId}|${r.itemId}">Ångra</button></div></div></div>`).join('')}
      </section>`).join('');
    hydrate(box);
    $$('[data-bought]', box).forEach((b) => (b.onclick = () => api.setResBought(b.dataset.bought, b.getAttribute('aria-pressed') !== 'true').catch(errorToast)));
    $$('[data-unres]', box).forEach((b) => (b.onclick = async () => {
      if (!(await confirmBox({ title: 'Ångra reservationen?', text: 'Då kan någon annan köpa den i stället.', ok: 'Ångra reservation' }))) return;
      const [l, i] = b.dataset.unres.split('|'); api.unreserve(l, i).catch(errorToast);
    }));
  });
  if (!api.isReal()) el.insertAdjacentHTML('beforeend', `<div class="center" style="margin-top:30px"><p class="small muted">Du är inte inloggad – reservationerna finns bara på den här enheten.</p><button class="btn" data-login>Skapa konto och behåll dem</button></div>`);
  $('[data-login]', el)?.addEventListener('click', async () => { if (await loginSheet({ startTab: 'up', reason: 'Dina reservationer följer med till kontot.' })) go('#/reserverat'); });
  return unsub;
}

// ── Secret Santa ──
export async function santaListPage(el) {
  if (!(await needLogin(el, 'Logga in för att vara med i Secret Santa.'))) return;
  el.innerHTML = `${top('Secret Santa')}<p class="pad muted" style="margin-top:0">Dra namn i en grupp. Var och en ser bara vem den själv ska köpa till – och den personens önskelista.</p>
    <div class="pad row wrap"><button class="btn primary" data-create>${icon('plus', 18)} Ny grupp</button><button class="btn" data-join>${icon('users', 18)} Gå med med kod</button></div>
    <div class="feed" data-groups style="margin-top:16px"></div>`;
  bindBack(el, '#/profil');
  $('[data-create]', el).onclick = () => openSheet({
    title: 'Ny Secret Santa', cls: 'small',
    html: `<form class="stack"><label class="field"><span>Namn</span><input class="input" name="name" placeholder="t.ex. Familjens julklappslek" required autofocus></label>
      <label class="field"><span>Datum</span><input class="input" type="date" name="date"></label>
      <label class="field"><span>Budget</span><input class="input" name="budget" placeholder="t.ex. 300 kr"></label>
      <div class="row-btns"><button type="button" class="btn ghost" data-close>Avbryt</button><button class="btn primary">Skapa</button></div></form>`,
    onMount(s, close) {
      $$('[data-close]', s).forEach((b) => (b.onclick = () => close()));
      $('form', s).onsubmit = async (e) => { e.preventDefault(); const f = new FormData(e.target); try { const id = await api.createSanta({ name: f.get('name').trim(), date: fromDateInput(f.get('date')), budget: f.get('budget').trim() }); close(); go('#/santa/' + id); } catch (err) { errorToast(err); } };
    },
  });
  $('[data-join]', el).onclick = async () => { const c = await promptBox({ title: 'Gå med', label: 'Gruppens kod', ok: 'Gå med' }); if (c) { try { go('#/santa/' + (await api.joinSanta(c))); } catch (e) { errorToast(e); } } };
  return api.watchMySantas((g) => {
    $('[data-groups]', el).innerHTML = g.length ? g.map((s, i) => `<a class="feed-item" href="#/santa/${s.id}" style="--i:${i}">${icon('gift', 24)}<div class="ft"><b>${esc(s.name)}</b><small>${(s.memberIds || []).length} personer · ${s.drawn ? 'namnen är dragna' : 'väntar på dragning'}${s.date ? ' · ' + fmtDate(s.date) : ''}</small></div>${icon('right', 18)}</a>`).join('') : '<p class="muted small">Inga grupper än.</p>';
  });
}
export async function santaJoinPage(el, m) {
  if (!(await needLogin(el, 'Logga in för att gå med i gruppen.'))) return;
  el.innerHTML = `${top('Secret Santa')}<div class="empty"><p>Går med…</p></div>`;
  try { const gid = await api.joinSanta(m[1]); location.replace('#/santa/' + gid); } catch (e) { el.innerHTML = `${top('Secret Santa')}<div class="empty"><div class="big">Det gick inte</div><p>${esc(e.message)}</p></div>`; bindBack(el); }
}
export async function santaPage(el, m) {
  if (!(await needLogin(el, 'Logga in för att se gruppen.'))) return;
  const gid = m[1];
  let s = null, a = null;
  const render = () => {
    if (!s) { el.innerHTML = `${top('Secret Santa')}<div class="empty"><p>Hittade inte gruppen.</p></div>`; bindBack(el, '#/santa'); return; }
    const mine = s.members?.[api.uid()] || {};
    const isOwner = s.owner === api.uid();
    const to = a ? s.members?.[a.toUid] : null;
    el.innerHTML = `${top('')}
      <section class="hero" style="--acc:#7a2e2e;--onacc:#f6efe6"><div class="hero-top"><div class="hero-title"><div class="kicker">Secret Santa</div><h1>${esc(s.name)}</h1></div><img class="bobicon" src="icons/ikon-A-mork-transparent.png" alt=""></div>
        <div class="meta">${[s.date ? fmtDate(s.date) + ' · ' + untilText(s.date) : '', s.budget ? 'Budget ' + esc(s.budget) : '', (s.memberIds || []).length + ' personer'].filter(Boolean).map((x) => `<span>${x}</span>`).join('<span>·</span>')}</div></section>
      <div class="pad stack" style="margin-top:18px">
        ${s.drawn ? (a ? `<div class="found" style="font-size:17px"><span class="label">Du ger till</span><span class="serif-d" style="font-size:40px;line-height:1">${esc(to?.name || a.toName)}</span>
            ${to?.listId ? `<a class="btn acc" href="#/l/${to.listId}">${icon('gift', 18)} Se ${esc(genitive((to.name || '').split(' ')[0]))} lista: ${esc(to.listTitle || '')}</a>` : `<span class="small muted">${esc((to?.name || '').split(' ')[0])} har inte valt någon lista än.</span>`}</div>` : '<p class="muted">Namnen är dragna.</p>')
          : `<div class="status-box">${icon('info', 18)}<span>Bjud in fler med koden <b>${esc(s.joinCode)}</b>. ${isOwner ? 'När alla är med drar du namnen.' : 'Ägaren drar namnen när alla är med.'}</span></div>
            <div class="row wrap"><button class="btn" data-invite>${icon('share', 18)} Bjud in</button>${isOwner ? `<button class="btn primary" data-draw ${(s.memberIds || []).length < 3 ? 'disabled' : ''}>${icon('gift', 18)} Dra namn</button>` : ''}</div>`}
        <div class="field"><span>Din önskelista i gruppen</span><button class="btn" data-mylist style="justify-content:space-between">${esc(mine.listTitle || 'Välj lista')} ${icon('chev', 16)}</button></div>
        <h3 style="font-size:24px;margin-top:8px">Med i gruppen</h3>
        <div class="stack" style="gap:8px">${Object.entries(s.members || {}).map(([id, x]) => `<div class="row">${avatarHtml(x.name, null, 36)}<span class="grow">${esc(x.name)}${id === s.owner ? ' <span class="muted small">(skapade gruppen)</span>' : ''}</span><span class="small muted">${x.listTitle ? esc(x.listTitle) : 'ingen lista'}</span></div>`).join('')}</div>
        <div class="row-btns">${isOwner ? `<button class="btn ghost" data-del style="color:var(--danger)">Ta bort gruppen</button>` : s.drawn ? '' : `<button class="btn ghost" data-leave>Lämna gruppen</button>`}</div>
        <p class="tiny muted">Den som skapar gruppen gör dragningen i sin app. Appen visar aldrig vem som drog vem.</p>
      </div>`;
    bindBack(el, '#/santa');
    $('[data-invite]', el)?.addEventListener('click', () => {
      const url = api.santaUrl(s.joinCode);
      import('../ui.js').then(({ shareNative }) => shareNative({ title: s.name, text: `Gå med i ”${s.name}” på Olles lista – kod ${s.joinCode}`, url }));
    });
    $('[data-draw]', el)?.addEventListener('click', async () => {
      if (!(await confirmBox({ title: 'Dra namn nu?', text: 'Efter dragningen kan ingen mer gå med.', ok: 'Dra namn' }))) return;
      try { await api.drawSanta(s); toast('Namnen är dragna!'); } catch (e) { errorToast(e); }
    });
    $('[data-mylist]', el).onclick = async () => {
      if (!state.lists.length) return toast('Skapa en lista först');
      const l = await chooseList(state.lists, 'Vilken lista?'); if (l) api.setSantaList(gid, l).catch(errorToast);
    };
    $('[data-del]', el)?.addEventListener('click', async () => { if (await confirmBox({ title: 'Ta bort gruppen?', ok: 'Ta bort', danger: true })) { await api.deleteSanta(s).catch(errorToast); go('#/santa'); } });
    $('[data-leave]', el)?.addEventListener('click', async () => { if (await confirmBox({ title: 'Lämna gruppen?', ok: 'Lämna' })) { await api.leaveSanta(s).catch(errorToast); go('#/santa'); } });
  };
  const u1 = api.watchSanta(gid, (x) => { s = x; render(); });
  const u2 = api.watchMyAssign(gid, (x) => { a = x; render(); });
  return () => { u1(); u2(); };
}

// ── papperskorg ──
export async function trashPage(el) {
  if (!(await needLogin(el, 'Logga in först.'))) return;
  el.innerHTML = `${top('Papperskorgen')}<p class="pad muted" style="margin-top:0">Borttaget ligger kvar i 30 dagar.</p><div data-t><div class="pad"><div class="skeleton" style="height:80px"></div></div></div>`;
  bindBack(el, '#/profil');
  const load = async () => {
    const t = await api.getTrash();
    const month = 30 * 86400000;
    for (const l of t.lists.filter((x) => Date.now() - x.deletedAt > month)) await api.purgeList(l).catch(() => {});
    for (const i of t.items.filter((x) => Date.now() - x.deletedAt > month)) await api.purgeItem(i.list.id, i).catch(() => {});
    const lists = t.lists.filter((x) => Date.now() - x.deletedAt <= month), items = t.items.filter((x) => Date.now() - x.deletedAt <= month);
    const box = $('[data-t]', el);
    if (!lists.length && !items.length) { box.innerHTML = `<div class="empty"><div class="big">Tomt</div><p>Inget borttaget.</p></div>`; return; }
    box.innerHTML = `<div class="rows">${lists.map((l) => `<div class="row-item">${icon('box', 26)}<div class="mid"><div class="t">${esc(l.title)}</div><div class="tiny muted">Lista · ${timeAgo(l.deletedAt)}</div></div><div class="end"><button class="btn sm" data-rl="${l.id}">Återställ</button><button class="btn link tiny" data-pl="${l.id}" style="color:var(--danger)">Radera för gott</button></div></div>`).join('')}
      ${items.map((i) => `<div class="row-item"><div class="thumb">${imgTag(i.image, { alt: '' })}</div><div class="mid"><div class="t">${esc(i.title)}</div><div class="tiny muted">${esc(i.list.title)} · ${timeAgo(i.deletedAt)}</div></div><div class="end"><button class="btn sm" data-ri="${i.list.id}|${i.id}">Återställ</button><button class="btn link tiny" data-pi="${i.list.id}|${i.id}" style="color:var(--danger)">Radera för gott</button></div></div>`).join('')}</div>`;
    hydrate(box);
    $$('[data-rl]', box).forEach((b) => (b.onclick = async () => { await api.restoreList(b.dataset.rl).catch(errorToast); toast('Listan är återställd'); load(); }));
    $$('[data-pl]', box).forEach((b) => (b.onclick = async () => { if (await confirmBox({ title: 'Radera för gott?', ok: 'Radera', danger: true })) { await api.purgeList(lists.find((l) => l.id === b.dataset.pl)).catch(errorToast); load(); } }));
    $$('[data-ri]', box).forEach((b) => (b.onclick = async () => { const [l, i] = b.dataset.ri.split('|'); await api.restoreItem(l, i).catch(errorToast); toast('Återställd'); load(); }));
    $$('[data-pi]', box).forEach((b) => (b.onclick = async () => { const [l, i] = b.dataset.pi.split('|'); await api.purgeItem(l, items.find((x) => x.id === i)).catch(errorToast); load(); }));
  };
  load().catch(errorToast);
}

// ── arkiv: köpt och fått ──
export async function archivePage(el) {
  if (!(await needLogin(el, 'Logga in först.'))) return;
  el.innerHTML = `${top('Mina gåvor')}<p class="pad muted" style="margin-top:0">Saker du fått i present eller köpt själv.</p><div data-a><div class="pad"><div class="skeleton" style="height:80px"></div></div></div>`;
  bindBack(el, '#/profil');
  const items = await api.getArchive();
  const box = $('[data-a]', el);
  if (!items.length) { box.innerHTML = `<div class="empty"><div class="big">Inget här än</div><p>Markera en önskning som ”Har fått/köpt” så hamnar den här.</p></div>`; return; }
  box.innerHTML = `<div class="rows">${items.map((i, n) => `<a class="row-item" href="#/l/${i.list.id}?item=${i.id}" style="--i:${n}"><div class="thumb">${imgTag(i.image, { alt: '' })}</div><div class="mid"><div class="t">${esc(i.title)}</div><div class="tiny muted">${esc(i.list.title)} · ${timeAgo(i.updatedAt)}</div></div><div class="end"><span class="rtag">${i.status === 'received' ? 'Fick i present' : 'Köpt själv'}</span></div></a>`).join('')}</div>`;
  hydrate(box);
}

// ── inställningar ──
export async function settingsPage(el, _m, _p, { setTheme }) {
  if (!(await needLogin(el, 'Logga in först.'))) return;
  const u = api.user || {};
  const theme = localStorage.getItem('ol_theme') || 'auto';
  el.innerHTML = `${top('Inställningar')}
    <div class="pad stack" style="max-width:640px">
      <div class="field"><span>Utseende</span><div class="seg" data-theme>${[['auto', 'Följ telefonen'], ['light', 'Ljust'], ['dark', 'Mörkt']].map(([k, l]) => `<button type="button" data-v="${k}" aria-pressed="${theme === k}">${icon(k === 'dark' ? 'moon' : k === 'light' ? 'sun' : 'phone', 15)} ${l}</button>`).join('')}</div></div>
      <div class="field"><span>Priser i annan valuta</span><div class="seg" data-porder>${[['local', 'Kronor överst'], ['orig', 'Valutan överst']].map(([k, l]) => `<button type="button" data-v="${k}" aria-pressed="${priceOrder() === k}">${l}</button>`).join('')}</div></div>
      <label class="field"><span>Namn</span><input class="input" data-name value="${esc(u.name || '')}"></label>
      <label class="field"><span>Användarnamn (kan användas för att logga in)</span><div class="row"><input class="input grow" data-username value="${esc(u.username || '')}" placeholder="t.ex. olle"><button class="btn" data-saveun>Spara</button></div></label>
      <label class="field"><span>Om dig (visas på profilen)</span><textarea class="input" data-bio rows="2">${esc(u.bio || '')}</textarea></label>
      <label class="field"><span>Födelsedag (dag och månad – följare får en påminnelse)</span><input class="input" type="date" data-bday value="${u.birthday ? '2000-' + esc(u.birthday) : ''}"></label>
      <label class="switch"><span>Notiser när appen är öppen i bakgrunden</span><input type="checkbox" data-notif ${typeof Notification !== 'undefined' && Notification.permission === 'granted' ? 'checked' : ''}></label>
      ${api.canWatch() ? `<h3 style="margin:14px 0 0">Prisbevakning</h3>
      <p class="small muted" style="margin:0">Välj hur du vill få veta när priset sjunker på något i en inköpslista.</p>
      <div class="stack" data-pw><p class="small muted">Laddar…</p></div>` : ''}
      <p class="tiny muted" style="margin:0">Inloggad som ${esc(api.me?.email || u.email || '')}${api.isDemo() ? ' (demo)' : ''}. Profilkod ${esc(u.profileCode || '')}.</p>
    </div>`;
  bindBack(el, '#/profil');
  $$('[data-theme] button', el).forEach((b) => (b.onclick = () => { $$('[data-theme] button', el).forEach((x) => x.setAttribute('aria-pressed', x === b)); setTheme(b.dataset.v); }));
  $$('[data-porder] button', el).forEach((b) => (b.onclick = () => {
    $$('[data-porder] button', el).forEach((x) => x.setAttribute('aria-pressed', x === b));
    setPriceOrder(b.dataset.v);
    if (api.user && api.user.priceOrder !== b.dataset.v) api.updateMe({ priceOrder: b.dataset.v }).catch(() => {});
  }));
  const save = (patch) => api.updateMe(patch).then(() => toast('Sparat')).catch(errorToast);
  $('[data-name]', el).onchange = (e) => e.target.value.trim() && save({ name: e.target.value.trim() });
  $('[data-bio]', el).onchange = (e) => save({ bio: e.target.value.trim() });
  $('[data-bday]', el).onchange = (e) => save({ birthday: e.target.value ? e.target.value.slice(5) : '' });
  $('[data-saveun]', el).onclick = () => api.setUsername($('[data-username]', el).value).then(() => toast('Användarnamnet är sparat')).catch(errorToast);
  if ($('[data-pw]', el)) priceWatchSettings($('[data-pw]', el));
  $('[data-notif]', el).onchange = async (e) => {
    if (!e.target.checked || typeof Notification === 'undefined') return;
    const p = await Notification.requestPermission();
    if (p !== 'granted') { e.target.checked = false; toast('Notiser är inte tillåtna i webbläsaren'); }
  };
}

// ── prisbevakning: e-post, Pushover eller webbappens egna notiser ──
async function priceWatchSettings(box) {
  let s, here = null;
  try { [s, here] = await Promise.all([api.getNotifySettings(), api.currentPushEndpoint().catch(() => null)]); }
  catch (e) { box.innerHTML = `<p class="small muted">${esc(/PRICE_KV|501/.test(e.message) ? 'Prisbevakningen är inte påslagen i workern ännu.' : e.message)}</p>`; return; }
  const draw = () => {
    const onHere = !!here && s.push.devices.some((d) => d.endpoint === here);
    const others = s.push.devices.filter((d) => d.endpoint !== here).map((d) => d.name || 'enhet');
    box.innerHTML = `
      <div class="notify-ch">
        <label class="switch"><span>${icon('mail', 17)} E-post</span><input type="checkbox" data-ch="email" ${s.email.on ? 'checked' : ''}></label>
        <div class="row more"><input class="input grow" type="email" data-email value="${esc(s.email.to)}" placeholder="din@adress.se"><button class="btn sm" data-save="email">Spara</button></div>
        ${s.can.mail ? '' : '<p class="tiny muted" style="margin:6px 0 0">Workern saknar e-postskriptet (MAIL_SCRIPT_URL).</p>'}
      </div>
      <div class="notify-ch">
        <label class="switch"><span>${icon('phone', 17)} Pushover</span><input type="checkbox" data-ch="pushover" ${s.pushover.on ? 'checked' : ''}></label>
        <div class="stack more" style="gap:8px">
          <input class="input" data-pouser placeholder="${s.pushover.user ? 'User key ' + esc(s.pushover.user) + ' – skriv för att byta' : 'Din User key från pushover.net'}">
          ${s.can.pushover ? '' : `<input class="input" data-potoken placeholder="${s.pushover.ownToken ? 'API-token sparad – skriv för att byta' : 'API-token för din Pushover-app'}">`}
          <div class="row" style="justify-content:flex-end"><button class="btn sm" data-save="pushover">Spara</button></div>
        </div>
      </div>
      <div class="notify-ch">
        <label class="switch"><span>${icon('bell', 17)} Appnotiser på den här enheten</span><input type="checkbox" data-ch="push" ${onHere ? 'checked' : ''}></label>
        ${!api.pushSupported() ? `<p class="tiny muted" style="margin:6px 0 0">${api.isIosBrowser() ? 'På iPhone: lägg till sidan på hemskärmen via Safari (Dela → Lägg till på hemskärmen) och slå på det härifrån i appen.' : 'Den här webbläsaren kan inte ta emot notiser.'}</p>` : ''}
        ${others.length ? `<p class="tiny muted" style="margin:6px 0 0">Även påslaget på: ${esc(others.join(', '))}</p>` : ''}
      </div>
      <div class="row"><button class="btn" data-test>${icon('bell', 16)} Skicka testnotis</button></div>`;
    const saveEmail = async (on) => {
      const to = $('[data-email]', box).value.trim();
      if (on && !to) { $('[data-email]', box).focus(); toast('Skriv in en e-postadress'); return draw(); }
      s = await api.saveNotifySettings({ email: { on, to } }); toast('Sparat'); draw();
    };
    const savePo = async (on) => {
      const user = $('[data-pouser]', box).value.trim() || undefined, token = $('[data-potoken]', box)?.value.trim() || undefined;
      if (on && !user && !s.pushover.user) { $('[data-pouser]', box).focus(); toast('Skriv in din User key'); return draw(); }
      if (on && !s.can.pushover && !token && !s.pushover.ownToken) { $('[data-potoken]', box).focus(); toast('Skriv in API-token för din Pushover-app'); return draw(); }
      s = await api.saveNotifySettings({ pushover: { on, user, token } }); toast('Sparat'); draw();
    };
    $$('[data-ch]', box).forEach((c) => (c.onchange = async () => {
      try {
        if (c.dataset.ch === 'email') await saveEmail(c.checked);
        if (c.dataset.ch === 'pushover') await savePo(c.checked);
        if (c.dataset.ch === 'push') {
          if (c.checked) { s = await api.enablePush(); here = await api.currentPushEndpoint(); toast('Appnotiser är påslagna'); }
          else { s = await api.disablePush(); here = null; }
          draw();
        }
      } catch (e) { errorToast(e); draw(); }
    }));
    $('[data-save="email"]', box).onclick = () => saveEmail(true).catch(errorToast);
    $('[data-save="pushover"]', box).onclick = () => savePo(true).catch(errorToast);
    $('[data-test]', box).onclick = async (e) => {
      e.target.disabled = true;
      try {
        const r = await api.testNotify();
        if (r.sent.length) toast('Skickat: ' + r.sent.join(', ') + (r.errors.length ? ' · fel: ' + r.errors.join(', ') : ''));
        else toast(r.errors.join(', ') || 'Inget skickades');
      } catch (err) { errorToast(err); }
      e.target.disabled = false;
    };
  };
  draw();
}

// ── hjälp: hemskärm och genvägar ──
// Läser produkten direkt på sidan man står på. Koden körs i din egen webbläsare,
// så butikens robotskydd stoppar den inte (samma sätt som GoWish-knappen fungerar).
// På en GoWish-lista hämtar den i stället hela listan, precis som GoWish-sidan själv gör.
function grabberCode(app, forShortcut) {
  const done = forShortcut ? 'completion(u)' : "if(w){w.location.href=u}else if(!window.open(u,'_blank')){location.href=u}";
  return `(function(){var d=document,L=location.href,w=null,A='${app}';function go(u){${done}}`
    + `var gm=location.pathname.match(/\\/wishlists?\\/([A-Za-z0-9_-]{6,})/);`
    + `if(/(^|\\.)(gowish|onskeskyen)\\./.test(location.hostname)&&gm){${forShortcut ? '' : "w=window.open('about:blank','_blank');"}`
    + `var Q='query($id: ID!, $input: PaginationInput) { wishlist(id: $id) { title wishes(input: $input) { totalCount nextCursor data { title price currency quantity description photos url } } } }',items=[],title='',cur=0;`
    + `var fin=function(){go(A+'#/import?'+new URLSearchParams({gw:JSON.stringify({title:title,items:items})}))};`
    + `var step=function(){fetch('https://api.gowish.com/graphql',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query:Q,variables:{id:gm[1],input:{cursor:cur,limit:24}}})}).then(function(r){return r.json()}).then(function(j){var wl=j&&j.data&&j.data.wishlist;if(!wl){fin();return}title=title||wl.title||'';(wl.wishes.data||[]).forEach(function(x){items.push({t:x.title,u:x.url||'',i:(x.photos||[])[0]||'',p:x.price,c:x.currency||'',q:x.quantity||1,n:x.description||''})});var nx=+wl.wishes.nextCursor;if(nx>cur&&items.length<wl.wishes.totalCount&&items.length<300){cur=nx;step()}else fin()}).catch(fin)};`
    + `step();return}`
    + `if(/(^|\\.)amazon\\./.test(location.hostname)&&/\\/wishlist\\/(ls|genericItemsPage)\\//.test(location.pathname)){go(A+'#/import?'+new URLSearchParams({url:L.split('?')[0]}));return}`
    + `var q=function(s){return d.querySelector(s)},m=function(n){var e=q('meta[property="'+n+'"],meta[name="'+n+'"],meta[itemprop="'+n+'"]');return e?e.getAttribute('content')||'':''},t='',i='',p='',c='';function wk(x){if(!x||typeof x!=='object')return;if(Array.isArray(x)){x.forEach(wk);return}var ty=[].concat(x['@type']||[]).join(' ');if(/Product/.test(ty)&&!t){t=x.name||'';var im=[].concat(x.image||[])[0];i=typeof im==='string'?im:im&&(im.url||im.contentUrl)||'';var o=[].concat(x.offers||[])[0]||{};if(o.offers)o=[].concat(o.offers)[0]||o;p=o.price||o.lowPrice||'';c=o.priceCurrency||''}if(x['@graph'])wk(x['@graph']);if(x.mainEntity)wk(x.mainEntity)}d.querySelectorAll('script[type="application/ld+json"]').forEach(function(s){try{wk(JSON.parse(s.textContent))}catch(e){}});var h=q('h1');t=t||m('og:title')||m('twitter:title')||(h?h.innerText:'')||d.title;i=i||m('og:image:secure_url')||m('og:image')||m('twitter:image');if(!i){var b=0;d.querySelectorAll('img').forEach(function(g){var r=g.getBoundingClientRect(),a=r.width*r.height;if(a>b&&r.width>150&&r.height>150){b=a;i=g.currentSrc||g.src}})}p=p||m('product:price:amount')||m('og:price:amount')||m('price');c=c||m('product:price:currency')||m('og:price:currency')||m('priceCurrency');try{i=i&&!/^data:/.test(i)?new URL(i,L).href:''}catch(e){i=''}`
    + `go(A+'#/add?'+new URLSearchParams({url:L,t:String(t).replace(/\\s+/g,' ').trim().slice(0,200),img:i,p:String(p),c:String(c)}))})()`;
}
export async function helpPage(el) {
  const app = api.appBase();
  const bookmarklet = 'javascript:' + encodeURIComponent(grabberCode(app, false));
  const shortcutJs = grabberCode(app, true);
  el.innerHTML = `${top('Appen och genvägar')}
    <div class="pad help" style="max-width:720px">
      <h3>Lägg appen på hemskärmen</h3>
      <p><b>iPhone:</b> öppna sidan i Safari → tryck på Dela-knappen → <i>Lägg till på hemskärmen</i>.</p>
      <p><b>Android:</b> öppna sidan i Chrome → menyn ⋮ → <i>Installera app</i>. Sedan kan du dela produktlänkar direkt till Olles lista från andra appar.</p>
      <h3>Spara från datorn</h3>
      <p>Dra den här knappen till bokmärkesfältet. Klicka på den på en produktsida för att lägga till produkten, eller på en GoWish-lista för att importera hela listan:</p>
      <p><a class="btn" href="${esc(bookmarklet)}" onclick="return false" draggable="true">${icon('gift', 18)} + Önska</a></p>
      <p class="small muted">Syns inte bokmärkesfältet? Tryck Ctrl+Shift+B (⌘+Shift+B på Mac).</p>
      <h3>Spara från Safari på iPhone</h3>
      <p>Webbappar kan inte ligga i iPhones delningsmeny, men en Genväg kan – och den kan läsa produkten direkt på sidan:</p>
      <ol>
        <li>Öppna appen <b>Genvägar</b> → tryck <b>+</b> → döp den till <i>Önska</i>.</li>
        <li>Tryck på <b>i</b> (info) → slå på <b>Visa i delningsblad</b>, och välj att den tar emot <b>Safari-webbsidor</b>.</li>
        <li>Lägg till åtgärden <b>Kör JavaScript på webbsida</b> och ersätt koden i den med koden nedan.
          <div class="row wrap" style="margin-top:8px"><button type="button" class="btn sm" data-copyjs>${icon('copy', 15)} Kopiera koden</button></div></li>
        <li>Lägg till <b>Öppna URL:er</b> och välj <i>Resultat av JavaScript</i>.</li>
        <li>Klart! Från en produktsida eller en GoWish-lista i Safari: Dela → <i>Önska</i>. Första gången frågar iPhone om genvägen får läsa sidan – välj <i>Tillåt alltid</i>.</li>
      </ol>
      <p class="small muted">Går det inte att köra skript: öppna Inställningar → (Appar →) Genvägar → Avancerat och slå på att skript får köras.</p>
      <h3>Klistra in en bild</h3>
      <p>Kopiera en produktbild på en webbsida (högerklicka → <i>Kopiera bild</i>, eller håll fingret på bilden → <i>Kopiera</i> på mobilen) och tryck på <b>Klistra in</b> i rutan för ny önskning. På datorn går det också att trycka Ctrl+V eller dra in bilden.</p>
    </div>`;
  $('[data-copyjs]', el).onclick = () => copyText(shortcutJs, 'Koden är kopierad');
  bindBack(el, '#/profil');
}
