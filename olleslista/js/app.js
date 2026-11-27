// Olles lista – start, router, meny och tema.
import * as api from './api.js';
import { state, hooks, go } from './state.js';
import { $, esc, icon, toast, errorToast, closeAllSheets, loadRates, setPriceOrder } from './ui.js';
import * as L from './views/lists.js';
import * as S from './views/social.js';
import { handleEmailLinkReturn, requireLogin } from './views/auth.js';

const app = $('#app');
const nav = $('#nav');

// ── tema ──
export function setTheme(t) {
  localStorage.setItem('ol_theme', t);
  applyTheme();
  if (api.user && api.user.theme !== t) api.updateMe({ theme: t }).catch(() => {});
}
function applyTheme() {
  const t = localStorage.getItem('ol_theme') || 'auto';
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelectorAll('meta[name=theme-color]').forEach((m) => m.setAttribute('content', dark ? '#0e0e0d' : '#faf8f4'));
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

// ── router ──
const routes = [
  [/^\/?$/, L.homePage],
  [/^\/l\/([^/?]+)/, L.listPage],
  [/^\/s\/([^/?]+)/, L.shareRoute],
  [/^\/p\/([^/?]+)/, S.profilePage],
  [/^\/add/, L.addRoute],
  [/^\/import/, L.importRoute],
  [/^\/folj/, S.followingPage],
  [/^\/reserverat/, S.reservedPage],
  [/^\/profil/, S.mePage],
  [/^\/santa\/join\/([^/?]+)/, S.santaJoinPage],
  [/^\/santa\/([^/?]+)/, S.santaPage],
  [/^\/santa/, S.santaListPage],
  [/^\/papperskorg/, S.trashPage],
  [/^\/arkiv/, S.archivePage],
  [/^\/installningar/, S.settingsPage],
  [/^\/hjalp/, S.helpPage],
];
let cleanup = null;
let routeSeq = 0;
async function route() {
  const seq = ++routeSeq;
  closeAllSheets();
  try { cleanup?.(); } catch (e) { console.warn(e); }
  cleanup = null;
  const raw = (location.hash || '#/').slice(1);
  const [path, qs] = raw.split('?');
  const params = new URLSearchParams(qs || '');
  for (const [re, fn] of routes) {
    const m = path.match(re);
    if (!m) continue;
    app.innerHTML = '';
    const page = document.createElement('div');
    page.className = 'page';
    app.appendChild(page);
    window.scrollTo({ top: 0 });
    renderNav(path);
    try {
      const c = await fn(page, m, params, { setTheme });
      if (seq !== routeSeq) { c?.(); return; }
      cleanup = c || null;
    } catch (e) { errorToast(e); }
    return;
  }
  location.replace('#/');
}

// ── meny ──
function renderNav(path = (location.hash || '#/').slice(1).split('?')[0]) {
  const unread = state.inbox.filter((n) => !n.read).length;
  if (!api.isReal()) {
    const onWelcome = path === '/' || path === '';
    nav.className = 'nav guest' + (onWelcome ? ' hidden' : '');
    nav.innerHTML = `${api.me ? `<a href="#/reserverat" ${path.startsWith('/reserverat') ? 'aria-current="page"' : ''}>${icon('bookmark', 19)} Reserverat</a>` : ''}<a href="#/" data-own>${icon('gift', 19)} Egen lista</a>`;
    return;
  }
  const cur = (p) => (p === '/' ? (path === '/' || path.startsWith('/l/')) : path.startsWith(p)) ? 'aria-current="page"' : '';
  nav.className = 'nav';
  nav.innerHTML = `
    <a href="#/" ${cur('/')} aria-label="Mina listor">${icon('box', 22)}</a>
    <a href="#/folj" ${cur('/folj')} aria-label="Följer${unread ? `, ${unread} olästa` : ''}">${icon('users', 22)}${unread ? `<span class="badge-dot">${unread > 9 ? '9+' : unread}</span>` : ''}</a>
    <button class="add" data-add aria-label="Lägg till önskning">${icon('plus', 24, 2)}</button>
    <a href="#/reserverat" ${cur('/reserverat')} aria-label="Reserverat">${icon('bookmark', 22)}</a>
    <a href="#/profil" ${cur('/profil') || cur('/installningar') || cur('/santa') || cur('/arkiv') || cur('/papperskorg') || cur('/hjalp')} aria-label="Profil">${icon('user', 22)}</a>`;
  nav.querySelector('[data-add]').onclick = () => L.globalAdd().catch(errorToast);
}
hooks.renderNav = renderNav;

// ── notiser ──
let inboxUnsub = null, inboxFirst = true, lastTop = 0;
function watchInbox() {
  inboxUnsub?.(); inboxUnsub = null; state.inbox = []; inboxFirst = true;
  if (!api.isReal()) return renderNav();
  inboxUnsub = api.watchInbox((items) => {
    state.inbox = items;
    const newest = items[0]?.at || 0;
    if (!inboxFirst && newest > lastTop && !items[0].read) {
      const n = items[0];
      const text = n.type === 'new_item' ? `${n.fromName} lade till ${n.text}` : n.type === 'nudge' ? `${n.fromName} ${n.text}` : n.type === 'invite' ? `${n.fromName} bjöd in dig till ${n.listTitle}` : n.text || 'Ny notis';
      toast(text, { action: 'Visa', onAction: () => go('#/folj') });
      if (document.hidden && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try { new Notification('Olles lista', { body: text, icon: 'icons/icon-192.png' }); } catch {}
      }
    }
    lastTop = Math.max(lastTop, newest); inboxFirst = false;
    renderNav();
  });
}
function remindOnce() {
  // påminnelse en gång per dag om listor man följer som snart är aktuella
  if (!api.isReal()) return;
  const key = 'ol_remind_' + new Date().toDateString();
  if (localStorage.getItem(key)) return;
  const off = api.watchFollowing((f) => {
    setTimeout(() => off(), 0);
    const soon = f.filter((x) => { if (!x.date) return false; const d = Math.round((new Date(x.date).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000); return d >= 0 && d <= 7; });
    if (soon.length) { localStorage.setItem(key, '1'); toast(`${soon[0].title} är snart – ${soon.length > 1 ? `och ${soon.length - 1} till` : 'kolla listan'}`, { action: 'Visa', onAction: () => go('#/l/' + soon[0].listId), ms: 6000 }); }
  });
}

// ── start ──
async function boot() {
  applyTheme();
  app.innerHTML = `<div class="welcome"><img class="wicon" src="icons/ikon-A-transparent.png" alt=""><p>Laddar…</p></div>`;
  // delningsmål (Android) och länkar med ?url=
  const sp = new URLSearchParams(location.search);
  const shared = sp.get('url') || (sp.get('text') || '').match(/https?:\/\/\S+/)?.[0];
  try { await api.init(); } catch (e) { console.error(e); app.innerHTML = `<div class="empty"><div class="big">Kunde inte starta</div><p>${esc(e.message)}</p></div>`; return; }
  if (api.isDemo()) document.body.insertAdjacentHTML('afterbegin', `<div class="demo-bar">Demoläge – allt sparas bara i den här webbläsaren. Byt användare under Profil för att testa hur andra ser listan.</div>`);
  if (sp.has('inlogg') || sp.has('oobCode') || sp.get('mode') === 'signIn') await handleEmailLinkReturn();
  if (shared) {
    // Android-delning skickar med sidans rubrik – den används om sidan inte går att läsa
    const t = (sp.get('title') || '').trim();
    history.replaceState(null, '', location.pathname + '#/add?' + new URLSearchParams(t && !/^https?:/.test(t) ? { url: shared, t } : { url: shared }));
  }
  else if ([...sp.keys()].length) history.replaceState(null, '', location.pathname + location.hash);
  if (api.user?.theme && !localStorage.getItem('ol_theme')) { localStorage.setItem('ol_theme', api.user.theme); applyTheme(); }
  if (api.user?.priceOrder && !localStorage.getItem('ol_priceorder')) setPriceOrder(api.user.priceOrder);
  let lastUid = api.me?.uid || null, lastReal = api.isReal();
  api.on('auth', () => {
    const uid = api.me?.uid || null;
    const real = api.isReal();
    if (real !== lastReal || (real && uid !== lastUid) || (!uid && lastUid)) {
      lastUid = uid; lastReal = real;
      state.lists = []; state.listsReady = false;
      watchInbox(); route(); remindOnce();
    } else { lastUid = uid; renderNav(); }
  });
  window.addEventListener('hashchange', route);
  // växelkurser för priser i andra valutor; rita om första gången de finns
  loadRates().then((first) => { if (first && !document.querySelector('.sheet-wrap')) route(); });
  watchInbox();
  remindOnce();
  await route();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();
