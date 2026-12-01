// Listvyerna: startsida, mina listor (ägarvy) och någon annans lista (besökarvy).
import * as api from '../api.js';
import { state, hooks, go, genitive } from '../state.js';
import { $, $$, esc, icon, toast, errorToast, imgTag, hydrate, fmtPrice, priceHtml, toLocal, untilText, fmtDate, contrastOn, menu, confirmBox } from '../ui.js';
import { requireLogin, loginSheet } from './auth.js';
import { openItem, openEditor, chooseList } from './item.js';
import { openListSettings, newListSheet } from './listsettings.js';
import { openShareList, qrSvg, printList, exportPdf } from '../share.js';

export const logos = (s = 30) => `<img class="logo light" src="icons/logo-light.png" alt="" width="${s}" height="${s}"><img class="logo dark" src="icons/logo-dark.png" alt="" width="${s}" height="${s}">`;
const brand = () => `<a class="brand" href="#/">${logos()}<b>Olles lista</b></a>`;

// ── startsida ──
export async function homePage(el) {
  if (!api.isReal()) return welcome(el);
  return myLists(el, null);
}

function welcome(el) {
  el.innerHTML = `<div class="welcome">
    <img class="wicon" src="icons/ikon-A-transparent.png" alt="" data-light><img class="wicon hidden" src="icons/ikon-A-mork-transparent.png" alt="" data-dark>
    <h1>Olles lista</h1>
    <p>Önskelistor utan reklam. Lägg in det du önskar dig, dela en snygg länk och låt andra reservera – utan att du ser vad.</p>
    <div class="btns">
      <button class="btn primary" data-login>${icon('login', 18)} Logga in</button>
      <button class="btn" data-signup>Skapa konto</button>
      <div class="or">har du fått en kod?</div>
      <form class="input-group" data-code><input placeholder="Profil- eller listkod" aria-label="Kod" autocapitalize="characters"><button class="btn sm primary">Öppna</button></form>
    </div>
  </div>`;
  const dark = document.documentElement.dataset.theme === 'dark';
  $('[data-light]', el).classList.toggle('hidden', dark); $('[data-dark]', el).classList.toggle('hidden', !dark);
  $('[data-login]', el).onclick = async () => { if (await loginSheet()) go('#/'); };
  $('[data-signup]', el).onclick = async () => { if (await loginSheet({ startTab: 'up' })) go('#/'); };
  $('[data-code]', el).onsubmit = (e) => { e.preventDefault(); openCode($('input', e.target).value); };
}

export async function openCode(raw) {
  const c = api.cleanCode(raw);
  if (!c) return;
  try {
    if (await api.getProfile(c)) return go('#/p/' + c);
    const s = await api.resolveShare(c);
    if (s?.type === 'list') return go('#/l/' + s.id);
    toast('Hittade ingen profil eller lista med koden ' + c);
  } catch (e) { errorToast(e); }
}

export async function shareRoute(el, m) {
  el.innerHTML = loading();
  try {
    const s = await api.resolveShare(m[1]);
    if (s?.type === 'list') { location.replace('#/l/' + s.id); return; }
  } catch (e) { console.warn(e); }
  el.innerHTML = notFound('Länken verkar inte fungera längre.');
}
const loading = () => `<div class="empty"><img src="icons/ikon-A-transparent.png" alt=""><p>Laddar…</p></div>`;
const notFound = (t) => `<header class="top">${brand()}</header><div class="empty"><div class="big">Hittade inte listan</div><p>${esc(t)}</p><a class="btn" href="#/">Till startsidan</a></div>`;

export async function listPage(el, m, params) {
  const id = m[1];
  if (api.isReal()) {
    let l = state.lists.find((x) => x.id === id);
    if (!l) { try { l = await api.getList(id); } catch {} }
    if (l && api.isMember(l) && !l.deletedAt) return myLists(el, id, params);
    if (l && (l.invited || []).includes(api.uid())) return invitedPage(el, l);
  }
  return viewerPage(el, id, params);
}

