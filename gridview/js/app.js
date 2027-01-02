// Gridview Hub: vyerna och det som händer när man klickar, drar och skriver.
import * as store from './store.js';
import * as cloud from './cloud.js';
import * as files from './files.js';
import * as view from './map.js';
import { heights } from './terrain.js';
import * as lands from './land.js';
import { plan, farthest } from './plan.js';
import { KINDS, LIMITS, LEGAL, CEILING, MAX_POINTS, kind, clean, ready, points, orbit, point } from './model.js';
import { clamp, length, size, bearing } from './geo.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const use = (id) => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const small = matchMedia('(max-width: 820px)');
const GUEST = 'gridview:utan-konto'; const SHOWN = 'gridview:höjdlager';
const memory = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* Sparas inte. */ } } };

let screen = 'list';          // list, new, edit
let id = null;                // uppdraget som är öppet
let m = null;
let now = null;               // uträkningen av det
let fault = '';               // varför det inte går att räkna ut
let past = []; let future = [];
let state = { drawing: false, selected: null, home: false, more: false, about: false };
let land = null;              // höjderna runt uppdraget, från terrain.js
let landText = '';            // varför de saknas, eller att de hämtas
let ground = null;            // rutten, marken och träden i genomskärning

// ---------- Små hjälpare ----------

const minutes = (s) => (s < 3600 ? `${Math.max(1, Math.round(s / 60))} min` : `${Math.floor(s / 3600)} h ${Math.round(s % 3600 / 60)} min`);
const metres = (v) => (v >= 1000 ? `${(v / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(v)} m`);
const comma = (v, n = 1) => v.toFixed(n).replace('.', ',');
const surface = (v) => (v >= 10000 ? [comma(v / 10000, v >= 100000 ? 0 : 1), 'ha'] : [Math.round(v).toLocaleString('sv-SE'), 'm²']);

let toastTimer;
function toast(text, ms = 4500) {
  $('toast').textContent = text; $('toast').classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), ms);
}

/** Frågar innan något som inte går att ångra. */
function ask(title, text, yes, action) {
  const box = $('ask');
  box.innerHTML = `<h2>${esc(title)}</h2><p>${esc(text)}</p><form method="dialog" class="words"><button class="word" value="">Avbryt</button><button class="get" value="yes">${esc(yes)}</button></form>`;
  box.onclose = () => { if (box.returnValue === 'yes') action(); };
  box.returnValue = ''; box.showModal();
}

// ---------- Ändringar, ångra och spara ----------

// Höjderna är stora och går att hämta igen, så de är inte med i ångra-listan.
const bare = (d) => JSON.stringify({ ...d, terrain: undefined });
const snapshot = () => bare(m);
/** Ropas när en ändring är klar: sparar, och gör den möjlig att ångra. */
function commit(redraw = true) {
  const text = snapshot();
  if (past.at(-1) !== text) { past.push(text); if (past.length > 200) past.shift(); future = []; store_(); }
  if (redraw) { refresh(); renderPanel(); }
}
function store_() {
  if (!ready(m) && !store.get(id)) return;
  if (!store.put(id, m)) toast('Uppdraget kunde inte sparas i webbläsaren. Spara det som fil.');
}
function step(from, to) {
  if (from === past ? past.length < 2 : !future.length) return;
  to.push(from.pop());
  m = JSON.parse(past.at(-1)); useLand();
  state.selected = null;
  if (!points(m).length) state.drawing = true;
  store_(); refresh(); renderPanel();
}
const undo = () => step(past, future);
const redo = () => step(future, past);

// ---------- Vyerna ----------