// ── mina listor ──
function myLists(el, selectedId, params) {
  el.innerHTML = `
    <header class="top">${brand()}
      <div class="top-actions">
        <button class="icon-btn" data-settings aria-label="Listans inställningar">${icon('settings', 19)}</button>
        <button class="icon-btn" data-share aria-label="Dela listan">${icon('share', 19)}</button>
      </div>
    </header>
    <div class="chips" data-chips role="tablist" aria-label="Mina listor"></div>
    <div data-mount></div>`;
  const chips = $('[data-chips]', el), mount = $('[data-mount]', el);
  let current = null, unmount = null, firstParams = params;
  const select = (id) => {
    unmount?.(); current = id; state.currentListId = id;
    mount.innerHTML = '';
    unmount = listView(mount, id, { owner: true, params: firstParams });
    firstParams = null;
    if (location.hash !== '#/l/' + id) history.replaceState(null, '', '#/l/' + id);
    if (api.user && api.user.lastList !== id) api.updateMe({ lastList: id }).catch(() => {});
    $$('.chip[data-id]', chips).forEach((c) => c.setAttribute('aria-pressed', c.dataset.id === id));
  };
  const unsub = api.watchMyLists((lists) => {
    state.lists = lists; state.listsReady = true;
    if (!lists.length) {
      chips.innerHTML = ''; unmount?.(); unmount = null; current = null; state.currentListId = null;
      mount.innerHTML = `<div class="empty"><img src="icons/ikon-A-transparent.png" alt=""><div class="big">Din första lista</div><p>Skapa en lista för jul, födelsedag eller vad du vill.</p><button class="btn primary" data-new>${icon('plus', 18)} Skapa lista</button></div>`;
      $('[data-new]', mount).onclick = () => newListSheet();
      return;
    }
    const want = (current && lists.some((l) => l.id === current) && current) || (selectedId && lists.find((l) => l.id === selectedId)?.id) || (api.user?.lastList && lists.find((l) => l.id === api.user.lastList)?.id) || lists[0].id;
    chips.innerHTML = lists.map((l) => `<button class="chip" role="tab" data-id="${l.id}" aria-pressed="${l.id === want}" style="--c:${esc(l.theme?.accent || l.coverColor || '')}">${l.owner !== api.uid() ? icon('users', 14) : ''}${esc(l.title)}</button>`).join('') +
      `<button class="chip add" data-new aria-label="Ny lista">${icon('plus', 16)}</button>`;
    $$('.chip[data-id]', chips).forEach((c) => (c.onclick = () => { if (c.dataset.id !== current) select(c.dataset.id); }));
    $('[data-new]', chips).onclick = () => newListSheet();
    if (current !== want) select(want);
  });
  $('[data-settings]', el).onclick = () => { const l = state.lists.find((x) => x.id === current); if (l) openListSettings(l); };
  $('[data-share]', el).onclick = () => { const l = state.lists.find((x) => x.id === current); if (l) openShareList(l); };
  return () => { unsub(); unmount?.(); state.currentListId = null; hooks.addWish = null; };
}

// ── inbjuden som medskribent ──
function invitedPage(el, l) {
  el.innerHTML = `<header class="top">${brand()}</header><div class="empty"><div class="big">${esc(l.title)}</div><p>${esc(l.ownerName)} har bjudit in dig att skriva i den här listan.</p><button class="btn primary" data-accept>Gå med i listan</button> <a class="btn ghost" href="#/l/${l.id}?visa=1">Bara titta</a></div>`;
  $('[data-accept]', el).onclick = async () => { try { await api.acceptInvite(l.id); toast('Du är med i listan'); go('#/l/' + l.id); } catch (e) { errorToast(e); } };
}

// ── besökarvy ──
async function viewerPage(el, id, params) {
  el.innerHTML = `<header class="top">${brand()}<div class="top-actions"><button class="icon-btn" data-share aria-label="Dela listan">${icon('share', 19)}</button></div></header><div data-mount>${loading()}</div><div data-cta></div>`;
  if (!api.me) { try { await api.getAuth().anon(); } catch (e) { console.warn('anonym inloggning', e); } }
  const mount = $('[data-mount]', el);
  mount.innerHTML = '';
  const unmount = listView(mount, id, { owner: false, params });
  $('[data-share]', el).onclick = () => { if (state.viewList) openShareList(state.viewList); };
  if (!api.isReal()) {
    $('[data-cta]', el).innerHTML = `<div class="center" style="margin:46px 0 0"><p class="muted">Vill du ha en egen önskelista utan reklam?</p><button class="btn" data-own>${icon('gift', 18)} Skapa din egen lista</button></div>`;
    $('[data-own]', el).onclick = async () => { if (await loginSheet({ startTab: 'up' })) go('#/'); };
  }
  return () => { unmount(); state.viewList = null; };
}

// ── själva listan (både ägare och besökare) ──
const SORTS = { manual: 'Egen ordning', starred: 'Mest önskat först', price_asc: 'Pris: lägst först', price_desc: 'Pris: högst först', newest: 'Senast tillagt', name: 'Namn A–Ö' };
const LAYOUTS = [['grid', 'grid', 'Rutnät'], ['rows', 'rows', 'Lista'], ['note', 'note', 'Önskelapp']];
const PRICES = [[0, 'Alla priser'], [250, 'Under 250 kr'], [500, 'Under 500 kr'], [1000, 'Under 1 000 kr'], [2500, 'Under 2 500 kr']];

export function listView(container, listId, { owner, params }) {
  const lk = (k) => `ol_${k}_${listId}`;
  const st = {
    list: null, items: [], res: null, followers: [], following: false,
    showArchive: false, reorder: false, firstItems: true, checked: false,
    localSort: localStorage.getItem(lk('sort')), localLayout: localStorage.getItem(lk('layout')),
    priceMax: 0, hideReserved: false, q: '', prio: '', openItemId: params?.get('item') || null,
  };
  container.innerHTML = `<div data-locked hidden></div><div class="listscope listwrap" data-scope>
    <div data-hero></div><div data-banner></div><div data-toolbar></div><div data-filters></div>
    <div data-items></div><div data-archive></div></div>`;
  const $s = (k) => $(`[data-${k}]`, container);
  const unsubs = [];
  let resUnsub = null, resKey = '';

  const subRes = () => {
    const l = st.list; if (!l) return;
    const key = [l.reservationEpoch, l.revealAt, l.forOther, api.canSeeReservations(l), api.uid()].join('|');
    if (key === resKey) return;
    resKey = key; resUnsub?.();
    resUnsub = api.watchReservations(l, (r) => { st.res = r; renderItems(); renderArchive(); });
  };

  unsubs.push(api.watchList(listId, (l) => {
    if (!l || (!api.canView(l) && !owner)) { return renderLocked(l); }
    if (l.deletedAt && !owner) return renderLocked(null);
    $s('locked').hidden = true; $s('scope').hidden = false;
    const firstLoad = !st.list;
    st.list = l;
    if (!owner) state.viewList = l;
    applyScope(); renderHero(); renderBanner(); renderToolbar(); renderFilters(); subRes(); renderItems(); renderArchive();
    if (firstLoad && !owner) api.markSeen(l).catch(() => {});
  }, () => renderLocked(null)));
  unsubs.push(api.watchItems(listId, (items) => {
    st.items = items;
    renderItems(); renderArchive(); renderHero();
    if (owner) { fixCount(); linkChecks(); syncPrices(); }
    if (st.openItemId) { const it = items.find((i) => i.id === st.openItemId); st.openItemId = null; if (it) setTimeout(() => open(it), 250); }
  }, () => {}));
  if (owner) unsubs.push(api.watchFollowers(listId, (f) => { st.followers = f; renderHero(); }));
  else if (api.isReal()) unsubs.push(api.watchFollowing((f) => { st.following = f.some((x) => x.listId === listId); renderHero(); }));
  if (owner) hooks.addWish = () => st.list && openEditor({ list: st.list });

  function applyScope() {
    const l = st.list, t = l.theme || {};
    const sc = $s('scope');
    sc.className = `listscope listwrap bg-${t.bg || 'standard'} font-${t.font || 'galleri'}`;
    const acc = t.accent || l.coverColor || '#24453a';
    sc.style.setProperty('--acc', acc);
    sc.style.setProperty('--onacc', contrastOn(acc));
  }
  function renderLocked(l) {
    const me = api.user?.profileCode;
    st.list = null; $s('scope').hidden = true;
    const box = $s('locked'); box.hidden = false;
    box.innerHTML = `<div class="empty">${icon('lock', 40, 1.3)}<div class="big">${l === null ? 'Hittade inte listan' : 'Privat lista'}</div>
      <p>${l === null ? 'Den kan vara borttagen, eller så är den privat.' : 'Den här listan visas bara för inbjudna.'}</p>
      ${me ? `<p>Be ägaren bjuda in dig med din profilkod:</p><div class="code-big" style="max-width:260px;margin:0 auto">${esc(me)}</div>` : `<p>Logga in och be ägaren bjuda in dig med din profilkod.</p><button class="btn" data-login>Logga in</button>`}</div>`;
    $('[data-login]', box)?.addEventListener('click', async () => { if (await loginSheet()) go(location.hash); });
  }

  const openItems = () => st.items.filter((i) => !i.deletedAt && i.status === 'open');
  function resOf(it) { return st.res ? api.summarizeRes(it, st.res) : null; }

  function renderHero() {
    const l = st.list; if (!l) return;
    const n = openItems().length;
    const buy = api.isBuy(l);
    const kicker = buy ? (owner ? 'Inköpslista' : `${esc(genitive(l.ownerName || ''))} inköpslista`) : l.forOther ? `Lista åt ${esc(l.forOther)}` : owner ? 'Önskelista' : `${esc(genitive(l.ownerName || ''))} önskelista`;
    const meta = [buy ? `${n} ${n === 1 ? 'sak' : 'saker'}` : `${n} ${n === 1 ? 'önskning' : 'önskningar'}`];
    if (buy) { const sum = openItems().reduce((t, i) => t + (toLocal(i.price, i.currency) || 0) * (i.qty || 1), 0); if (sum) meta.push(`${fmtPrice(Math.round(sum))} kvar att köpa`); }
    if (l.date) meta.push(`${fmtDate(l.date)} · ${untilText(l.date)}`);
    if (owner && st.followers.length) meta.push(`följs av ${st.followers.length}`);
    if (owner && l.visibility === 'private') meta.push(`${icon('lock', 13)} privat`);
    const cover = l.cover;
    $s('hero').innerHTML = `<section class="hero ${cover ? 'has-cover' : ''} ${st.heroDone ? 'noanim' : ''}">
      ${cover ? imgTag(cover, { cls: 'cover', fit: 'cover', alt: '' }) : ''}
      <div class="hero-top"><div class="hero-title"><div class="kicker">${kicker}</div><h1>${esc(l.title)}</h1></div>
      ${cover ? '' : buy ? `<span class="bobicon bob-cart">${icon('cart', 64, 1.3)}</span>` : '<img class="bobicon" src="icons/ikon-A-mork-transparent.png" alt="">'}</div>
      ${l.description ? `<div class="desc">${esc(l.description)}</div>` : ''}
      <div class="meta">${meta.map((m) => `<span>${m}</span>`).join('<span aria-hidden="true">·</span>')}</div>
      <div class="hero-actions">
        ${owner ? `<button class="btn" data-edit>${icon('edit', 17)} Redigera</button><button class="btn solid" data-share>${icon('share', 17)} Dela</button>`
          : `<button class="btn ${st.following ? '' : 'solid'}" data-follow>${st.following ? icon('check', 17) + ' Följer' : icon('plus', 17) + ' Följ'}</button><button class="btn" data-share>${icon('share', 17)} Dela</button>${l.ownerCode && !l.forOther ? `<a class="btn" href="#/p/${esc(l.ownerCode)}">${icon('user', 17)} Profil</a>` : ''}`}
      </div></section>`;
    st.heroDone = true;
    hydrate($s('hero'));
    $('[data-share]', $s('hero')).onclick = () => openShareList(l);
    if (owner) $('[data-edit]', $s('hero')).onclick = () => openListSettings(l);
    else $('[data-follow]', $s('hero')).onclick = async (e) => {
      if (!(await requireLogin('Logga in för att följa listan och få veta när det kommer nya önskningar.'))) return;
      try {
        if (st.following) { await api.unfollowList(l.id); toast('Du följer inte listan längre'); }
        else { await api.followList(l); toast('Du följer ' + l.title); }
      } catch (err) { errorToast(err); }
    };
  }

  function renderBanner() {
    const l = st.list; let html = '';
    if (api.isBuy(l)) html = '';
    else if (owner) {
      if (l.forOther) html = `${icon('eye', 17)} Lista åt ${esc(l.forOther)} – du ser vad som är reserverat.`;
      else if (l.revealAt && Date.now() > l.revealAt) html = `${icon('eye', 17)} Reservationerna är avslöjade – nu ser du vem som köpte vad. <button class="btn sm" data-thanks>Tacklista</button>`;
      else html = `${icon('eyeoff', 17)} Överraskningsläge: du ser inte vad som är reserverat${l.revealAt ? ` (visas ${fmtDate(l.revealAt)})` : ''}.`;
      if ((l.invited || []).length) html += '';
    } else if (l.forOther) html = `${icon('gift', 17)} ${esc(l.ownerName)} har gjort listan åt ${esc(l.forOther)}.`;
    $s('banner').innerHTML = html ? `<div class="banner">${html}</div>` : '';
    $('[data-thanks]', $s('banner'))?.addEventListener('click', thanksList);
  }

  const sortLabel = (k) => (k === 'starred' && api.isBuy(st.list) ? 'Viktigast först' : SORTS[k]);
  const curSort = () => (owner ? st.list.sortMode : st.localSort || st.list.sortMode) || 'manual';
  const curLayout = () => (owner ? st.list.theme?.layout : st.localLayout || st.list.theme?.layout) || 'grid';

  function renderToolbar() {
    const lay = curLayout();
    $s('toolbar').innerHTML = `<div class="toolbar">
      <div class="left"><button class="tb-btn" data-sort>${icon('sort', 16)} ${sortLabel(curSort())}</button></div>
      <div class="right">
        ${LAYOUTS.map(([k, ic, lbl]) => `<button class="tb-btn icon" data-layout="${k}" aria-pressed="${lay === k}" aria-label="${lbl}" title="${lbl}">${icon(ic, 17)}</button>`).join('')}
        ${owner ? `<button class="tb-btn ${st.reorder ? '' : 'icon'}" data-reorder aria-pressed="${st.reorder}" aria-label="${st.reorder ? 'Klar' : 'Ändra ordning'}" title="Ändra ordning">${icon(st.reorder ? 'check' : 'drag', 16)}${st.reorder ? ' Klar' : ''}</button><button class="tb-btn icon" data-more aria-label="Fler val">${icon('more', 18)}</button>` : ''}
      </div></div>`;
    const tb = $s('toolbar');
    $('[data-sort]', tb).onclick = async () => {
      const pick = await menu(Object.keys(SORTS).map((k) => ({ label: (curSort() === k ? '✓ ' : '') + sortLabel(k), k })));
      if (!pick) return;
      if (owner) await api.updateList(listId, { sortMode: pick.k }).catch(errorToast);
      else { st.localSort = pick.k; localStorage.setItem(lk('sort'), pick.k); renderToolbar(); renderItems(); }
    };
    $$('[data-layout]', tb).forEach((b) => (b.onclick = async () => {
      if (owner) await api.updateList(listId, { 'theme.layout': b.dataset.layout }).catch(errorToast);
      else { st.localLayout = b.dataset.layout; localStorage.setItem(lk('layout'), b.dataset.layout); renderToolbar(); renderItems(); }
    }));
    $('[data-reorder]', tb)?.addEventListener('click', toggleReorder);
    $('[data-more]', tb)?.addEventListener('click', () => menu([
      { icon: 'plus', label: 'Lägg till önskning', run: () => openEditor({ list: st.list }) },
      { icon: 'link', label: 'Lägg till flera länkar', run: () => openEditor({ list: st.list, tab: 'bulk' }) },
      { icon: 'download', label: 'Importera från GoWish', run: () => openEditor({ list: st.list, tab: 'import' }) },
      '-',
      { icon: 'settings', label: 'Inställningar och utseende', run: () => openListSettings(st.list) },
      { icon: 'share', label: 'Dela', run: () => openShareList(st.list) },
      { icon: 'print', label: 'Skriv ut', run: () => (navigator.standalone ? exportPdf(st.list, openItems()) : printList(st.list, openItems())).catch(errorToast) },
      { icon: 'trash', label: 'Papperskorgen', run: () => go('#/papperskorg') },
    ]));
  }

  function renderFilters() {
    if (st.reorder) { $s('filters').innerHTML = ''; return; }
    $s('filters').innerHTML = `<div class="filters" role="group" aria-label="Filter">
      <label class="search-chip">${icon('search', 14)}<input type="search" data-q value="${esc(st.q)}" placeholder="Sök" aria-label="Sök i listan" enterkeyhint="search"></label>
      <button class="chip" data-pf="high" aria-pressed="${st.prio === 'high'}">${icon('starfill', 13)} ${api.prioLabels(st.list).high}</button>
      <button class="chip" data-pf="nobonus" aria-pressed="${st.prio === 'nobonus'}">Dölj ${api.prioLabels(st.list).low.toLowerCase()}</button>
      ${owner || api.isBuy(st.list) ? '' : `${PRICES.map(([v, lbl]) => `<button class="chip" data-price="${v}" aria-pressed="${st.priceMax === v}">${lbl}</button>`).join('')}
      <button class="chip" data-hide aria-pressed="${st.hideReserved}">${icon('eyeoff', 14)} Dölj reserverade</button>`}</div>`;
    const f = $s('filters');
    $('[data-q]', f).oninput = (e) => { st.q = e.target.value; renderItems(); };
    $$('[data-pf]', f).forEach((b) => (b.onclick = () => { st.prio = st.prio === b.dataset.pf ? '' : b.dataset.pf; renderFilters(); renderItems(); }));
    $$('[data-price]', f).forEach((b) => (b.onclick = () => { st.priceMax = +b.dataset.price; renderFilters(); renderItems(); }));
    $('[data-hide]', f)?.addEventListener('click', () => { st.hideReserved = !st.hideReserved; renderFilters(); renderItems(); });
  }

  function sorted(items) {
    const s = st.reorder ? 'manual' : curSort();
    const a = items.slice();
    const byOrder = (x, y) => (x.order ?? 0) - (y.order ?? 0);
    const pr = (x) => (x.price == null ? Infinity : x.price);
    if (s === 'manual') a.sort(byOrder);
    else if (s === 'starred') { const rank = (x) => (x.starred ? 0 : x.low ? 2 : 1); a.sort((x, y) => rank(x) - rank(y) || byOrder(x, y)); }
    else if (s === 'price_asc') a.sort((x, y) => pr(x) - pr(y));
    else if (s === 'price_desc') a.sort((x, y) => (y.price ?? -1) - (x.price ?? -1));
    else if (s === 'newest') a.sort((x, y) => (y.createdAt || 0) - (x.createdAt || 0));
    else if (s === 'name') a.sort((x, y) => (x.title || '').localeCompare(y.title || '', 'sv'));
    return a;
  }
  function visible() {
    let a = openItems();
    if (st.reorder) return sorted(a); // ändra ordning: alltid hela listan
    const q = st.q.trim().toLowerCase();
    if (q) a = a.filter((i) => [i.title, i.note, ...(i.fields || []).map((f) => f.v), ...(i.links || []).map((l) => l.store), ...(i.bundle?.items || []).map((x) => x.title)].filter(Boolean).join(' ').toLowerCase().includes(q));
    if (st.prio === 'high') a = a.filter((i) => i.starred);
    else if (st.prio === 'nobonus') a = a.filter((i) => !i.low);
    if (!owner && st.priceMax) a = a.filter((i) => i.price != null && (toLocal(i.price, i.currency) ?? i.price) < st.priceMax);
    if (!owner && st.hideReserved && st.res) a = a.filter((i) => { const r = resOf(i); return !(r && r.full && !r.mine); });
    return sorted(a);
  }

  function ctx() {
    const t = st.list.theme || {};
    return { owner, list: st.list, show: t.show || {}, display: t.display || 'both', resOf };
  }

  function renderItems() {
    if (!st.list) return;
    const items = visible();
    const box = $s('items');
    const lay = curLayout();
    const c = ctx();
    const anim = st.firstItems ? '' : 'noanim';
    if (!openItems().length) {
      box.innerHTML = `<div class="empty"><img src="icons/ikon-A-transparent.png" alt=""><div class="big">${owner ? 'Tom lista än så länge' : 'Inga önskningar än'}</div>
        <p>${owner ? 'Klistra in en länk till något du önskar dig, eller lägg in en bild.' : 'Följ listan så får du veta när det kommer något.'}</p>
        ${owner ? `<button class="btn acc" data-add>${icon('plus', 18)} Lägg till önskning</button>` : ''}</div>`;
      $('[data-add]', box)?.addEventListener('click', () => openEditor({ list: st.list }));
      return;
    }
    if (!items.length) { box.innerHTML = `<div class="empty"><p>Inget matchar filtret.</p></div>`; return; }
    if (lay === 'note') box.innerHTML = noteHtml(items, c, anim);
    else if (lay === 'rows') box.innerHTML = `<div class="rows ${c.display === 'text' ? 'only-text' : ''} ${anim}">${items.map((it, i) => rowHtml(it, i, c)).join('')}</div>`;
    else box.innerHTML = `<div class="grid ${c.display === 'image' ? 'only-image' : c.display === 'text' ? 'only-text' : ''} ${st.reorder ? 'reorder' : ''} ${anim}" style="--cols:${st.list.theme?.cols || 2}">${items.map((it, i) => cardHtml(it, i, c, st.reorder)).join('')}</div>`;
    st.firstItems = false;
    hydrate(box);
    $$('[data-id]', box).forEach((a) => (a.onclick = (e) => {
      e.preventDefault();
      if (st.reorder) return;
      const bought = e.target.closest('[data-bought]');
      if (bought) { // inköpslista: bocka av direkt från kortet
        e.stopPropagation();
        const it = st.items.find((x) => x.id === bought.dataset.bought);
        if (it) api.setItemStatus(listId, it, 'bought').then(() => toast(`${it.title} är köpt`, { action: 'Ångra', onAction: () => api.setItemStatus(listId, { ...it, status: 'bought' }, 'open') })).catch(errorToast);
        return;
      }
      const it = st.items.find((x) => x.id === a.dataset.id);
      if (it) open(it);
    }));
    if (st.reorder) enableSortable(box);
  }

  function open(it) {
    openItem(it, { list: st.list, owner, res: resOf(it), allRes: st.res });
  }

  function renderArchive() {
    if (!owner || !st.list) { $s('archive').innerHTML = ''; return; }
    const arch = st.items.filter((i) => !i.deletedAt && i.status !== 'open');
    if (!arch.length) { $s('archive').innerHTML = ''; return; }
    $s('archive').innerHTML = `<div class="archive-toggle"><button class="btn ghost sm" data-toggle>${icon('archive', 16)} ${st.showArchive ? 'Dölj' : 'Visa'} köpta och mottagna (${arch.length})</button></div>
      ${st.showArchive ? `<div class="rows" style="margin-top:12px">${arch.map((it, i) => rowHtml(it, i, ctx(), true)).join('')}</div>` : ''}`;
    hydrate($s('archive'));
    $('[data-toggle]', $s('archive')).onclick = () => { st.showArchive = !st.showArchive; renderArchive(); };
    $$('[data-id]', $s('archive')).forEach((a) => (a.onclick = (e) => { e.preventDefault(); const it = st.items.find((x) => x.id === a.dataset.id); if (it) open(it); }));
  }

  let sortable = null;
  async function toggleReorder() {
    st.reorder = !st.reorder;
    if (st.reorder && curLayout() === 'note') await api.updateList(listId, { 'theme.layout': 'grid' });
    if (!st.reorder) { sortable?.destroy(); sortable = null; }
    renderToolbar(); renderFilters(); renderItems();
    if (st.reorder) toast('Dra i "Dra" på kortet för att flytta det');
  }
  async function enableSortable(box) {
    const { default: Sortable } = await import('../vendor/sortable.js');
    const grid = box.firstElementChild;
    sortable?.destroy();
    sortable = Sortable.create(grid, {
      animation: 200,
      // dra i remsan "Dra" längst ned på kortet – resten av kortet scrollar som vanligt
      handle: '.drag-bar',
      forceFallback: true, fallbackOnBody: true,
      ghostClass: 'sortable-ghost', chosenClass: 'sortable-chosen', dragClass: 'sortable-drag',
      scroll: true, scrollSensitivity: 90, scrollSpeed: 14, bubbleScroll: true,
      onChoose: () => { navigator.vibrate?.(12); },
      onStart: () => grid.classList.add('dragging'),
      onEnd: () => {
        grid.classList.remove('dragging');
        api.reorder(listId, $$('[data-id]', grid).map((a) => a.dataset.id)).catch(errorToast);
      },
    });
  }

  let synced = false;
  function syncPrices() {
    if (synced || !api.isBuy(st.list) || !api.canWatch() || !st.items.some((i) => i.watch)) return;
    synced = true;
    api.syncWatches(st.list, st.items).catch((e) => console.warn('prisbevakning', e.message));
  }
  // rättar räknaren först när listan och önskningarna hunnit bli i fas (annars kan den skriva över pågående ändringar)
  let fixT;
  function fixCount() {
    clearTimeout(fixT);
    fixT = setTimeout(() => {
      const n = openItems().length;
      if (st.list && st.list.itemCount !== n && st.list.owner === api.uid()) api.updateList(listId, { itemCount: n }).catch(() => {});
    }, 2000);
  }
  async function linkChecks() {
    if (st.checked || !api.cfg.workerUrl) return;
    st.checked = true;
    const week = 7 * 86400000;
    const todo = openItems().filter((i) => i.links?.[0]?.url && (!i.linkCheck || Date.now() - i.linkCheck.at > week)).slice(0, 4);
    for (const it of todo) {
      try {
        const r = await api.checkLink(it.links[0].url);
        await api.updateItem(listId, it.id, { linkCheck: { at: Date.now(), ok: !!r.ok, avail: r.availability || null, price: r.price ?? null } });
      } catch (e) { console.warn('länkkontroll', e.message); }
    }
  }

  function thanksList() {
    const rows = openItems().concat(st.items.filter((i) => i.status !== 'open' && !i.deletedAt)).map((it) => ({ it, r: resOf(it) })).filter((x) => x.r && x.r.rs.length);
    import('../ui.js').then(({ openSheet }) => openSheet({
      title: 'Tacklista',
      html: rows.length ? `<div class="stack">${rows.map(({ it, r }) => `<div class="row"><div class="grow"><b>${esc(it.title)}</b><div class="muted small">${r.rs.map((x) => esc(x.byName) + (x.kind === 'part' ? ` (${fmtPrice(x.amount)})` : '')).join(', ')}</div></div></div>`).join('<hr class="hr" style="margin:6px 0">')}</div>` : '<p class="muted">Inga reservationer på listan.</p>',
    }));
  }

  return () => { unsubs.forEach((u) => u()); resUnsub?.(); sortable?.destroy(); };
}