function openList(push = true) {
  store.flushAll();
  screen = 'list'; id = m = now = null; state = { drawing: false, selected: null, home: false, more: false, about: false };
  if (push && location.hash) history.pushState(null, '', location.pathname + location.search);
  document.title = 'Gridview Hub';
  document.body.classList.remove('low');
  render();
}
function open(newId, data, { fit = true, push = true } = {}) {
  screen = 'edit'; id = newId; m = structuredClone(data);
  if (m.home === undefined) delete m.home;
  past = [snapshot()]; future = []; ground = null; now = null; land = m.terrain?.canopy ? m.terrain : null; landText = '';
  state = { drawing: !points(m).length, selected: null, home: false, more: false, about: false };
  if (push) history.pushState(null, '', `#/${id}`);
  render();
  if (small.matches && state.drawing) fold(true);
  if (fit) view.fit(now?.path ?? points(m));
}
function create(what) {
  const names = new Set(store.list().map((r) => r.data.name));
  let name = KINDS[what].name; for (let i = 2; names.has(name); i++) name = `${KINDS[what].name} ${i}`;
  open(store.newId(), { name, ...KINDS[what].blank() }, { fit: false });
  if (view.map.getZoom() < 15) toast('Sök eller zooma in till platsen och klicka sedan på kartan.');
}
function route() {
  const wanted = location.hash.match(/^#\/([a-z0-9]+)$/i)?.[1];
  if (wanted && wanted === id) return;
  const found = wanted && store.get(wanted);
  if (found) open(wanted, found.data, { push: false });
  else if (screen !== 'list' && !wanted) openList(false);
}

function render() {
  $('side').hidden = $('tools').hidden = false;
  renderPanel(true); refresh();
  document.querySelector('[data-map=fit]').hidden = screen !== 'edit';
}

const SYNC = {
  local: ['off', 'Sparas bara i den här webbläsaren'], loading: ['off', 'Hämtar…'], saving: ['off', 'Sparar…'], synced: ['', 'Synkat'],
  offline: ['warn', 'Utan nät. Synkas när du är ansluten igen.'], denied: ['warn', 'Databasen nekar. Reglerna för Gridview saknas i Firebase.'],
};
const sync = () => { const [cls, text] = SYNC[store.status]; return `<span class="sync ${cls}">${text}</span>`; };

/** Uppdragets form som en liten bild. */
function thumb(d) {
  const pts = d.orbit ? d.waypoints.slice(0, d.orbit.shots).map((p) => [p.lat, p.lon]) : points(d);
  if (pts.length < 2) return '<svg></svg>';
  const k = Math.cos(pts[0][0] * Math.PI / 180);
  const xs = pts.map((p) => p[1] * k); const ys = pts.map((p) => -p[0]);
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
  const [w, h] = [Math.max(...xs) - x0, Math.max(...ys) - y0];
  const s = 40 / (Math.max(w, h) || 1);
  const line = xs.map((x, i) => `${(3 + (x - x0) * s + (40 - w * s) / 2).toFixed(1)},${(3 + (ys[i] - y0) * s + (40 - h * s) / 2).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 46 46" aria-hidden="true"><${kind(d) === 'route' ? 'polyline' : 'polygon'} points="${line}"/></svg>`;
}
function summary(d) {
  const p = ready(d) ? plan(d) : { error: true };
  return [KINDS[kind(d)].short ?? KINDS[kind(d)].name, ...(p.error ? [] : [minutes(p.time), `${p.count} ${p.count === 1 ? 'bild' : 'bilder'}`]), ...(d.area ? [surface(size(d.area)).join(' ')] : [])].join(' · ');
}

function renderPanel(fresh = false) {
  const panel = $('panel'); const scroll = panel.scrollTop;
  panel.append($('facts')); document.body.append($('facts'));
  const active = document.activeElement?.id;
  panel.innerHTML = screen === 'edit' ? editor() : screen === 'new' ? chooser() : overview();
  if (small.matches && screen === 'edit') panel.querySelector('.name').after($('facts')); 
  panel.scrollTop = fresh ? 0 : scroll;
  if (!fresh && active) $(active)?.focus();
  if (screen === 'edit') { details(); landNote(); }
  paintSliders(); renderHint();
  document.body.classList.toggle('drawing', screen === 'edit' && (state.drawing || state.home));
  measure();
}
function measure() {
  const side = $('side').getBoundingClientRect();
  view.setCover(small.matches ? { left: 0, top: 60, bottom: innerHeight - side.top } : { left: $('panel').offsetWidth, top: 60, bottom: $('facts').hidden ? 0 : $('facts').offsetHeight - 60 });
}

function overview() {
  const user = store.currentUser(); const rows = store.list();
  return `<header class="brand"><svg aria-hidden="true"><use href="#mark"/></svg><h1>Gridview Hub</h1></header>
    <div class="new"><button class="get" data-do="new">Nytt uppdrag</button><button class="word" data-do="file">Öppna fil</button></div>
    ${rows.length ? `<ul class="missions">${rows.map((r) => `<li><button data-open="${esc(r.id)}">${thumb(r.data)}<span><b>${esc(r.data.name)}</b><span class="muted">${summary(r.data)}</span></span></button></li>`).join('')}</ul>`
    : `<p class="empty muted">${store.status === 'loading' ? 'Hämtar dina uppdrag…' : 'Inga uppdrag än. Rita ett nytt, eller öppna en fil med KMZ, KML eller CSV.'}</p>`}
    <div class="foot"><p>${sync()}</p><div class="account">${user ? `<span>${esc(user.email ?? 'Inloggad')}</span><button class="word" data-do="logout">Logga ut</button>` : '<span class="muted">Logga in för att synka med appen</span><button class="word" data-do="login">Logga in</button>'}</div></div>`;
}
const chooser = () => `<div class="top"><button class="back" data-do="list">${use('i-back')}Uppdrag</button></div><h1 class="title">Nytt uppdrag</h1>
  <div class="kinds">${Object.entries(KINDS).map(([k, v]) => `<button data-create="${k}"><b>${v.name}</b><span class="muted">${v.text}</span></button>`).join('')}
  <button data-do="file"><b>Öppna fil</b><span class="muted">KMZ, KML, GeoJSON eller Litchis CSV</span></button></div>`;

const HEIGHT = {
  '': ['Flyghöjd', 'Räknas från startplatsen, även om marken lutar.'],
  ground: ['Höjd över marken', 'Drönaren går aldrig lägre än så. I branta backar kan det bli lite mer. Träd och hus är inte inräknade.'],
  trees: ['Höjd över träden', 'Räknas från trädtopparna, och från marken där det är öppet. Laserdata kan vara flera år gammal och missar ofta den högsta toppen, så ha god marginal. Hus och ledningar kan saknas.'],
};
const slider = (key, label, value, lo, hi, unit, by = 1) => `<div class="slide"><label for="f-${key}">${label}</label>
  <span class="value"><input type="number" inputmode="decimal" data-key="${key}" id="n-${key}" aria-label="${label}" min="${lo}" max="${hi}" step="${by}" value="${+(+value).toFixed(1)}"> ${unit}</span>
  <input type="range" id="f-${key}" data-key="${key}" min="${lo}" max="${hi}" step="${by}" value="${value}"></div>`;
const pick = (key, options, chosen) => `<div class="choices">${options.map(([v, label]) => `<button data-pick="${key}" data-value="${v}" aria-pressed="${v === String(chosen)}">${label}</button>`).join('')}</div>`;
const toggle = (key, label, on) => `<label class="switch" for="t-${key}">${label}<input type="checkbox" role="switch" id="t-${key}" data-toggle="${key}" ${on ? 'checked' : ''}></label>`;

function editor() {
  const what = kind(m); const s = m.settings;
  const range = (k, label, unit, by) => slider(k, label, s[k], ...LIMITS[k], unit, by);
  const parts = [];
  if (what === 'orto' || what === '3d') {
    parts.push(pick('mode', [['orto', 'Ortofoto'], ['3d', '3D']], s.mode)
      + `<p class="note">${what === '3d' ? 'Ett rutnät rakt ner och två korsande med lutad kamera.' : 'Ett rutnät med kameran rakt ner, för en karta.'}</p>`
      + range('altitude', HEIGHT[s.follow ?? ''][0], 'm') + pick('follow', [['', 'Samma höjd'], ['ground', 'Följ marken'], ['trees', 'Följ träden']], s.follow ?? '')
      + `<p class="note">${HEIGHT[s.follow ?? ''][1]} Drönaren väjer inte för hinder.</p>`);
    if (state.selected !== null) parts.push(`<div class="step"><h2>Hörn ${state.selected + 1} av ${m.area.length}</h2><button class="word" data-do="point-remove">Ta bort</button></div>`);
  }
  if (what === 'house') {
    const o = m.orbit;
    parts.push(slider('o.radius', 'Avstånd från mitten', o.radius, 5, 150, 'm') + slider('o.low', 'Lägsta varvet', o.low, 5, CEILING, 'm') + slider('o.high', 'Högsta varvet', o.high, 5, CEILING, 'm')
      + slider('o.rings', 'Antal varv', o.rings, 1, 6, 'st') + slider('o.shots', 'Bilder per varv', o.shots, 8, 72, 'st')
      + slider('o.aim', 'Kameran siktar på höjden', o.aim, 0, 60, 'm')
      + '<p class="note">Höjderna räknas från startplatsen. Hela cirkeln måste vara fri från träd, ledningar och andra hus: drönaren väjer inte för hinder.</p>');
  }
  if (what === 'route') {
    const i = state.selected; const p = m.waypoints[i];
    if (p) {
      parts.push(`<div class="step"><h2>Punkt ${i + 1} av ${m.waypoints.length}</h2><span class="top"><button class="icon" data-do="point-prev" aria-label="Föregående punkt" ${i ? '' : 'disabled'}>${use('i-back')}</button><button class="icon" data-do="point-next" aria-label="Nästa punkt" ${i < m.waypoints.length - 1 ? '' : 'disabled'}>${use('i-next')}</button></span></div>`
        + slider('p.alt', 'Höjd', p.alt, 5, CEILING, 'm') + slider('p.pitch', 'Kamerans lutning', p.pitch, -90, 0, '°')
        + toggle('p.photo', 'Ta en bild', p.photo) + toggle('p.turn', 'Egen riktning på nosen', p.heading !== null)
        + (p.heading === null ? '' : slider('p.heading', 'Riktning', p.heading, 0, 359, '°')) + slider('p.hover', 'Vänta', p.hover, 0, 60, 's')
        + '<div class="words"><button class="word" data-do="point-all">Använd på alla punkter</button><button class="word" data-do="point-remove">Ta bort punkten</button></div>');
    } else parts.push('<p class="note">Klicka på en punkt på kartan för att ändra höjd, kamera och riktning. Höjden räknas från startplatsen. Drönaren följer inte marken och väjer inte för hinder.</p>');
    parts.push(`<div class="words"><button class="word" data-do="draw">${state.drawing ? 'Sluta lägga till punkter' : 'Lägg till punkter i slutet'}</button><button class="word" data-do="reverse">Vänd rutten</button></div>`);
  }
  const more = (m.area ? range('front', 'Överlapp framåt', '%') + range('side', 'Överlapp åt sidan', '%')
      + toggle('angle', 'Välj linjernas riktning själv', s.angle !== null) + (s.angle === null ? '' : slider('angle', 'Riktning', s.angle, 0, 175, '°', 5)) : '')
    + range('speed', 'Högsta fart', 'm/s', 0.5) + range('battery', 'Flyg hem när batteriet har', '%') + range('distance', 'Längst bort från start', 'm', 50)
    + '<p class="small" style="padding-top:8px">När uppdraget är klart</p>' + pick('finish', [['home', 'Flyg hem och landa'], ['hover', 'Stanna i luften']], s.finish);
  return `<div class="top"><button class="back" data-do="list">${use('i-back')}Uppdrag</button>
      <button class="icon" data-do="undo" title="Ångra" aria-label="Ångra" ${past.length > 1 ? '' : 'disabled'}>${use('i-undo')}</button><button class="icon" data-do="redo" title="Gör om" aria-label="Gör om" ${future.length ? '' : 'disabled'}>${use('i-redo')}</button></div>
    <input class="name" id="name" value="${esc(m.name)}" maxlength="80" aria-label="Uppdragets namn" autocomplete="off" spellcheck="false">
    ${parts.map((p) => `<section class="group">${p}</section>`).join('')}
    <details class="group" id="about" ${state.about ? 'open' : ''}><summary>Om flygningen${use('i-next')}</summary><dl id="details"></dl></details>
    <section class="group"><div class="small">Visa på kartan</div>${pick('shown', [['', 'Inget'], ['soil', 'Höjdkurvor'], ['trees', 'Trädhöjd']], shown)}<p class="note" id="landnote"></p></section>
    <details class="group" id="more" ${state.more ? 'open' : ''}><summary>Fler val${use('i-next')}</summary>${more}</details>
    <section class="group words"><button class="word" data-do="home">${m.home ? 'Ta bort startplatsen' : 'Sätt ut startplatsen'}</button>${what === 'house' && m.orbit.center ? '<button class="word" data-do="free">Gör om till egen rutt</button>' : ''}<button class="word" data-do="save">Spara som fil</button><button class="word" data-do="copy">Kopiera</button><button class="word" data-do="remove">Ta bort</button></section>
    <div class="foot"><p>${ready(m) ? sync() : '<span class="sync off">Sparas när du har ritat klart</span>'}</p></div>`;
}

function renderHint() {
  const box = $('hint'); let text = ''; let buttons = '';
  if (screen === 'edit' && state.home) { text = 'Klicka där du tänker starta'; buttons = '<button class="word" data-do="home-stop">Avbryt</button>'; }
  else if (screen === 'edit' && state.drawing) {
    const what = kind(m);
    if (what === 'house') text = 'Klicka mitt på huset';
    else if (what === 'route') text = m.waypoints.length ? 'Klicka ut fler punkter' : 'Klicka ut punkterna i ordning';
    else text = m.area.length < 3 ? 'Klicka ut ytans hörn' : 'Fler hörn, eller klar';
    if (points(m).length && what !== 'house') buttons = `<button class="word" data-do="undo">Ångra</button>${ready(m) ? '<button class="word" data-do="finish">Klar</button>' : ''}`;
  }
  box.hidden = !text; box.innerHTML = `<span>${text}</span>${buttons}`;
}

function paintSliders() { for (const r of document.querySelectorAll('input[type=range]')) r.style.setProperty('--p', `${(r.value - r.min) / (r.max - r.min) * 100}%`); }

// ---------- Rutten, siffrorna och höjden ----------

function refresh(whole = true) {
  if (screen !== 'edit') { now = null; $('facts').hidden = true; showLand(); view.drawList(store.list().filter((r) => ready(r.data)), (x) => open(x, store.get(x).data)); return; }
  if (m.settings.follow && m.terrain && !lands.covers(m.terrain, reach())) useLand();
  now = ready(m) ? plan(m) : null;
  fault = now?.error ?? ''; if (fault) now = null;
  view.drawShape(m, now, state.drawing);
  if (whole) view.drawHandles(m, state, edit);
  facts(); showLand(); measureGround();
}
let frame = 0;
/** Medan man drar räknas rutten om högst en gång per bild. */
const live = () => { frame ||= requestAnimationFrame(() => { frame = 0; if (m) refresh(false); }); };

function warnings() {
  const out = [];
  if (fault) out.push(fault);
  if (!now) return out;
  if (m.settings.follow) {
    if (now.waiting) out.push(landText === WAIT ? 'Hämtar markens höjd. Uppdraget går att flyga när den är klar.' : `${landText} Uppdraget går inte att flyga så här.`);
    if (now.above > CEILING) out.push(`${Math.round(now.above)} m över marken. Appen flyger högst ${CEILING} m.`);
    if (now.top > CEILING) out.push(`${Math.round(now.top)} m över startplatsen. Appen flyger högst ${CEILING} m. Starta högre upp eller flyg lägre.`);
  }
  if (ground?.trees != null && ground.trees < 10) out.push(ground.trees < 0 ? 'Rutten går genom träd. Flyg högre.' : `Bara ${Math.round(ground.trees)} m till trädtopparna.${m.settings.follow ? ' Appen startar inte under 10 m.' : ''}`);
  if (ground) {
    if (ground.least < (m.area ? 10 : 5)) out.push(ground.least < 0 ? 'Rutten går in i marken. Flyg högre.' : `Bara ${Math.round(ground.least)} m till marken som lägst.`);
    if (ground.most > LEGAL) out.push(`Som mest ${Math.round(ground.most)} m över marken. Över ${LEGAL} m krävs tillstånd.`);
  } else if (now.top > LEGAL) out.push(`Över ${LEGAL} m krävs tillstånd.`);
  if (m.home) {
    const far = farthest(now.path, m.home);
    if (far > m.settings.distance) out.push(`Rutten når ${metres(far)} från startplatsen, men gränsen är ${metres(m.settings.distance)}.`);
  }
  return out;
}
/** Det som inte får plats bland de stora siffrorna. */
function details() {
  const box = $('details'); if (!box) return;
  if (!now) { box.innerHTML = '<div><dt>Visas när rutten är klar</dt></div>'; return; }
  const from = m.home ?? now.path[0];
  const rows = [['Flygtid', minutes(now.time)], ['Flygsträcka', metres(now.length)], ['Längst bort från start', metres(farthest(now.path, from))], ['Högsta höjd', `${Math.round(now.top)} m`], ['Fart', `${comma(now.speed)} m/s`], ['Antal bilder', now.count]];
  if (ground) rows.push(['Höjd över marken', `${Math.round(ground.least)}–${Math.round(ground.most)} m`]);
  if (ground?.trees != null) rows.push(['Närmast ett träd', `${Math.round(ground.trees)} m`]);
  if (now.follow) rows.push(['Hemflygning på', `${Math.round(now.follow.returnHeight)} m över start`]);
  if (m.area) rows.push(['Antal stråk', now.turns.length / 2], ['Mellan bilderna', `${comma(now.spacing)} m`], ['En bild täcker', `${now.frame.map(Math.round).join(' × ')} m`], ['Ytan', surface(size(m.area)).join(' ')]);
  if (now.gsd) rows.push(['Upplösning', `${comma(now.gsd, 2)} cm/pixel`]);
  rows.push(['Batterier', now.batteries]);
  if (now.batteries > 1) rows.push(['Tid per batteri', `cirka ${minutes(now.time / now.batteries)}`], ['Batteribyten', now.batteries - 1]);
  box.innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
}
function facts() {
  details();
  const box = $('facts');
  const notes = m ? warnings() : [];
  box.hidden = !now && !notes.length;
  if (box.hidden) return;
  const list = [];
  if (now) {
    if (m.area) list.push(['Yta', ...surface(size(m.area))]);
    if (now.gsd) list.push(['Upplösning', comma(now.gsd), 'cm']);
    list.push(['Bilder', now.count, '']);
    list.push(['Sträcka', ...metres(now.length).split(' ')]);
    list.push(['Flygtid', ...minutes(now.time).split(/ (?=min)/)]);
    list.push(['Batterier', now.batteries, '']);
  }
  box.innerHTML = `${list.length ? `<dl class="figures">${list.map(([k, v, u]) => `<div><dt>${k}</dt><dd>${v}${u ? ` <small>${u}</small>` : ''}</dd></div>`).join('')}</dl>` : ''}
    ${notes.length ? `<ul class="warnings">${notes.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}${now && ground ? profile() : ''}`;
}

const WAIT = 'Hämtar höjder…'; const FROM = 'Räknat från ruttens början';
let landTimer; let landRound = 0;
/** Sätter in höjderna i uppdraget om det ska följa marken och de räcker till. */
function useLand() {
  if (!m.area) return;
  delete m.terrain;
  if (!m.settings.follow) { m.v = 1; return; }
  m.v = 3;
  if (land && lands.covers(land, reach()) && (m.settings.follow === 'ground' || land.canopy)) { const { missing, ...keep } = land; m.terrain = keep; }
}
const reach = () => [...points(m), ...(m.home ? [m.home] : [])];
/** Hämtar höjderna runt uppdraget när de saknas eller inte räcker, och ritar sedan om. */
function measureGround() {
  clearTimeout(landTimer);
  if (!now && !(m.settings.follow && ready(m))) { ground = null; return; }
  if (land && lands.covers(land, reach())) { cross(); return; }
  const mine = ++landRound; const owner = id;
  if (landText !== WAIT) { landText = WAIT; landNote(); }
  landTimer = setTimeout(async () => {
    let got = null; let why = '';
    try { got = await lands.fetchAround(reach()); why = got.missing ? `Trädhöjd saknas: ${got.missing}` : ''; } catch (e) { why = e.message; }
    if (mine !== landRound || owner !== id || !m) return;
    land = got; landText = why;
    if (got && m.settings.follow) { const old = JSON.stringify(m.terrain); useLand(); if (JSON.stringify(m.terrain) !== old) store_(); }
    if (got) { refresh(false); landNote(); } else { landNote(); await crossWithout(mine); }
  }, 350);
}
/** Genomskärningen ur rutnätet: [meter, flyghöjd, mark, trädtopp], allt över startplatsen. */
function cross() {
  if (!now) { ground = null; return; }
  if (now.follow) {
    const f = now.follow;
    ground = { rows: f.profile, least: f.least, most: f.most, trees: land.canopy?.some((v) => v > 0) ? f.trees : null };
  } else {
    const along = sample(now.path, 400); const from = lands.at(land, m.home ?? now.path[0])?.soil ?? 0;
    const rows = []; let [least, most, trees] = [Infinity, -Infinity, land.canopy ? Infinity : null];
    for (const p of along) {
      const h = lands.at(land, p); if (!h) continue;
      const gap = p[2] - (h.soil - from);
      least = Math.min(least, gap); most = Math.max(most, gap); if (h.tree > 0) trees = Math.min(trees, gap - h.tree);
      rows.push([p[3], p[2], h.soil - from, h.soil - from + (h.tree ?? 0)]);
    }
    ground = rows.length > 1 ? { rows, least, most, trees: Number.isFinite(trees) ? trees : null } : null;
  }
  facts(); measure(); showLand();
}
/** Är ytan för stor för rutnätet hämtas bara marken under rutten. */
async function crossWithout(mine) {
  ground = null;
  if (now) {
    try {
      const along = sample(now.path, 140); const h = await heights([m.home ?? now.path[0], ...along], 14);
      if (mine !== landRound || !m) return;
      const from = h.shift(); const gaps = along.map((p, i) => p[2] - (h[i] - from));
      ground = { rows: along.map((p, i) => [p[3], p[2], h[i] - from, h[i] - from]), least: Math.min(...gaps), most: Math.max(...gaps), trees: null };
    } catch { /* Utan höjder: rutten visas ändå. */ }
  }
  facts(); measure(); showLand();
}

let shown = memory.get(SHOWN) || '';
let drawn = null;
/** Höjdkurvor eller träd på kartan. Ritas bara om när något har ändrats. */
function showLand() {
  const key = screen === 'edit' && land && shown ? shown : '';
  if (drawn?.key === key && drawn.land === land) return;
  drawn = { key, land };
  const lines = key === 'soil' ? lands.contours(land) : null;
  view.drawLand(lines?.lines, key === 'trees' && land.canopy ? lands.treeImage(land) : null);
  drawn.step = lines?.step;
  landNote();
}
function landNote() {
  const box = $('landnote'); if (!box) return;
  box.innerHTML = landText ? esc(landText) : !land ? '' : shown === 'soil' ? `${comma(drawn?.step ?? 1).replace(',0', '')} m mellan kurvorna. Lantmäteriets laserdata.`
    : shown === 'trees' ? `<span class="ramp"><span>0 m</span><i></i><span>${lands.TALL} m</span></span>Skogsstyrelsen, ur laserdata.` : '';
}
view.map.on('mousemove', (e) => {
  const spot = $('under'); if (!spot || !land) return;
  const h = lands.at(land, [e.latlng.lat, e.latlng.lng]);
  spot.textContent = !h ? (m?.home ? '' : FROM) : `Här: marken ${Math.round(h.soil)} m över havet${h.tree >= 1 ? `, träd ${Math.round(h.tree)} m` : ''}`;
});
/** Jämnt fördelade punkter längs rutten: [lat, lon, höjd, meter från början]. */
function sample(path, n) {
  const total = length(path); const out = []; let gone = 0; let next = 0; const gap = total / (n - 1) || 1;
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]]; const leg = length([a, b]);
    while (leg && next <= gone + leg + 1e-6 && out.length < n) { const t = (next - gone) / leg; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, next]); next += gap; }
    gone += leg;
  }
  return out.length ? out : [[...path[0], 0]];
}
function profile() {
  const { rows } = ground; const W = 1000; const H = 76;
  let [lo, hi] = [0, 0]; for (const p of rows) { lo = Math.min(lo, p[2]); hi = Math.max(hi, p[1], p[3]); }
  hi = (hi - lo) * 1.15 + lo + 1;
  const far = rows.at(-1)[0] || 1; const thin = rows.filter((_, i) => i % Math.ceil(rows.length / 700) === 0);
  const line = (k) => thin.map((p) => `${(p[0] / far * W).toFixed(1)},${(H - (p[k] - lo) / (hi - lo) * H).toFixed(1)}`).join(' ');
  const fill = (k, color) => `<polygon points="0,${H} ${line(k)} ${W},${H}" fill="${color}" stroke="none"/>`;
  const soils = rows.map((p) => p[2]);
  return `<div class="profile"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Flyghöjd, mark och träd längs rutten">
    ${ground.trees === null ? '' : fill(3, 'rgb(120 170 90 / .55)')}${fill(2, ground.trees === null ? 'rgb(255 255 255 / .22)' : 'rgb(70 76 72)')}<polyline points="${line(1)}" vector-effect="non-scaling-stroke"/></svg>
    <p class="muted"><span>Över marken ${Math.round(ground.least)}–${Math.round(ground.most)} m</span>${ground.trees === null ? '' : `<span>Närmast träd ${Math.round(ground.trees)} m</span>`}<span>Marken skiljer ${Math.round(Math.max(...soils) - Math.min(...soils))} m</span><span id="under">${m.home ? '' : FROM}</span></p></div>`;
}

// ---------- Det man gör på kartan ----------

const where = (p) => [+p[0].toFixed(7), +p[1].toFixed(7)];
const edit = {
  select(i) { state.selected = state.selected === i ? null : i; state.drawing = false; if (small.matches && state.selected !== null) fold(false); refresh(); renderPanel(); },
  finish() { state.drawing = false; if (small.matches) { fold(false); setTimeout(() => { if (m) view.fit(now?.path ?? points(m)); }, 260); } refresh(); renderPanel(); },
  movePoint(i, p) { p = where(p); if (m.area) m.area[i] = p; else [m.waypoints[i].lat, m.waypoints[i].lon] = p; live(); },
  insert(i, p) {
    p = where(p);
    if (m.area) m.area.splice(i, 0, p);
    else if (m.waypoints.length < MAX_POINTS) { const a = m.waypoints[i - 1]; const b = m.waypoints[i]; m.waypoints.splice(i, 0, { ...a, lat: p[0], lon: p[1], alt: Math.round((a.alt + b.alt) / 2), hover: 0 }); }
    state.selected = i; live();
  },
  removePoint(i) {
    const list = m.area ?? m.waypoints; if (m.orbit || !list[i]) return;
    if (!state.drawing && list.length <= (m.area ? 3 : 2)) { toast(m.area ? 'Ytan behöver minst tre hörn.' : 'Rutten behöver minst två punkter.'); return; }
    list.splice(i, 1); state.selected = null; commit();
  },
  center(p) { m.orbit.center = where(p); m.waypoints = orbit(m.orbit); live(); },
  radius(r) { m.orbit.radius = clamp(Math.round(r), 5, 150); m.waypoints = orbit(m.orbit); live(); },
  moveHome(p) { m.home = where(p); live(); },
  drop() { commit(); },
};
view.map.on('click', (e) => {
  if (screen !== 'edit') return;
  const p = where([e.latlng.lat, L.Util.wrapNum(e.latlng.lng, [-180, 180], true)]);
  if (state.home) { m.home = p; state.home = false; commit(); return; }
  if (!state.drawing) { if (state.selected !== null) { state.selected = null; refresh(); renderPanel(); } return; }
  if (m.orbit) { m.orbit.center = p; m.waypoints = orbit(m.orbit); state.drawing = false; if (small.matches) fold(false); commit(); if (view.map.getZoom() < 18) view.fit(points(m)); return; }
  if (m.area) m.area.push(p);
  else if (m.waypoints.length >= MAX_POINTS) { toast(`En rutt får ha högst ${MAX_POINTS} punkter.`); return; }
  else m.waypoints.push(point({ alt: 30, pitch: -45, ...m.waypoints.at(-1), heading: null, hover: 0, lat: p[0], lon: p[1] }));
  commit();
});
view.map.on('dblclick', (e) => { if (state.drawing || state.home) L.DomEvent.stop(e); });
view.map.doubleClickZoom.disable();

/** Ändrar ett värde i uppdraget. Namnen börjar med p. för vald punkt och o. för varven runt ett hus. */
function change(key, value) {
  if (key === 'shown') { shown = value; memory.set(SHOWN, value); return; }
  if (key === 'follow') { if (value) m.settings.follow = value; else delete m.settings.follow; m.v = value ? 3 : 1; useLand(); return; }
  if (key.startsWith('o.')) { m.orbit[key.slice(2)] = value; if (m.orbit.center) m.waypoints = orbit(m.orbit); } 
  else if (key.startsWith('p.')) m.waypoints[state.selected][key.slice(2)] = value;
  else m.settings[key] = value;
}

const does = {
  new: () => { screen = 'new'; render(); },
  list: () => openList(),
  file: () => { $('file').accept = files.ACCEPT; $('file').click(); },
  login: () => showStart(),
  logout: async () => { store.flushAll(); await cloud.signOut(); openList(); },
  undo, redo,
  finish: () => edit.finish(),
  draw: () => { state.drawing = !state.drawing; state.selected = null; if (small.matches) fold(state.drawing); refresh(); renderPanel(); },
  home: () => { if (m.home) { delete m.home; commit(); } else { state.home = true; state.drawing = false; if (small.matches) fold(true); renderPanel(); } },
  'home-stop': () => { state.home = false; renderPanel(); },
  reverse: () => { m.waypoints.reverse(); state.selected = null; commit(); },
  'point-prev': () => { state.selected--; refresh(); renderPanel(); },
  'point-next': () => { state.selected++; refresh(); renderPanel(); },
  'point-remove': () => edit.removePoint(state.selected),
  'point-all': () => { const { lat, lon, heading, ...same } = m.waypoints[state.selected]; for (const p of m.waypoints) { Object.assign(p, same); if (heading === null) p.heading = null; } commit(); toast('Alla punkter har fått samma höjd, lutning, bild och väntan.'); },
  free: () => ask('Gör om till egen rutt?', 'Varje punkt går sedan att flytta för sig, men avstånd och varv går inte längre att ändra med reglagen.', 'Gör om', () => { delete m.orbit; commit(); }),
  copy: () => { const data = { ...structuredClone(m), name: `${m.name} kopia`.slice(0, 80) }; if (!ready(data)) return; const next = store.newId(); store.put(next, data); open(next, data); toast('Det här är kopian.'); },
  remove: () => { if (!store.get(id)) { openList(); return; } ask(`Ta bort ${m.name}?`, store.currentUser() ? 'Uppdraget försvinner även ur appen.' : 'Uppdraget går inte att få tillbaka.', 'Ta bort', () => { store.remove(id); openList(); }); },
  save: () => {
    if (!now) { toast('Rita klart uppdraget först.'); return; }
    const box = $('ask');
    box.innerHTML = `<h2>Spara som fil</h2><div class="kinds"><button data-do="save-kmz"><b>KMZ</b><span class="muted">För Gridview Pilot, Gridview Hub och Google Earth</span></button>${m.settings.follow ? '' : '<button data-do="save-csv"><b>CSV</b><span class="muted">För Litchi, med alla punkter i rutten</span></button>'}</div><form method="dialog" class="words"><button class="word">Avbryt</button></form>`;
    box.onclose = null; box.showModal();
  },
  'save-kmz': () => { files.save(files.toKmz(m), `${m.name}.kmz`); $('ask').close(); },
  'save-csv': () => {
    const pts = (m.type === 'route' ? m.waypoints : now.turns).map((p, i, all) => { const from = all[i - 1] ?? p; const to = i ? p : all[1] ?? p; return { ...p, track: bearing([from.lat, from.lon], [to.lat, to.lon]) }; });
    files.save(files.toCsv(pts, now.speed, now.spacing), `${m.name}.csv`); $('ask').close();
  },
};

document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.do) does[d.do]();
  else if (d.open) { const r = store.get(d.open); if (r) open(d.open, r.data); }
  else if (d.create) create(d.create);
  else if (d.pick) { change(d.pick, d.value); commit(); }
  else if (d.map) mapButton(d.map);
});
function mapButton(what) {
  if (what === 'in') view.map.zoomIn(); if (what === 'out') view.map.zoomOut();
  if (what === 'fit' && m) view.fit(now?.path ?? points(m));
  if (what === 'layer') toast(view.swapLayer(), 1500);
  if (what === 'here') {
    if (!navigator.geolocation) { toast('Webbläsaren kan inte ge din plats.'); return; }
    navigator.geolocation.getCurrentPosition(({ coords: c }) => { view.here([c.latitude, c.longitude], c.accuracy); view.look([c.latitude, c.longitude], 17); },
      (err) => toast(err.code === 1 ? 'Tillåt att sidan får se din plats i webbläsaren.' : 'Din plats gick inte att hitta.'), { enableHighAccuracy: true, timeout: 12000 });
  }
}

const panel = $('panel');
panel.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'name') { m.name = t.value.replace(/\s+/g, ' ').trim() || 'Uppdrag'; return; }
  if (!t.dataset.key || t.value === '') return;
  const v = +t.value; if (!(v >= +t.min && v <= +t.max)) return;
  change(t.dataset.key, v);
  for (const other of panel.querySelectorAll(`[data-key="${t.dataset.key}"]`)) if (other !== t) other.value = v;
  paintSliders(); live();
  if (t.dataset.key === 'p.heading' || t.dataset.key === 'o.radius') view.drawHandles(m, state, edit);
});
panel.addEventListener('change', (e) => {
  const t = e.target; if (!m) return;
  if (t.id === 'name') { t.value = m.name; commit(false); document.title = `${m.name} – Gridview Hub`; return; }
  if (t.dataset.toggle) {
    const p = m.waypoints?.[state.selected];
    if (t.dataset.toggle === 'angle') m.settings.angle = t.checked ? 0 : null;
    if (t.dataset.toggle === 'p.photo') p.photo = t.checked;
    if (t.dataset.toggle === 'p.turn') { const prev = m.waypoints[state.selected - 1]; p.heading = t.checked ? (prev ? Math.round(bearing([prev.lat, prev.lon], [p.lat, p.lon])) % 360 : 0) : null; }
  } else if (t.type === 'number') change(t.dataset.key, clamp(+t.value || +t.min, +t.min, +t.max));
  if (m.orbit && m.orbit.low > m.orbit.high) { if (t.dataset.key === 'o.low') m.orbit.high = m.orbit.low; else m.orbit.low = m.orbit.high; if (m.orbit.center) m.waypoints = orbit(m.orbit); }
  commit();
});
panel.addEventListener('toggle', (e) => { if (e.target.tagName === 'DETAILS') state[e.target.id] = e.target.open; }, true);
panel.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.target.id === 'name' || e.target.type === 'number')) e.target.blur(); });

document.addEventListener('keydown', (e) => {
  if (screen !== 'edit' || $('ask').open || !$('start').hidden || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox') return;
  const ctrl = e.ctrlKey || e.metaKey;
  if (ctrl && e.key.toLowerCase() === 'z') { e.preventDefault(); (e.shiftKey ? redo : undo)(); }
  else if (ctrl && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
  else if ((e.key === 'Delete' || e.key === 'Backspace') && state.selected !== null) { e.preventDefault(); edit.removePoint(state.selected); }
  else if (e.key === 'Escape' || (e.key === 'Enter' && !e.target.closest?.('button, summary, a, .pin'))) { if (state.home) does['home-stop'](); else if (state.drawing && ready(m)) edit.finish(); else if (state.selected !== null) edit.select(state.selected); }
});

// ---------- Panelen på telefon ----------

function fold(low) { document.body.classList.toggle('low', low); setTimeout(measure, 220); }
$('grip').addEventListener('click', () => fold(!document.body.classList.contains('low')));
let gripFrom = null;
$('grip').addEventListener('pointerdown', (e) => { gripFrom = e.clientY; $('grip').setPointerCapture(e.pointerId); });
$('grip').addEventListener('pointerup', (e) => { const d = e.clientY - gripFrom; if (Math.abs(d) > 24) { fold(d > 0); $('grip').addEventListener('click', (c) => c.stopImmediatePropagation(), { once: true, capture: true }); } });
$('grip').style.touchAction = 'none';
small.addEventListener('change', () => { if (!$('side').hidden) render(); });
addEventListener('resize', measure);

// ---------- Filer ----------

async function take(list) {
  let opened = 0; let last = null;
  for (const file of list) {
    try {
      for (const data of await files.read(file)) { last = { id: store.newId(), data }; store.put(last.id, data); opened++; }
    } catch (e) { console.warn(e); toast(`${file.name}: ${e.message || 'filen går inte att läsa.'}`, 7000); }
  }
  if (opened === 1) open(last.id, last.data);
  else if (opened) { openList(); view.fit(store.list().slice(0, opened).flatMap((r) => points(r.data))); toast(`${opened} uppdrag öppnades.`); }
}
$('file').addEventListener('change', async () => { await take([...$('file').files]); $('file').value = ''; });
let over = 0;
const hasFile = (e) => e.dataTransfer?.types.includes('Files') && $('start').hidden;
addEventListener('dragenter', (e) => { if (hasFile(e)) { over++; document.body.classList.add('dropping'); } });
addEventListener('dragleave', (e) => { if (hasFile(e) && --over <= 0) { over = 0; document.body.classList.remove('dropping'); } });
addEventListener('dragover', (e) => { if (hasFile(e)) e.preventDefault(); });
addEventListener('drop', (e) => { if (!hasFile(e)) return; e.preventDefault(); over = 0; document.body.classList.remove('dropping'); take([...e.dataTransfer.files]); });

// ---------- Sök plats ----------

const found = document.querySelector('#search ul');
$('search').addEventListener('submit', async (e) => {
  e.preventDefault();
  const q = $('search').querySelector('input').value.trim(); if (!q) return;
  const exact = q.match(/^(-?\d{1,2}[.,]\d+)[\s,;]+(-?\d{1,3}[.,]\d+)$/);
  if (exact) { view.look(exact.slice(1).map((v) => +v.replace(',', '.')), 17); found.hidden = true; return; }
  found.hidden = false; found.innerHTML = '<li class="none muted">Söker…</li>';
  try {
    const answer = await fetch(`https://nominatim.openstreetmap.org/search?${new URLSearchParams({ q, format: 'jsonv2', limit: 6, 'accept-language': 'sv', countrycodes: 'se,no,dk,fi' })}`);
    const hits = await answer.json();
    found.innerHTML = hits.length ? hits.map((h) => `<li><button type="button" data-at="${+h.lat},${+h.lon}" data-box="${esc(h.boundingbox.join(','))}">${esc(h.display_name)}</button></li>`).join('') : '<li class="none muted">Platsen hittades inte.</li>';
  } catch { found.innerHTML = '<li class="none muted">Sökningen svarar inte just nu.</li>'; }
});
found.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const [s, n, w, o] = b.dataset.box.split(',').map(Number);
  view.fit([[s, w], [n, o]], 18); found.hidden = true;
});
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#search')) found.hidden = true; });
$('search').addEventListener('keydown', (e) => { if (e.key === 'Escape') found.hidden = true; });