// ── kort, rader och lapp ──
function pills(it, c, r) {
  const p = [];
  const pl = api.prioLabels(c.list);
  if (it.starred) p.push(`<span class="pill star">${icon('starfill', 12)} ${pl.high}</span>`);
  else if (it.low) p.push(`<span class="pill low">${pl.low}</span>`);
  if (c.owner && it.linkCheck) {
    const lc = it.linkCheck;
    if (!lc.ok) p.push(`<span class="pill warn">${icon('info', 12)} Länken fungerar inte</span>`);
    else if (lc.avail === 'out_of_stock') p.push(`<span class="pill warn">Slut i lager</span>`);
    else if (lc.price != null && it.price != null && lc.price < it.price) p.push(`<span class="pill warn">Billigare nu</span>`);
  }
  if (c.owner && it.status === 'open' && it.priceDrop && it.price === it.priceDrop.to && Date.now() - it.priceDrop.at < 14 * 864e5) p.push(`<span class="pill drop">${icon('down', 12)} ${fmtPrice(it.priceDrop.from - it.priceDrop.to, it.currency)} billigare</span>`);
  else if (c.owner && it.watch && it.status === 'open') p.push(`<span class="pill watch" title="Priset bevakas">${icon('bell', 12)}</span>`);
  if ((it.qty || 1) > 1) p.push(`<span class="pill qty">${r ? r.left : it.qty} st</span>`);
  if (it.groupGift) p.push(`<span class="pill group">${icon('handshake', 12)} Gå ihop</span>`);
  return p.join('');
}
function overlay(it, c, r) {
  if (!r) return '';
  if (c.owner && r.rs.length) return `<div class="resv"><span>${icon('check', 14)} ${esc(r.rs.map((x) => x.byName).join(', '))}</span></div>`;
  if (r.mine && (r.mine.kind === 'full')) return `<div class="resv mine"><span>${icon('check', 14)} Du har reserverat</span></div>`;
  if (r.full) return `<div class="resv"><span>${icon('check', 14)} Reserverad</span></div>`;
  return '';
}
function tagsHtml(it, c, max = 3) {
  if (c.show.fields === false || !it.fields?.length) return '';
  return `<div class="tags">${it.fields.filter((f) => f.v).slice(0, max).map((f) => `<span class="tag">${f.k ? esc(f.k) + ': ' : ''}<b>${esc(f.v)}</b></span>`).join('')}</div>`;
}
function progressHtml(it, r) {
  if (!it.groupGift || !it.price || !r || !r.partSum) return '';
  return `<div class="progress" title="${fmtPrice(r.partSum)} av ${fmtPrice(it.price)}"><i style="width:${Math.min(100, (r.partSum / it.price) * 100)}%"></i></div>`;
}
export function cardHtml(it, i, c, reorder = false) {
  const r = c.resOf(it);
  const store = c.show.store !== false ? it.links?.[0]?.store || '' : '';
  const price = c.show.price !== false && it.price != null ? priceHtml(it.price, it.currency) : '';
  // i "ändra ordning" är kortet ingen länk (annars visar telefonen länkförhandsvisning när man håller inne)
  const tag = reorder ? 'div' : 'a';
  return `<${tag} class="card" ${reorder ? '' : `href="#/l/${c.list.id}?item=${it.id}"`} data-id="${it.id}" style="--i:${Math.min(i, 14)}" aria-label="${esc(it.title)}">
    <div class="img">${imgTag(it.image, { alt: '', fit: it.imgFit === 'cover' ? 'cover' : null })}${pills(it, c, r)}${overlay(it, c, r)}${api.isBuy(c.list) && c.owner && !reorder ? `<button type="button" class="buy-check" data-bought="${it.id}" aria-label="Markera som köpt">${icon('check', 18)}</button>` : ''}</div>
    <div class="body"><div class="t">${esc(it.title)}</div>${tagsHtml(it, c)}${progressHtml(it, r)}
      ${price || store ? `<div class="row" style="justify-content:space-between;align-items:baseline;gap:6px"><span class="p">${price}</span><span class="s">${esc(store)}</span></div>` : ''}
      ${c.show.note !== false && it.note && c.display === 'text' ? `<div class="small muted" style="font-style:italic">${esc(it.note)}</div>` : ''}
    </div>${reorder ? `<div class="drag-bar" aria-hidden="true">${icon('drag', 18)}<span>Dra</span></div>` : ''}</${tag}>`;
}
export function rowHtml(it, i, c, archived = false) {
  const r = c.resOf(it);
  let tag = '';
  if (archived) tag = `<span class="rtag">${it.status === 'received' ? 'Fick i present' : 'Köpt själv'}</span>`;
  else if (r && c.owner && r.rs.length) tag = `<span class="rtag">${esc(r.rs.map((x) => x.byName).join(', '))}</span>`;
  else if (r && r.mine) tag = `<span class="rtag mine">Du har reserverat</span>`;
  else if (r && r.full) tag = `<span class="rtag">Reserverad</span>`;
  const price = c.show.price !== false && it.price != null ? priceHtml(it.price, it.currency) : '';
  return `<a class="row-item" href="#/l/${c.list.id}?item=${it.id}" data-id="${it.id}" style="--i:${Math.min(i, 14)}">
    <div class="thumb">${imgTag(it.image, { alt: '', fit: it.imgFit === 'cover' ? 'cover' : null })}</div>
    <div class="mid"><div class="t">${it.starred ? `<span style="color:var(--acc)">${icon('starfill', 13)}</span> ` : ''}${esc(it.title)}${it.low ? ` <span class="rtag low">${api.prioLabels(c.list).low}</span>` : ''}</div>${tagsHtml(it, c, 4)}
      ${c.show.store !== false && it.links?.[0]?.store ? `<div class="tiny muted">${esc(it.links[0].store)}</div>` : ''}${progressHtml(it, r)}</div>
    <div class="end"><span class="p">${price}</span>${tag}${api.isBuy(c.list) && c.owner && !archived ? `<button type="button" class="buy-check inline" data-bought="${it.id}" aria-label="Markera som köpt">${icon('check', 16)}</button>` : ''}</div></a>`;
}
export function noteHtml(items, c, anim = '') {
  const l = c.list;
  return `<div class="note ${anim}">
    <div class="note-head"><h2>Önskelista</h2><div class="sub">${esc(l.title)} · ${esc(l.forOther || (l.ownerName || '').split(' ')[0])}</div><div class="orn">${icon('star', 12)}</div></div>
    ${items.map((it, i) => {
      const r = c.resOf(it);
      const reserved = r && (r.full || (c.owner && r.rs.length));
      const vars = (it.fields || []).filter((f) => f.v).map((f) => f.v).join(', ');
      const extra = [vars, it.starred ? '★ önskar mest' : it.low ? 'bonus' : '', reserved ? (c.owner ? r.rs.map((x) => x.byName).join(', ') : r.mine ? 'du har reserverat' : 'reserverad') : ''].filter(Boolean).join(' · ');
      return `<a class="note-line ${reserved ? 'res' : ''}" href="#/l/${l.id}?item=${it.id}" data-id="${it.id}" style="--i:${Math.min(i, 14)}">
        ${c.display !== 'text' ? `<div class="thumb">${imgTag(it.image, { alt: '' })}</div>` : ''}
        <div class="mid"><div class="l1"><span class="name">${esc(it.title)}</span><span class="dots"></span><span class="pr">${c.show.price !== false && it.price != null ? priceHtml(it.price, it.currency) : ''}</span></div>
        ${extra ? `<div class="l2">${esc(extra)}</div>` : ''}</div></a>`;
    }).join('')}
    <div class="note-foot"><div class="qrbox">${qrSvg(api.shareUrl(l))}</div><div class="muted" style="font-style:italic">Skanna för att se bilder och länkar, och för att reservera.</div></div>
  </div>`;
}