// ---------- Inloggningen ----------

let joining = false;
function showStart(text = '') {
  const box = $('start'); const email = $('email')?.value ?? '';
  box.hidden = false; $('side').hidden = $('tools').hidden = $('facts').hidden = $('hint').hidden = true;
  box.innerHTML = `<div class="welcome"><svg aria-hidden="true"><use href="#mark"/></svg><h1>Gridview Hub</h1><p>Rita flygningen här. Den ligger i Gridview Pilot direkt.</p>
    <form class="login"><input class="field" id="email" type="email" name="email" placeholder="E-post" aria-label="E-post" autocomplete="email" required value="${esc(email)}">
      <input class="field" id="password" type="password" name="password" placeholder="Lösenord" aria-label="Lösenord" autocomplete="${joining ? 'new-password' : 'current-password'}" minlength="6" required>
      <p class="fault" role="alert">${esc(text)}</p><button class="get">${joining ? 'Skapa konto' : 'Logga in'}</button>
      <div class="words"><button type="button" class="word" data-log="join">${joining ? 'Jag har ett konto' : 'Skapa konto'}</button>${joining ? '' : '<button type="button" class="word" data-log="reset">Glömt lösenordet?</button>'}</div>
      <div class="words"><button type="button" class="word" data-log="google">Logga in med Google</button><button type="button" class="word" data-log="guest">Fortsätt utan konto</button></div></form></div>`;
}
function hideStart() { $('start').hidden = true; render(); }
async function attempt(action) {
  const fault = $('start').querySelector('.fault'); fault.textContent = '';
  const buttons = [...$('start').querySelectorAll('button')]; buttons.forEach((b) => { b.disabled = true; });
  try { await action(); } catch (e) { console.warn(e.code || e); fault.textContent = cloud.explain(e); } finally { buttons.forEach((b) => { b.disabled = false; }); }
}
$('start').addEventListener('submit', (e) => { e.preventDefault(); attempt(() => (joining ? cloud.signUp : cloud.signIn)($('email').value.trim(), $('password').value)); });
$('start').addEventListener('click', (e) => {
  const what = e.target.closest('button')?.dataset.log;
  if (what === 'join') { joining = !joining; showStart(); }
  if (what === 'google') attempt(cloud.google);
  if (what === 'guest') { memory.set(GUEST, '1'); hideStart(); }
  if (what === 'reset') attempt(async () => { const mail = $('email').value.trim(); await cloud.reset(mail); $('start').querySelector('.fault').textContent = `Om kontot finns kommer ett mejl till ${mail}.`; });
});

// ---------- Synken ----------

store.listen((what) => {
  if (!$('start').hidden) { if (store.currentUser()) hideStart(); else return; }
  if (what === 'status') { const foot = document.querySelector('#panel .foot p'); if (foot && (screen !== 'edit' || ready(m))) foot.innerHTML = sync(); return; }
  if (screen === 'list') { renderPanel(); refresh(); if (what === null) route(); return; }
  if (screen !== 'edit') return;
  if (what !== null && what !== id) return;
  const r = store.get(id);
  if (!r) { if (past.length > 1 || what === id) { const gone = what === id; if (gone) { openList(); toast('Uppdraget togs bort på en annan enhet.'); } } return; }
  if (bare(r.data) === snapshot()) return;
  // Ändrat i appen eller i en annan flik: visa det nya, och låt det gå att ångra.
  m = structuredClone(r.data); useLand(); state.selected = null; state.drawing = false; past.push(snapshot()); future = [];
  refresh(); renderPanel();
});
addEventListener('popstate', route);

if (memory.get(GUEST) || memory.get('gridview:inloggad')) render(); else showStart();
route();
store.listen(() => memory.set('gridview:inloggad', store.currentUser() ? '1' : ''));
store.start();