// ── lägg till via delningslänk (#/add?url=…) ──
export async function addRoute(el, m, params) {
  const url = params.get('url') || (params.get('text') || '').match(/https?:\/\/\S+/)?.[0] || '';
  // från +Önska-knappen / iPhone-genvägen: det som lästes direkt på butikens sida
  const prefill = { title: params.get('t') || '', image: params.get('img') || '', price: params.get('p') || '', currency: params.get('c') || '' };
  el.innerHTML = `<header class="top">${brand()}</header>${loading()}`;
  if (!(await requireLogin('Logga in för att spara önskningen.'))) { go('#/'); return; }
  const lists = await waitLists();
  let list = lists.find((l) => l.id === state.currentListId) || (lists.length === 1 ? lists[0] : null);
  if (!list && lists.length) list = await chooseList(lists, 'Vilken lista?');
  if (!lists.length) { const id = await newListSheet(); list = id ? (await api.getList(id)) : null; }
  if (!list) { go('#/'); return; }
  go('#/l/' + list.id);
  setTimeout(() => openEditor({ list, url, prefill }), 350);
}
// ── import från GoWish via +Önska-knappen (#/import?gw=…) ──
export async function importRoute(el, m, params) {
  let data = null;
  try { data = JSON.parse(params.get('gw') || 'null'); } catch {}
  el.innerHTML = `<header class="top">${brand()}</header>${loading()}`;
  if (!(await requireLogin('Logga in för att importera.'))) { go('#/'); return; }
  const lists = await waitLists();
  let list = lists.find((l) => l.id === state.currentListId) || (lists.length === 1 ? lists[0] : null);
  if (!list && lists.length) list = await chooseList(lists, 'Importera till vilken lista?');
  if (!lists.length) { const id = await newListSheet(); list = id ? (await api.getList(id)) : null; }
  if (!list) { go('#/'); return; }
  go('#/l/' + list.id);
  const importUrl = params.get('url') || '';
  setTimeout(() => openEditor({ list, tab: 'import', imported: data || (importUrl ? null : { items: [] }), importUrl }), 350);
}
function waitLists() {
  return new Promise((resolve) => {
    if (state.listsReady) return resolve(state.lists);
    const off = api.watchMyLists((l) => { state.lists = l; state.listsReady = true; setTimeout(() => off(), 0); resolve(l); });
  });
}
export async function globalAdd() {
  if (!(await requireLogin('Logga in för att skapa önskningar.'))) return;
  if (hooks.addWish) return hooks.addWish();
  const lists = await waitLists();
  if (!lists.length) { const id = await newListSheet(); if (id) { const l = await api.getList(id); openEditor({ list: l }); } return; }
  const list = lists.length === 1 ? lists[0] : await chooseList(lists, 'Lägg till i vilken lista?');
  if (list) { go('#/l/' + list.id); setTimeout(() => openEditor({ list }), 350); }
}
