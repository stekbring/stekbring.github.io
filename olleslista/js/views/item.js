// En önskning: detaljvy, reservation, gå ihop, och redigeraren (länk, bild, manuellt, flera länkar, import).
import * as api from '../api.js';
import { state, go } from '../state.js';
import { $, $$, esc, icon, toast, errorToast, openSheet, confirmBox, promptBox, imgTag, hydrate, fmtPrice, priceHtml, priceText, localText, toLocal, parsePrice, compressImage, pickFile, burst, menu, copyText, timeAgo, fmtDate } from '../ui.js';
import { requireLogin } from './auth.js';

const CURRENCIES = ['SEK', 'EUR', 'USD', 'NOK', 'DKK', 'GBP'];
const FIELD_NAMES = ['Färg', 'Storlek', 'Modell', 'Material', 'Längd', 'Bredd', 'Variant', 'Volym', 'Doft', 'Smak', 'Upplaga', 'Övrigt'];

// ── välj lista ──
export function chooseList(lists, title = 'Välj lista') {
  return new Promise((resolve) => {
    let picked = null;
    openSheet({
      title, cls: 'small',
      html: `<div class="menu-list">${lists.map((l) => `<button class="menu-item" data-id="${l.id}"><span class="dot" style="width:12px;height:12px;border-radius:6px;background:${esc(l.theme?.accent || l.coverColor || '#24453a')}"></span><span>${esc(l.title)}</span></button>`).join('')}</div>`,
      onMount(el, close) { $$('[data-id]', el).forEach((b) => (b.onclick = () => { picked = lists.find((l) => l.id === b.dataset.id); close(); })); },
      onClose() { resolve(picked); },
    });
  });
}

// ── detaljvy ──
export function openItem(it, { list, owner, res, allRes }) {
  const imgs = [it.image, ...(it.images || []).filter((x) => x !== it.image)].filter(Boolean).slice(0, 8);
  const fit = it.imgFit === 'cover' ? 'cover' : null;
  const links = (it.links || []).filter((l) => l.url && !(it.bundle?.cart && l.url === it.bundle.cart.url));
  const r = res;
  const mine = r?.mine;
  const archived = it.status !== 'open';
  let statusHtml = '';
  if (owner && r?.rs.length) statusHtml = `<div class="status-box">${icon('check', 18)}<span>Reserverad av <b>${esc(r.rs.map((x) => x.byName + (x.kind === 'part' ? ` (${fmtPrice(x.amount)})` : '')).join(', '))}</b></span></div>`;
  else if (!owner && mine) statusHtml = `<div class="status-box">${icon('check', 18)}<span>${mine.kind === 'part' ? `Du är med och delar (${fmtPrice(mine.amount)}).` : 'Du har reserverat den här. Den som listan tillhör ser det inte.'}</span></div>`;
  else if (!owner && r?.full) statusHtml = `<div class="status-box">${icon('info', 18)}<span>Någon har redan reserverat den här.</span></div>`;
  if (owner && it.linkCheck) {
    const lc = it.linkCheck;
    const msg = !lc.ok ? 'Länken verkar inte fungera längre.' : lc.avail === 'out_of_stock' ? 'Varan verkar vara slut i lager.' : lc.price != null && it.price != null && lc.price < it.price ? `Priset har sjunkit till ${fmtPrice(lc.price, it.currency)}.` : '';
    if (msg) statusHtml += `<div class="status-box" style="margin-top:8px">${icon('info', 18)}<span>${msg}</span>${lc.price != null && lc.price < it.price ? '<button class="btn sm" data-newprice style="margin-left:auto">Uppdatera</button>' : ''}</div>`;
  }
  const group = it.groupGift && it.price ? `<div class="stack" style="gap:6px;margin-top:14px"><div class="row" style="justify-content:space-between"><span class="small">${icon('handshake', 15)} Flera kan gå ihop</span><span class="small muted">${r ? fmtPrice(r.partSum) : '–'} av ${fmtPrice(it.price, it.currency)}</span></div><div class="progress"><i style="width:${r ? Math.min(100, (r.partSum / it.price) * 100) : 0}%"></i></div></div>` : '';

  // inköpslista: prisbevakning
  const watchable = owner && !archived && api.isBuy(list) && api.canWatch() && !!api.watchUrl(it);
  const w = it.watch;
  const drop = it.priceDrop && Date.now() - it.priceDrop.at < 30 * 864e5 ? `<span class="small">Sänkt från ${fmtPrice(it.priceDrop.from, it.currency)} till ${fmtPrice(it.priceDrop.to, it.currency)} ${fmtDate(it.priceDrop.at)}</span>` : '';
  const watchHtml = watchable ? `<div class="watch-box${w ? ' on' : ''}">
      <span class="wi">${icon('bell', 18)}</span>
      <div class="grow stack" style="gap:2px">
        <b>${w ? 'Priset bevakas' : 'Prisbevakning'}</b>
        <span class="small muted">${w ? (w.target != null ? `Notis när priset är under ${fmtPrice(w.target, it.currency)}` : 'Notis när priset sjunker') + (w.checkedAt ? ` · kollat ${timeAgo(w.checkedAt)}` : '') + (w.status === 'noprice' ? ' · hittar inget pris på sidan' : w.status === 'gone' ? ' · sidan finns inte längre' : '') : 'Få en notis när priset sjunker'}</span>
        ${drop}
      </div>
      <button class="btn sm${w ? '' : ' primary'}" data-watch>${w ? 'Ändra' : 'Bevaka'}</button>
    </div>` : '';
  const viewerBtns = !owner && !archived ? `
    ${mine ? `<button class="btn block" data-unres>${icon('x', 18)} Ångra min ${mine.kind === 'part' ? 'del' : 'reservation'}</button>`
      : !r?.full ? `<button class="btn primary block" data-res>${icon('gift', 18)} Reservera${(it.qty || 1) > 1 ? ` (${r ? r.left : it.qty} kvar)` : ''}</button>${it.groupGift ? `<button class="btn block" data-part>${icon('handshake', 18)} Gå ihop med andra</button>` : ''}` : ''}
    <button class="btn ghost block" data-copy>${icon('copy', 18)} Kopiera till min lista</button>` : '';
  const ownerBtns = owner ? `<div class="d-owner">
      <button class="btn" data-edit>${icon('edit', 17)} Redigera</button>
      <button class="btn" data-star>${icon(it.starred ? 'starfill' : 'star', 17)} ${api.prioLabels(list)[api.prioOf(it)]}</button>
      <button class="btn" data-move>${icon('box', 17)} Flytta/kopiera</button>
      ${archived ? `<button class="btn" data-reopen>${icon('restore', 17)} ${api.isBuy(list) ? 'Lägg tillbaka' : 'Önska igen'}</button>` : `<button class="btn" data-got>${icon('check', 17)} ${api.isBuy(list) ? 'Köpt' : 'Har fått/köpt'}</button>`}
      ${api.cfg.workerUrl && links[0] ? `<button class="btn" data-check>${icon('refresh', 17)} Kolla länken</button>` : ''}
      <button class="btn" data-del style="color:var(--danger)">${icon('trash', 17)} Ta bort</button>
    </div>` : '';

  openSheet({
    html: `
      <div class="detail-img">${imgTag(imgs[0], { alt: it.title, fit })}</div>
      ${imgs.length > 1 ? `<div class="thumbs">${imgs.map((src, i) => `<button data-img="${i}" aria-pressed="${i === 0}" aria-label="Bild ${i + 1}">${imgTag(src, { alt: '' })}</button>`).join('')}</div>` : ''}
      <h2 class="d-title">${it.starred ? `<span style="color:var(--acc)">${icon('starfill', 22)}</span> ` : ''}${esc(it.title)}</h2>
      ${it.price != null ? `<div class="d-price">${priceHtml(it.price, it.currency)}${(it.qty || 1) > 1 ? ` <span class="small muted">· ${api.isBuy(list) ? '' : 'önskar '}${it.qty} st</span>` : ''}</div>` : ''}
      ${it.low ? `<div class="d-fields"><span class="tag low">${api.isBuy(list) ? 'Kan vänta' : 'Bonus – kul om det blir'}</span></div>` : ''}
      ${it.fields?.length ? `<div class="d-fields">${it.fields.filter((f) => f.v).map((f) => `<span class="tag">${f.k ? esc(f.k) + ': ' : ''}<b>${esc(f.v)}</b></span>`).join('')}</div>` : ''}
      ${bundleHtml(it)}
      ${it.note ? `<div class="d-note">${esc(it.note)}</div>` : ''}
      ${group}
      ${watchHtml}
      ${storesHtml(links, it)}
      <div class="d-actions">${statusHtml}${viewerBtns}</div>
      ${ownerBtns}`,
    onMount(el, close) {
      $$('[data-img]', el).forEach((b) => (b.onclick = () => {
        $$('[data-img]', el).forEach((x) => x.setAttribute('aria-pressed', x === b));
        $('.detail-img', el).innerHTML = imgTag(imgs[+b.dataset.img], { alt: it.title, fit }); hydrate(el);
      }));
      $('[data-cart]', el)?.addEventListener('click', () => {
        const c = it.bundle.cart;
        navigator.clipboard?.writeText(c.text).catch(() => {});
        // butiken saknar länk som fyller kundvagnen: kopiera beställningen och visa hur den klistras in
        openSheet({
          title: `Lägg i kundvagnen hos ${c.label}`, cls: 'small',
          html: `<ol class="cart-steps">
              <li>Tryck på <b>Öppna ${esc(c.label)}</b>.</li>
              <li>Scrolla ned till rutan för artikelnummer, håll fingret i den och välj <b>Klistra in</b>.</li>
              <li>Tryck <b>Add products in list to cart</b>.</li>
            </ol>
            <pre class="cart-code" data-ctext>${esc(c.text)}</pre>
            <div class="row-btns"><button type="button" class="btn" data-ccopy>${icon('copy', 17)} Kopiera igen</button><a class="btn primary" href="${esc(c.url)}" target="_blank" rel="noopener">${icon('external', 17)} Öppna ${esc(c.label)}</a></div>`,
          onMount(box) { $('[data-ccopy]', box).onclick = () => copyText(c.text, 'Beställningen är kopierad'); },
        });
      });
      $('[data-res]', el)?.addEventListener('click', (e) => reserveSheet(list, it, r, () => { burst(e.target); close(); }));
      $('[data-part]', el)?.addEventListener('click', () => partSheet(list, it, r, allRes, close));
      $('[data-unres]', el)?.addEventListener('click', async () => {
        try { await api.unreserve(list.id, it.id); toast('Reservationen är borttagen'); close(); } catch (e) { errorToast(e); }
      });
      $('[data-copy]', el)?.addEventListener('click', async () => {
        if (!(await requireLogin('Logga in för att spara saker i en egen lista.'))) return;
        const lists = await myListsOnce();
        if (!lists.length) { toast('Skapa en egen lista först'); return; }
        const to = lists.length === 1 ? lists[0] : await (await import('./item.js')).chooseList(lists, 'Kopiera till');
        if (!to) return;
        try { await api.copyItemTo(it, to); toast(`Kopierad till ${to.title}`, { action: 'Visa', onAction: () => go('#/l/' + to.id) }); close(); } catch (e) { errorToast(e); }
      });
      // ägare
      $('[data-edit]', el)?.addEventListener('click', () => { close(); openEditor({ list, item: it }); });
      $('[data-star]', el)?.addEventListener('click', async (e) => {
        e.currentTarget.querySelector('svg')?.classList.add('star-pop');
        const pl = api.prioLabels(list);
        const pick = await menu([{ label: pl.high, k: 'high', icon: 'starfill' }, { label: pl.normal, k: 'normal', icon: 'gift' }, { label: api.isBuy(list) ? pl.low : 'Bonus – kul om det blir', k: 'low', icon: 'plus' }]);
        if (!pick) return;
        try { await api.updateItem(list.id, it.id, { starred: pick.k === 'high', low: pick.k === 'low' }); setTimeout(close, 250); } catch (err) { errorToast(err); }
      });
      $('[data-move]', el)?.addEventListener('click', async () => {
        const others = state.lists.filter((l) => l.id !== list.id);
        if (!others.length) { toast('Du har inga andra listor'); return; }
        const to = await chooseList(others, 'Flytta eller kopiera till');
        if (!to) return;
        const how = await menu([{ label: `Flytta till ${to.title}`, k: 'move', icon: 'box' }, { label: `Kopiera till ${to.title}`, k: 'copy', icon: 'copy' }]);
        if (!how) return;
        try {
          if (how.k === 'move') await api.moveItem(list.id, it, to); else await api.copyItemTo(it, to);
          toast(how.k === 'move' ? 'Flyttad' : 'Kopierad'); close();
        } catch (e) { errorToast(e); }
      });
      $('[data-watch]', el)?.addEventListener('click', async () => {
        const askTarget = async () => {
          const v = await promptBox({ title: 'Prisbevakning', label: 'Bara när priset är under (valfritt)', value: w?.target != null ? String(w.target) : '', placeholder: it.price ? `t.ex. ${Math.round(it.price * 0.85)}` : 'kr', type: 'text', ok: w ? 'Spara' : 'Bevaka', text: 'Lämna tomt för att få en notis varje gång priset sjunker.' });
          if (v === null) return undefined;
          const n = parsePrice(v);
          return v === '' || n == null ? null : n;
        };
        try {
          if (!w) {
            const target = await askTarget();
            if (target === undefined) return;
            await api.watchItem(list, it, target);
            close();
            const s = await api.getNotifySettings().catch(() => null);
            if (s && !s.email.on && !s.pushover.on && !s.push.on) toast('Priset bevakas – välj hur du vill få notisen', { action: 'Inställningar', onAction: () => go('#/installningar') });
            else toast('Priset bevakas');
            return;
          }
          const pick = await menu([{ label: 'Ändra målpris', k: 'target', icon: 'edit' }, { label: 'Sluta bevaka', k: 'stop', icon: 'x' }]);
          if (pick?.k === 'target') { const target = await askTarget(); if (target === undefined) return; await api.watchItem(list, it, target); close(); toast('Sparat'); }
          if (pick?.k === 'stop') { await api.unwatchItem(list.id, it); close(); toast('Bevakningen är borttagen'); }
        } catch (e) { errorToast(e); }
      });
      $('[data-got]', el)?.addEventListener('click', async () => {
        const pick = api.isBuy(list) ? { k: 'bought' } : await menu([{ label: 'Jag fick den i present', k: 'received', icon: 'gift' }, { label: 'Jag köpte den själv', k: 'bought', icon: 'cart' }]);
        if (!pick) return;
        try { await api.setItemStatus(list.id, it, pick.k); toast('Flyttad till arkivet', { action: 'Ångra', onAction: () => api.setItemStatus(list.id, { ...it, status: pick.k }, 'open') }); close(); } catch (e) { errorToast(e); }
      });
      $('[data-reopen]', el)?.addEventListener('click', async () => { try { await api.setItemStatus(list.id, it, 'open'); close(); } catch (e) { errorToast(e); } });
      $('[data-check]', el)?.addEventListener('click', async (e) => {
        const b = e.currentTarget; b.disabled = true;
        try {
          const res = await api.checkLink(links[0].url);
          await api.updateItem(list.id, it.id, { linkCheck: { at: Date.now(), ok: !!res.ok, avail: res.availability || null, price: res.price ?? null } });
          toast(!res.ok ? 'Länken svarar inte' : res.availability === 'out_of_stock' ? 'Slut i lager' : res.price != null ? `Fungerar · ${fmtPrice(res.price, res.currency || it.currency)}` : 'Länken fungerar');
          close();
        } catch (err) { errorToast(err); b.disabled = false; }
      });
      $('[data-newprice]', el)?.addEventListener('click', async () => {
        try { await api.updateItem(list.id, it.id, { price: it.linkCheck.price, links: (it.links || []).map((l, i) => (i === 0 ? { ...l, price: it.linkCheck.price } : l)) }); toast('Priset är uppdaterat'); close(); } catch (e) { errorToast(e); }
      });
      $('[data-del]', el)?.addEventListener('click', async () => {
        try { await api.deleteItem(list.id, it.id, it); close(); toast('Borttagen', { action: 'Ångra', onAction: () => api.restoreItem(list.id, it.id) }); } catch (e) { errorToast(e); }
      });
    },
  });
}

// butiker: flera butiker sorteras efter pris (i kronor), billigast först
function storesHtml(links, it) {
  if (!links.length) return '';
  const sek = (l) => (l.price == null ? null : toLocal(l.price, l.currency || it.currency) ?? l.price);
  const list = links.length > 1 ? links.slice().sort((a, b) => (sek(a) ?? Infinity) - (sek(b) ?? Infinity)) : links;
  const priced = list.filter((l) => sek(l) != null);
  const cheapest = priced.length > 1 && sek(priced[0]) < sek(priced[priced.length - 1]) ? priced[0] : null;
  return `<div class="stores">${list.map((l) => `<a class="store-link ${l === cheapest ? 'cheapest' : ''}" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer"><span class="row" style="gap:8px">${icon('cart', 18)} ${esc(l.store || api.hostOf(l.url))}${l === cheapest ? '<span class="best">Billigast</span>' : ''}</span><span class="row">${l.price != null ? `<span class="sp">${priceHtml(l.price, l.currency || it.currency)}</span>` : ''}${icon('external', 16)}</span></a>`).join('')}</div>`;
}

// innehållet i en samlad önskning (t.ex. en hel Amazon-lista)
function bundleHtml(it) {
  const b = it.bundle;
  if (!b?.items?.length) return '';
  const rows = b.items.map((x) => `<a class="bundle-row" href="${esc(x.url || b.url || '#')}" target="_blank" rel="noopener noreferrer">
      <span class="bthumb">${imgTag(x.image, { alt: '' })}</span>
      <span class="bname">${esc(x.title)}${(x.qty || 1) > 1 ? ` <span class="muted">× ${x.qty}</span>` : ''}</span>
      <span class="bprice">${x.price != null ? priceHtml(x.price, x.currency || it.currency) : ''}</span>
      <span class="bext">${icon('external', 15)}</span></a>`).join('');
  const total = it.price ?? b.items.reduce((t, x) => t + (x.price || 0) * (x.qty || 1), 0);
  return `<div class="bundle">${rows}<div class="bundle-total"><span>Totalt</span><span>${priceHtml(total, it.currency)}</span></div>${b.cart ? `<div class="bundle-cart"><button type="button" class="btn primary block" data-cart>${icon('cart', 18)} Lägg allt i kundvagnen hos ${esc(b.cart.label)}</button></div>` : ''}</div>`;
}

function myListsOnce() {
  return new Promise((resolve) => { const off = api.watchMyLists((l) => { setTimeout(() => off(), 0); resolve(l.filter((x) => x.owner === api.uid() || api.isMember(x))); }); });
}

function reserveSheet(list, it, r, onDone) {
  const left = r ? r.left : it.qty || 1;
  const defName = api.user?.name || localStorage.getItem('ol_res_name') || '';
  openSheet({
    title: 'Reservera', cls: 'small',
    html: `<p style="margin-top:0">Vill du reservera <b>${esc(it.title)}</b>${it.fields?.length ? ` (${esc(it.fields.filter((f) => f.v).map((f) => f.v).join(', '))})` : ''}?</p>
      <form class="stack">
        <label class="field"><span>Ditt namn</span><input class="input" name="name" value="${esc(defName)}" required autocomplete="name" autofocus></label>
        ${left > 1 ? `<label class="field"><span>Hur många köper du? (${left} kvar)</span><input class="input" name="qty" type="number" min="1" max="${left}" value="1"></label>` : ''}
        <p class="small muted" style="margin:0">${icon('eyeoff', 14)} ${esc((list.forOther || list.ownerName || 'Ägaren').split(' ')[0])} ser inte att du har reserverat.</p>
        <div class="row-btns"><button type="button" class="btn ghost" data-close>Avbryt</button><button class="btn primary">${icon('check', 18)} Ja, reservera</button></div>
      </form>`,
    onMount(el, close) {
      $$('[data-close]', el).forEach((b) => (b.onclick = () => close()));
      $('form', el).onsubmit = async (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        const btn = e.submitter; btn.disabled = true;
        try {
          await api.reserve(list, it, { name: f.get('name').trim(), qty: Math.max(1, Math.min(left, +f.get('qty') || 1)) });
          close(); onDone?.();
          toast('Reserverad! Tack', it.links?.[0]?.url ? { action: 'Gå till butiken', onAction: () => window.open(it.links[0].url, '_blank', 'noopener') } : {});
        } catch (err) { errorToast(err); btn.disabled = false; }
      };
    },
  });
}

function partSheet(list, it, r, allRes, closeParent) {
  const parts = r?.parts || [];
  const rest = Math.max(0, (it.price || 0) - (r?.partSum || 0));
  const defName = api.user?.name || localStorage.getItem('ol_res_name') || '';
  openSheet({
    title: 'Gå ihop', cls: 'small',
    html: `<p style="margin-top:0">Flera kan dela på <b>${esc(it.title)}</b> (${priceText(it.price, it.currency)}). Skriv hur mycket du vill bidra med.</p>
      ${parts.length ? `<div class="stack" style="gap:4px;margin-bottom:12px">${parts.map((p) => `<div class="row small"><span class="grow">${esc(p.byName)}</span><span>${fmtPrice(p.amount)}</span></div>`).join('')}<div class="row small muted"><span class="grow">Kvar</span><span>${fmtPrice(rest)}</span></div></div>` : ''}
      <form class="stack">
        <label class="field"><span>Ditt namn</span><input class="input" name="name" value="${esc(defName)}" required></label>
        <label class="field"><span>Belopp (kr)</span><input class="input" name="amount" inputmode="decimal" value="${rest ? Math.round(rest / 2) : ''}" required></label>
        <div class="row-btns"><button type="button" class="btn ghost" data-close>Avbryt</button><button class="btn primary">Jag är med</button></div>
      </form>`,
    onMount(el, close) {
      $$('[data-close]', el).forEach((b) => (b.onclick = () => close()));
      $('form', el).onsubmit = async (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        const amount = parsePrice(f.get('amount'));
        if (!amount) return toast('Skriv ett belopp');
        try { await api.reserve(list, it, { name: f.get('name').trim(), kind: 'part', amount }); close(); closeParent?.(); toast('Du är med och delar!'); } catch (err) { errorToast(err); }
      };
    },
  });
}

// ── klistra in och dra in bilder ──
const IMG_EXT = /\.(jpe?g|png|webp|gif|avif|bmp)(\?|#|$)/i;
const TOUCH = matchMedia('(pointer:coarse)').matches;
const MOD = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘' : 'Ctrl';

// Plocka ut det som går att använda ur urklipp eller ur något man drar in
function readTransfer(dt) {
  if (!dt) return null;
  let file = [...(dt.files || [])].find((f) => /^image\//.test(f.type)) || null;
  if (!file) for (const i of dt.items || []) if (i.kind === 'file' && /^image\//.test(i.type)) { file = i.getAsFile(); if (file) break; }
  const html = dt.getData('text/html') || '';
  const uri = (dt.getData('text/uri-list') || '').split(/\r?\n/).map((l) => l.trim()).find((l) => l && !l.startsWith('#')) || '';
  const text = dt.getData('text/plain') || '';
  const csv = [...(dt.files || [])].find((f) => /\.csv$/i.test(f.name) || /csv|comma-separated/i.test(f.type)) || null;
  return file || csv || html || uri || text ? { file, csv, html, uri, text } : null;
}
function bestSrc(im) {
  const ss = im.getAttribute('srcset') || im.getAttribute('data-srcset') || '';
  const best = ss.split(/,\s+/).map((x) => x.trim().split(/\s+/)).map(([u, w]) => ({ u, w: parseFloat(w) || 1 })).filter((x) => /^https?:/.test(x.u)).sort((a, b) => b.w - a.w)[0];
  if (best) return best.u;
  const src = (im.getAttribute('src') || im.getAttribute('data-src') || '').trim();
  if (src.startsWith('//')) return 'https:' + src;
  return /^(https?:|blob:|data:image\/)/.test(src) ? src : '';
}
function parseClipHtml(html) {
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const img = [...doc.images].map((i) => ({ src: bestSrc(i), alt: (i.getAttribute('alt') || i.getAttribute('title') || '').trim() })).find((x) => x.src) || null;
    const href = [...doc.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).find((h) => /^https?:/.test(h) && !IMG_EXT.test(h)) || null;
    return { img, href, text: (doc.body?.textContent || '').replace(/\s+/g, ' ').trim() };
  } catch { return { img: null, href: null, text: '' }; }
}
const goodTitle = (x) => {
  x = String(x || '').replace(/\s+/g, ' ').trim();
  return x.length >= 3 && x.length <= 140 && !/^(image|bild|photo|foto|picture|product image|produktbild|img|logo)\b/i.test(x) && !/\.(jpe?g|png|webp|gif)$/i.test(x) ? x : '';
};
// Hämtar bilden och gör en egen komprimerad kopia, så att den finns kvar även om butiken byter bild
async function urlToData(src) {
  const tries = /^(data|blob):/.test(src) ? [src] : [api.cfg.workerUrl ? api.proxied(src) : null, src].filter(Boolean);
  for (const t of tries) {
    try {
      const r = await fetch(t, { referrerPolicy: 'no-referrer' });
      if (!r.ok) continue;
      const b = await r.blob();
      if (!/^image\//.test(b.type)) continue;
      return await compressImage(b, { max: 1200 });
    } catch {}
  }
  return null;
}
function probeImage(src, ms = 5000) {
  return new Promise((resolve) => {
    const i = new Image();
    const t = setTimeout(() => resolve(false), ms);
    i.onload = () => { clearTimeout(t); resolve(i.naturalWidth > 0); };
    i.onerror = () => { clearTimeout(t); resolve(false); };
    i.referrerPolicy = 'no-referrer';
    i.src = src;
  });
}
// En kopierad GoWish-lista (Ctrl+A, Ctrl+C på listsidan): varje önskning är en länk till /wish/… med bild och namn
const isGowishPage = (html) => /\/wish\/[A-Za-z0-9_-]{8,}/.test(html || '') && /gowish/i.test(html || '');
const GW_CUR = { kr: 'SEK', sek: 'SEK', '€': 'EUR', eur: 'EUR', $: 'USD', usd: 'USD', '£': 'GBP', gbp: 'GBP', nok: 'NOK', dkk: 'DKK' };
function parseGowishHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const wishOf = (a) => { try { const u = new URL(a.getAttribute('href'), 'https://gowish.com/'); const m = u.pathname.match(/\/wish\/([A-Za-z0-9_-]{8,})/); return m ? { id: m[1], url: 'https://gowish.com' + u.pathname } : null; } catch { return null; } };
  const groups = new Map();
  for (const a of doc.querySelectorAll('a[href]')) { const w = wishOf(a); if (w) { if (!groups.has(w.id)) groups.set(w.id, { url: w.url, as: [] }); groups.get(w.id).as.push(a); } }
  const idsIn = (el) => new Set([...el.querySelectorAll('a[href]')].map((a) => wishOf(a)?.id).filter(Boolean));
  const items = [];
  for (const { url, as } of groups.values()) {
    // kortet: största föräldern som bara innehåller den här önskningen
    let card = as[0];
    while (card.parentElement && card.parentElement !== doc.body && idsIn(card.parentElement).size <= 1 && card.parentElement.textContent.length < 500) card = card.parentElement;
    const img = as.map((a) => a.querySelector('img')).find(Boolean) || card.querySelector('img');
    const text = (card.textContent || '').replace(/[\s  ]+/g, ' ').trim();
    let title = goodTitle(img?.getAttribute('alt'));
    if (!title || /gowish/i.test(title)) {
      const leaves = [...card.querySelectorAll('*')].filter((e) => !e.children.length).map((e) => e.textContent.replace(/\s+/g, ' ').trim());
      title = leaves.filter((x) => x.length > 2 && !/\d\s*(kr|sek|€|eur|nok|dkk|%)/i.test(x) && !/^(reserverad|rea|reserved|sale)$/i.test(x)).sort((a, b) => b.length - a.length)[0] || '';
    }
    if (!title) continue;
    const pm = text.match(/(\d{1,3}(?:[ .]\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*(kr|sek|€|eur|nok|dkk|usd|gbp|£|\$)(?![a-zåäö])/i);
    items.push({ title: title.slice(0, 200), url, image: img ? bestSrc(img) || null : null, price: pm ? parsePrice(pm[1].replace(/ /g, '')) : null, currency: pm ? GW_CUR[pm[2].toLowerCase()] || 'SEK' : null, qty: 1, note: '' });
  }
  return { items, title: '' };
}
// ── Amazon-önskelistor ──
const AMZ_CUR = { se: 'SEK', de: 'EUR', fr: 'EUR', it: 'EUR', es: 'EUR', nl: 'EUR', 'com.be': 'EUR', 'co.uk': 'GBP', com: 'USD', pl: 'PLN' };
const isAmazonList = (u) => { try { const x = new URL(u); return /(^|\.)amazon\.[a-z.]+$/i.test(x.hostname) && /\/wishlist\/(ls|genericItemsPage)\//i.test(x.pathname); } catch { return false; } };
const isAmazonPage = (html) => /data-itemid=/i.test(html || '') && /amazon/i.test(html || '');
// En kopierad Amazon-lista (Ctrl+A, Ctrl+C på listsidan)
function parseAmazonHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const lis = [...doc.querySelectorAll('li[data-itemid]')];
  const abs = [...doc.querySelectorAll('a[href^="https://www.amazon."], a[href^="https://amazon."]')].map((a) => a.getAttribute('href'))[0];
  const origin = abs ? new URL(abs).origin : 'https://www.amazon.se';
  const currency = AMZ_CUR[new URL(origin).hostname.replace(/^www\.amazon\./, '')] || null;
  const items = [];
  for (const li of lis) {
    const a = li.querySelector('a[href*="/dp/"]');
    const nameA = li.querySelector('a[id^="itemName_"]');
    const img = li.querySelector('img[src*="media-amazon.com/images/I/"]');
    const title = (nameA?.getAttribute('title') || nameA?.textContent || img?.getAttribute('alt') || '').replace(/\s+/g, ' ').trim();
    if (!title) continue;
    let url = null;
    if (a) { try { const x = new URL(a.getAttribute('href'), origin); x.searchParams.delete('ref_'); url = x.href; } catch {} }
    const dp = li.getAttribute('data-price');
    const price = /^\d+(\.\d+)?$/.test(dp || '') && +dp > 0 ? +dp : parsePrice(li.querySelector('.a-price .a-offscreen, .a-offscreen')?.textContent);
    const image = img ? img.getAttribute('src').replace(/\._[^/]*_\.(jpe?g|png|webp)$/i, '._SL500_.$1') : null;
    const qty = parseInt(li.querySelector('[id^="itemRequested_"]')?.textContent || '', 10) || 1;
    const note = (li.querySelector('[id^="itemComment_"]')?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 300);
    items.push({ title: title.slice(0, 200), url, image, price, currency, qty: Math.max(1, Math.min(99, qty)), note });
  }
  const listId = lis[0]?.getAttribute('data-id');
  return { items, title: (doc.querySelector('#profile-list-name')?.textContent || '').trim(), source: 'amazon', listUrl: listId ? `${origin}/hz/wishlist/ls/${listId}` : null };
}
// Omslagsbild för en samlad önskning: sakerna i ett rutnät (upp till 9)
async function collage(srcs) {
  const imgs = [];
  for (const src of srcs.slice(0, 9)) {
    try {
      const r = await fetch(api.cfg.workerUrl ? api.proxied(src) : src);
      if (r.ok) imgs.push(await createImageBitmap(await r.blob()));
    } catch {}
  }
  const n = imgs.length;
  if (!n) return null;
  const S = 900;
  const c = Object.assign(document.createElement('canvas'), { width: S, height: S });
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
  let cells;
  if (n === 3) cells = [[0, 0, S / 2, S], [S / 2, 0, S / 2, S / 2], [S / 2, S / 2, S / 2, S / 2]];
  else {
    const cols = n <= 2 ? n : n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), w = S / cols, h = S / rows;
    cells = imgs.map((_, i) => {
      const row = Math.floor(i / cols), inRow = row === rows - 1 ? n - row * cols : cols;
      return [(S - inRow * w) / 2 + (i % cols) * w, row * h, w, h]; // sista raden centreras
    });
  }
  const pad = n > 4 ? 18 : 28;
  imgs.forEach((im, i) => {
    const [x, y, w, h] = cells[i];
    const k = Math.min((w - 2 * pad) / im.width, (h - 2 * pad) / im.height);
    g.drawImage(im, x + (w - im.width * k) / 2, y + (h - im.height * k) / 2, im.width * k, im.height * k);
  });
  return c.toDataURL('image/jpeg', 0.85);
}
// En samlad önskning av en hel lista: kollage som bild, totalpris, länk till listan och varje sak med egen länk
async function buildBundle(r, chosen, name = '') {
  const currency = chosen.find((x) => x.currency)?.currency || 'SEK';
  const price = Math.round(chosen.reduce((t, x) => t + (x.price || 0) * (x.qty || 1), 0) * 100) / 100 || null;
  const title = String(name || '').trim() || bundleTitle(r);
  let cover = null;
  try { cover = await collage(chosen.map((x) => x.image).filter(Boolean)); } catch {}
  cover ||= r.coverFallback || null;
  // Electrokit: hela kundvagnen kan läggas in via deras snabbbeställning (artikelnummer;antal)
  const cart = r.cartKind === 'electrokit' && chosen.some((x) => x.sku)
    ? { kind: 'electrokit', label: 'Electrokit', url: 'https://www.electrokit.com/en/quickorder', text: chosen.filter((x) => x.sku).map((x) => `${x.sku};${x.qty || 1}`).join('\n') }
    : null;
  const url = r.listUrl || cart?.url || null;
  return {
    title, price, currency, cover,
    link: url ? { url, store: r.source === 'amazon' ? 'Amazon-listan' : cart ? 'Electrokit-kundvagn' : api.hostOf(url), price, currency } : null,
    bundle: { source: r.source || 'amazon', url: r.listUrl || null, cart, items: chosen.map((x) => ({ title: x.title, url: x.url || null, image: x.image || null, price: x.price ?? null, currency: x.currency || currency, qty: x.qty || 1, ...(x.sku ? { sku: x.sku } : {}) })) },
  };
}
function bundleTitle(r) {
  if (r.source === 'amazon') return r.title && !/^(önskelista|wish ?list|wunschzettel|ønskeliste|liste d'envies|lista de deseos)$/i.test(r.title.trim()) ? r.title.trim() : 'Önskelista på Amazon';
  if (r.bundleTitle) return r.bundleTitle;
  const store = storeName(r.store);
  return store ? `Kundvagn från ${store}` : 'Paket';
}
const storeName = (h) => { const x = String(h || '').replace(/^www\./, '').split('.')[0]; return x ? x[0].toUpperCase() + x.slice(1) : ''; };

// ── kundvagnar: CSV-filer (t.ex. från Electrokit) och skärmdumpar ──
function parseCsv(text) {
  text = String(text || '').replace(/^﻿/, '');
  const first = text.split(/\r?\n/)[0] || '';
  const delim = [';', '\t', ','].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; continue; }
    if (ch === '"') q = true;
    else if (ch === delim) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some(Boolean));
}
export function cartFromCsv(text, fileName = '') {
  const rows = parseCsv(text);
  if (!rows.length) return null;
  const head = rows[0].map((h) => h.toLowerCase());
  const col = (re) => head.findIndex((h) => re.test(h));
  let iSku = col(/^(artikel ?nummer|art\.? ?nr|artnr|sku|produktnummer|item|part)/), iQty = col(/^(antal|qty|quantity|st$|mängd|amount)/),
    iName = col(/^(namn|name|benämning|produkt|product|beskrivning|description|title)/), iUrl = col(/^(url|länk|link)/), iPrice = col(/^(pris|price|á-?pris|a-?pris|styckpris|unit)/);
  const hasHead = [iSku, iQty, iName, iUrl, iPrice].some((i) => i >= 0);
  if (!hasHead) { iSku = 0; iQty = 1; } // bara "artikelnummer;antal"
  const cur = /€|eur/i.test(text) ? 'EUR' : 'SEK';
  const items = (hasHead ? rows.slice(1) : rows).map((c) => {
    const at = (i) => (i >= 0 ? c[i] || '' : '');
    const url = /^https?:\/\//.test(at(iUrl)) ? at(iUrl) : null;
    return { title: (at(iName) || at(iSku)).slice(0, 200), sku: at(iSku) || null, qty: Math.max(1, Math.min(999, parseInt(at(iQty), 10) || 1)), url, price: parsePrice(at(iPrice)), currency: cur, image: null };
  }).filter((x) => x.title);
  const hosts = new Set(items.map((x) => x.url && api.hostOf(x.url)).filter(Boolean));
  const store = hosts.size === 1 ? [...hosts][0] : /electrokit/i.test(fileName) ? 'electrokit.com' : '';
  return { items, store, source: 'cart', bundleable: true, editable: true, enrich: true, cartKind: /electrokit/i.test(store) ? 'electrokit' : null };
}
// Text från en skärmdump av en kundvagn → varor (namn, antal, pris). Blir aldrig perfekt, därför går allt att rätta.
const OCR_SKIP = /^(din |min )?(kundvagn|varukorg|totalt?|summa|delsumma|att betala|frakt|leverans|moms|inkl|exkl|rabatt|till kassan|kassa|fortsätt|ta bort|spara|antal|pris|produkt|cart|basket|bag|total|subtotal|shipping|delivery|checkout|remove|quantity|price|vat|tax|discount|order|lägg till|logga in|sök)\b/i;
const OCR_PRICE = /(\d{1,3}(?:[ . ]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*(kr|sek|:-|€|eur|usd|\$)/gi;
const OCR_PRICE_PRE = /(€|\$|£)\s?(\d{1,3}(?:[ ,.]\d{3})*(?:[.,]\d{1,2})?)/g; // €349.99
export function parseCartText(text) {
  const items = []; let cur = null, done = false;
  for (const raw of String(text || '').split(/\n/)) {
    let line = raw.replace(/\s+/g, ' ').trim();
    if (!line || done) continue;
    // antal först, så att "Antal: 2 299 kr" inte blir 2 299 kr
    let qty = null;
    const qm = line.match(/(?:antal|qty|quantity|st\.?)\s*[:.]?\s*(\d{1,3})\b/i) || line.match(/(?:^|\s)[x×]\s*(\d{1,2})\b/i) || line.match(/^(\d{1,2})\s*(?:st|pcs)?$/i);
    if (qm) { qty = +qm[1]; line = (line.slice(0, qm.index) + ' ' + line.slice(qm.index + qm[0].length)).trim(); }
    const pre = [...line.matchAll(OCR_PRICE_PRE)].map((m) => [m[0], m[2], m[1]]);
    const prices = pre.length ? pre : [...line.matchAll(OCR_PRICE)];
    const words = line.replace(OCR_PRICE_PRE, ' ').replace(OCR_PRICE, ' ').replace(/\b(antal|qty|quantity)\b\s*:?/gi, ' ').replace(/[|_<>«»©®™•·]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (/^(totalt?|summa|delsumma|att betala|total|subtotal)\b/i.test(words) && items.length) { done = true; continue; }
    const isName = (words.match(/[a-zåäöéü]/gi) || []).length >= 4 && /[a-zåäö]{3,}/i.test(words) && !OCR_SKIP.test(words);
    if (isName) {
      if (cur && cur.price == null && cur.title.length < 60 && !prices.length && qty == null) cur.title += ' ' + words; // namnet fortsätter på nästa rad
      else { cur = { title: words.slice(0, 200), qty: 1, price: null, currency: 'SEK', url: null, image: null }; items.push(cur); }
    }
    if (!cur) continue;
    if (qty) cur.qty = Math.max(1, Math.min(99, qty));
    if (prices.length && cur.price == null) {
      cur.price = parsePrice(prices[0][1]);
      const c = prices[0][2].toLowerCase();
      cur.currency = c === '€' || c === 'eur' ? 'EUR' : c === '$' || c === 'usd' ? 'USD' : c === '£' ? 'GBP' : 'SEK';
    }
  }
  return items.filter((x) => x.title && x.title.length >= 3);
}
// Gratis textigenkänning (Tesseract) laddas först när den behövs
let tessP = null;
function loadTesseract() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  return (tessP ||= new Promise((resolve, reject) => {
    const sc = document.createElement('script');
    sc.src = api.cfg.ocrScript || 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    sc.onload = () => resolve(window.Tesseract);
    sc.onerror = () => { tessP = null; reject(new Error('Kunde inte ladda textigenkänningen')); };
    document.head.appendChild(sc);
  }));
}
async function ocrText(blob, onProgress) {
  const T = await loadTesseract();
  const w = await T.createWorker('swe+eng', 1, { ...(api.cfg.ocrOptions || {}), logger: (m) => { if (m.status === 'recognizing text') onProgress?.(Math.round(m.progress * 100)); } });
  try { return (await w.recognize(blob)).data.text || ''; } finally { w.terminate(); }
}
// Skärmdump → varor. Med cartReader: 'ai' i config.js läser AI:n i workern bilden först.
async function readCartImage(blob, onProgress) {
  const small = await compressImage(blob, { max: 1800, maxBytes: 1200000 });
  if (api.cfg.cartReader === 'ai' && api.cfg.workerUrl) {
    try { const r = await api.visionCart(small); if (r.items?.length) return { ...r, small, via: 'ai' }; } catch (e) { console.warn('AI', e); }
  }
  return { items: parseCartText(await ocrText(blob, onProgress)), small, via: 'ocr' };
}
async function pool(list, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => { while (i < list.length) { const k = i++; await fn(list[k], k); } }));
}
// Om webbläsaren inte låter appen läsa urklipp direkt: en ruta att klistra in i
function pasteCatcher(onData) {
  openSheet({
    title: 'Klistra in bild', cls: 'small',
    html: `<p class="muted" style="margin-top:0">${TOUCH ? 'Håll fingret i rutan och välj <b>Klistra in</b>.' : `Tryck <b>${MOD}+V</b>.`}</p>
      <div class="paste-box" contenteditable="true" data-pbox data-ph="${TOUCH ? 'Håll inne här' : 'Klistra in här'}" aria-label="Klistra in här"></div>`,
    onMount(box, close) {
      const pb = $('[data-pbox]', box);
      setTimeout(() => pb.focus(), 350);
      let done = false;
      const finish = (data) => { if (done) return; done = true; close(); onData(data); };
      pb.addEventListener('paste', (e) => { const t = readTransfer(e.clipboardData); if (t) { e.preventDefault(); finish(t); } });
      pb.addEventListener('input', () => {
        const im = pb.querySelector('img');
        if (im?.src) { const html = `<img src="${esc(im.src)}" alt="${esc(im.alt || '')}">`; pb.innerHTML = ''; finish({ html, text: '' }); }
        else if (pb.textContent.trim()) { const text = pb.textContent; pb.innerHTML = ''; finish({ text }); }
      });
    },
  });
}

// ── redigeraren ──
export function openEditor({ list, item = null, url = '', tab = null, prefill = null, imported = null, importUrl = '' }) {
  // prefill: namn, bild och pris som +Önska-knappen läst direkt på butikens sida
  if (prefill) {
    const img = /^https?:\/\//.test(prefill.image || '') ? prefill.image : null;
    prefill = { title: String(prefill.title || '').replace(/\s+/g, ' ').trim().slice(0, 200), image: img, images: img ? [img] : [], price: parsePrice(prefill.price || null), currency: String(prefill.currency || '').toUpperCase().slice(0, 3) || null, options: [] };
    if (!prefill.title && !prefill.image) prefill = null;
  }
  let cleanup = () => {};
  const editing = !!item;
  const d = item ? JSON.parse(JSON.stringify(item)) : api.blankItem();
  d.links ||= []; d.fields ||= []; d.images ||= [];
  if (!d.links.length) d.links.push({ url: '', store: '', price: null, currency: 'SEK' });
  let candidates = [...new Set([d.image, ...d.images].filter(Boolean))];
  let detected = new Set();
  let current = tab || (editing ? 'form' : 'link');
  let targetList = list;
  let formOpen = editing || tab === 'form';

  const tabs = editing ? '' : `<div class="tabs" role="tablist">
    ${[['link', 'link', 'Länk'], ['photo', 'camera', 'Bild'], ['form', 'edit', 'Manuellt'], ['bulk', 'rows', 'Flera länkar'], ['import', 'download', 'Importera']].map(([k, ic, lbl]) => `<button data-tab="${k}" aria-pressed="${current === k}">${icon(ic, 15)} ${lbl}</button>`).join('')}
  </div>`;

  openSheet({
    title: api.isBuy(list) ? (editing ? 'Redigera' : 'Ny sak') : editing ? 'Redigera önskning' : 'Ny önskning',
    wide: true,
    onClose() { cleanup(); },
    html: `${tabs}
      <div data-pane="link" class="stack" style="margin-top:14px">
        <form class="input-group" data-fetch><input name="url" type="url" inputmode="url" placeholder="Länk till produkten" value="${esc(url)}" aria-label="Länk" ${!editing ? 'autofocus' : ''}><button class="btn sm primary">Hämta</button></form>
        <button type="button" class="btn ghost sm" data-paste style="align-self:flex-start">${icon('copy', 15)} Klistra in</button>
        <div data-found></div>
      </div>
      <div data-pane="photo" class="stack" style="margin-top:14px">
        <div class="row wrap"><button type="button" class="btn" data-photo>${icon('image', 18)} Välj bild</button><button type="button" class="btn" data-cam>${icon('camera', 18)} Ta foto</button><button type="button" class="btn" data-pastebtn>${icon('copy', 18)} Klistra in bild</button></div>
      </div>
      <div data-pane="bulk" class="stack" style="margin-top:14px">
        <textarea class="input" data-bulktext rows="6" placeholder="En länk per rad"></textarea>
        <button type="button" class="btn primary" data-bulkgo>${icon('download', 18)} Hämta</button>
        <div class="bulk-log" data-bulklog></div>
      </div>
      <div data-pane="import" class="stack" style="margin-top:14px">
        <form class="input-group" data-imp><input name="url" type="url" placeholder="Länk till GoWish- eller Amazon-listan" aria-label="Länk till listan"><button class="btn sm primary">Hämta</button></form>
        <div class="row wrap"><button type="button" class="btn ghost sm" data-imppaste>${icon('copy', 15)} Klistra in kopierad sida</button><button type="button" class="btn ghost sm" data-impfile>${icon('upload', 15)} Kundvagn (CSV eller skärmdump)</button></div>
        <div data-implist></div>
      </div>
      <form data-pane="form" class="stack" style="margin-top:16px" data-form>
        <div class="field"><span>Bild</span><div class="img-pick" data-imgs></div>
          <div class="seg" style="margin-top:6px"><button type="button" data-fit="contain" aria-pressed="${d.imgFit !== 'cover'}">Hela bilden</button><button type="button" data-fit="cover" aria-pressed="${d.imgFit === 'cover'}">Fyll rutan</button></div></div>
        <label class="field"><span>Namn</span><input class="input" name="title" value="${esc(d.title)}" required></label>
        <div class="row">
          <label class="field grow"><span>Pris</span><div class="price-in"><input class="input" name="price" inputmode="decimal" value="${d.price ?? ''}"><span class="price-local" data-loc></span></div></label>
          <label class="field" style="width:110px"><span>Valuta</span><select class="input" name="currency">${[...new Set([...CURRENCIES, d.currency].filter(Boolean))].map((c) => `<option ${c === d.currency ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
        </div>
        <div class="field"><span>Egenskaper</span>
          <div class="stack" style="gap:8px" data-fields></div>
          <div class="quickfields" data-quick>${['Färg', 'Storlek', 'Modell', 'Material', 'Variant', 'Övrigt'].map((f) => `<button type="button" data-q="${f}">+ ${f}</button>`).join('')}</div>
          <datalist id="fieldnames">${FIELD_NAMES.map((f) => `<option value="${f}">`).join('')}</datalist>
        </div>
        <div class="field"><span>Länkar</span><div class="stack" style="gap:8px" data-links></div>
          <div class="row wrap"><button type="button" class="btn ghost sm" data-addlink>${icon('plus', 15)} Fler butiker</button><button type="button" class="btn ghost sm" data-prisjakt>${icon('search', 15)} Sök på Prisjakt</button></div></div>
        <div class="row wrap" style="justify-content:space-between">
          <span class="label">Antal</span>
          <div class="stepper"><button type="button" data-qty="-1" aria-label="Färre">−</button><span data-qtyv>${d.qty || 1}</span><button type="button" data-qty="1" aria-label="Fler">+</button></div>
        </div>
        <div class="field"><span>Prioritet</span><div class="seg" data-prio>${[['high', `${icon('starfill', 14)} ${api.prioLabels(list).high}`], ['normal', api.prioLabels(list).normal], ['low', api.prioLabels(list).low]].map(([k, l]) => `<button type="button" data-v="${k}" aria-pressed="${api.prioOf(d) === k}">${l}</button>`).join('')}</div></div>
        ${api.isBuy(list) ? '' : `<label class="switch"><span>${icon('handshake', 17)} Flera kan gå ihop</span><input type="checkbox" name="groupGift" ${d.groupGift ? 'checked' : ''}></label>`}
        <label class="field"><span>Anteckning</span><textarea class="input" name="note" rows="2">${esc(d.note || '')}</textarea></label>
        ${!editing && state.lists.length > 1 ? `<label class="field"><span>Lista</span><select class="input" name="list">${state.lists.map((l) => `<option value="${l.id}" ${l.id === list.id ? 'selected' : ''}>${esc(l.title)}</option>`).join('')}</select></label>` : ''}
        <div class="row-btns"><button type="button" class="btn ghost" data-close>Avbryt</button><button class="btn primary">${icon('check', 18)} ${editing ? 'Spara' : 'Lägg till'}</button></div>
      </form>`,
    onMount(el, close) {
      const show = (k) => {
        current = k;
        $$('[data-tab]', el).forEach((b) => b.setAttribute('aria-pressed', b.dataset.tab === k));
        if (k === 'form') formOpen = true;
        $$('[data-pane]', el).forEach((p) => { p.hidden = !(p.dataset.pane === k || (p.dataset.pane === 'form' && (k === 'form' || ((k === 'link' || k === 'photo') && formOpen)))); });
      };
      $$('[data-tab]', el).forEach((b) => (b.onclick = () => show(b.dataset.tab)));
      $$('[data-close]', el).forEach((b) => (b.onclick = () => close()));
      const form = $('[data-form]', el);
      // pris i kronor bredvid "Pris" när valutan är en annan
      const updLoc = () => { const v = parsePrice($('[name=price]', form).value); $('[data-loc]', form).textContent = v != null ? localText(v, $('[name=currency]', form).value) : ''; };
      $('[name=price]', form).addEventListener('input', updLoc);
      $('[name=currency]', form).addEventListener('change', updLoc);
      updLoc();

      // bilder
      const renderImgs = () => {
        const sel = d.image;
        $('[data-imgs]', el).innerHTML = candidates.map((src, i) => `<button type="button" data-ci="${i}" aria-pressed="${src === sel}" aria-label="Välj bild ${i + 1}">${src.startsWith('data:') ? `<img src="${src}" alt="">` : imgTag(src, { alt: '' })}</button>`).join('') +
          `<button type="button" class="add-img" data-upload>${icon('image', 22)}<span>Egen bild</span></button>` +
          `<button type="button" class="add-img" data-pastetile>${icon('copy', 22)}<span>Klistra in</span></button>`;
        hydrate(el);
        $$('[data-ci]', el).forEach((b) => (b.onclick = () => { d.image = candidates[+b.dataset.ci]; renderImgs(); }));
        $('[data-upload]', el).onclick = () => addPhoto();
        $('[data-pastetile]', el).onclick = () => pasteAny();
      };
      const addPhoto = async (capture) => {
        let file;
        if (capture) {
          file = await new Promise((resolve) => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.capture = 'environment'; i.onchange = () => resolve(i.files[0]); i.click(); });
        } else file = await pickFile();
        if (!file) return;
        try {
          const data = await compressImage(file, { max: 1200 });
          candidates.unshift(data); d.image = data; d.imgFit = 'cover';
          $$('[data-fit]', el).forEach((b) => b.setAttribute('aria-pressed', b.dataset.fit === 'cover'));
          formOpen = true; renderImgs(); show(current === 'link' ? 'link' : current === 'form' ? 'form' : 'photo');
          $('[name=title]', form).focus();
        } catch (e) { errorToast(e); }
      };
      $('[data-photo]', el).onclick = () => addPhoto(false);
      $('[data-cam]', el).onclick = () => addPhoto(true);
      $('[data-pastebtn]', el).onclick = () => pasteAny();

      // ── klistra in / dra in bilder och länkar ──
      const showForm = () => { formOpen = true; show(current === 'link' ? 'link' : current === 'form' ? 'form' : 'photo'); };
      const useImage = async ({ blob, src, alt, href, text }) => {
        showForm();
        $('[data-imgs]', el).insertAdjacentHTML('afterbegin', '<div class="skeleton" data-imgload></div>');
        let img = null;
        try { img = blob ? await compressImage(blob, { max: 1200 }) : src ? (await urlToData(src)) || (/^https?:/.test(src) ? src : null) : null; } catch {}
        $('[data-imgload]', el)?.remove();
        if (!img) { toast('Kunde inte läsa bilden'); return false; }
        candidates = [img, ...candidates.filter((c) => c !== img)];
        d.image = img;
        renderImgs();
        const titleEl = $('[name=title]', form);
        const t = goodTitle(alt) || (text && text.length <= 100 ? goodTitle(text) : '');
        if (t && !titleEl.value.trim()) { titleEl.value = t; d.title = t; }
        // bilden låg i en länk till produkten: spara länken och försök läsa namn och pris
        if (href && !d.links.some((l) => l.url)) {
          d.links[0] = { url: href, store: api.hostOf(href), price: null, currency: 'SEK' };
          renderLinks();
          fetchUrl(href, { keepImage: true, quiet: true });
        }
        return true;
      };
      const useText = async (raw) => {
        const t = String(raw || '').trim();
        const u = t.match(/data:image\/[^\s"']+/)?.[0] || t.match(/https?:\/\/[^\s"'<>]+/)?.[0];
        if (!u) return false;
        if (u.startsWith('data:') || IMG_EXT.test(u) || (await probeImage(u))) return useImage({ src: u });
        if (editing) {
          if (d.links.some((l) => l.url)) return false;
          d.links[0] = { url: u, store: api.hostOf(u), price: null, currency: d.currency || 'SEK' }; renderLinks(); toast('Länken är inlagd');
          return true;
        }
        $('[data-fetch] input', el).value = u; show('link'); fetchUrl(u);
        return true;
      };
      const gowishPaste = (html) => {
        const r = parseGowishHtml(html);
        if (!r.items.length) return false;
        show('import'); showImport(r);
        return true;
      };
      const handleTransfer = async (t) => {
        if (!t) return false;
        if (!editing && t.csv) { importCartFile(t.csv); return true; }
        if (!editing && t.file && current === 'import') { importCartFile(t.file); return true; }
        if (!editing && t.html && isGowishPage(t.html) && gowishPaste(t.html)) return true;
        if (!editing && t.html && isAmazonPage(t.html)) { const r = parseAmazonHtml(t.html); if (r.items.length) { show('import'); showImport(r); return true; } }
        const meta = t.html ? parseClipHtml(t.html) : { img: null, href: null, text: '' };
        const link = meta.href || (/^https?:/.test(t.uri) && !IMG_EXT.test(t.uri) && t.uri !== meta.img?.src ? t.uri : null);
        if (t.file) return useImage({ blob: t.file, alt: meta.img?.alt, href: link, text: meta.text });
        if (meta.img) return useImage({ src: meta.img.src, alt: meta.img.alt, href: link, text: meta.text });
        return useText(t.uri || t.text);
      };
      // knappen "Klistra in": läser urklipp direkt där webbläsaren tillåter det (iPhone visar en liten Klistra in-knapp)
      const pasteAny = async () => {
        if (navigator.clipboard?.read) {
          try {
            const t = { file: null, html: '', uri: '', text: '' };
            for (const it of await navigator.clipboard.read()) {
              const imgType = it.types.find((x) => /^image\//.test(x));
              if (imgType && !t.file) t.file = await it.getType(imgType);
              if (!t.html && it.types.includes('text/html')) t.html = await (await it.getType('text/html')).text();
              if (!t.uri && it.types.includes('text/uri-list')) t.uri = (await (await it.getType('text/uri-list')).text()).split(/\r?\n/).find((l) => l && !l.startsWith('#')) || '';
              if (!t.text && it.types.includes('text/plain')) t.text = await (await it.getType('text/plain')).text();
            }
            if (!(t.file || t.html || t.uri || t.text)) return toast('Urklipp är tomt – kopiera en bild eller länk först');
            if (!(await handleTransfer(t))) toast('Hittade ingen bild eller länk i urklipp');
            return;
          } catch {}
        }
        pasteCatcher(async (t) => { if (!(await handleTransfer(t))) toast('Hittade ingen bild eller länk'); });
      };
      const wrap = el.closest('.sheet-wrap');
      const isTop = () => [...document.querySelectorAll('.sheet-wrap:not(.closing)')].pop() === wrap;
      // Ctrl+V / ⌘V var som helst i redigeraren
      const onPaste = (e) => {
        if (!isTop()) return;
        const t = readTransfer(e.clipboardData);
        if (!t) return;
        const tg = e.target instanceof Element ? e.target : null;
        if (!editing && t.html && (isGowishPage(t.html) || isAmazonPage(t.html))) { e.preventDefault(); handleTransfer(t); return; }
        if (!editing && (t.csv || (t.file && current === 'import'))) { e.preventDefault(); handleTransfer(t); return; }
        const hasImg = !!t.file || /<img[\s>]/i.test(t.html);
        if (tg?.closest('[data-fetch]')) {
          if (hasImg && !/^\s*https?:\/\//.test(t.text)) { e.preventDefault(); handleTransfer(t); }
          else if (/https?:\/\//.test(t.text)) setTimeout(() => { const inp = $('[data-fetch] input', el); const v = inp.value.match(/https?:\/\/\S+/)?.[0]; if (!v) return; if (IMG_EXT.test(v)) { inp.value = ''; useImage({ src: v }); } else fetchUrl(v); }, 0);
          return;
        }
        if (tg?.closest('input, textarea, select, [contenteditable="true"]')) {
          if (t.file && !t.text.trim()) { e.preventDefault(); handleTransfer(t); } // en ren bild in i ett textfält
          return;
        }
        e.preventDefault();
        handleTransfer(t);
      };
      document.addEventListener('paste', onPaste);
      cleanup = () => document.removeEventListener('paste', onPaste);
      // dra in bilder (eller länkar) från en annan flik eller från datorn
      let dragDepth = 0;
      const dragOk = (e) => [...(e.dataTransfer?.types || [])].some((x) => x === 'Files' || x === 'text/uri-list' || x === 'text/html');
      wrap.addEventListener('dragenter', (e) => { if (!isTop() || !dragOk(e)) return; e.preventDefault(); dragDepth++; wrap.classList.add('dropping'); });
      wrap.addEventListener('dragover', (e) => { if (!isTop() || !dragOk(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
      wrap.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; wrap.classList.remove('dropping'); } });
      wrap.addEventListener('drop', (e) => {
        dragDepth = 0; wrap.classList.remove('dropping');
        if (!isTop()) return;
        const t = readTransfer(e.dataTransfer);
        if (!t) return;
        const tg = e.target instanceof Element ? e.target : null;
        const hasImg = !!t.file || /<img[\s>]/i.test(t.html);
        if (!hasImg && tg?.closest('input, textarea') && !tg.closest('[data-fetch]')) return; // vanlig text in i ett fält
        e.preventDefault();
        handleTransfer(t);
      });
      $$('[data-prio] button', el).forEach((b) => (b.onclick = () => {
        d.starred = b.dataset.v === 'high'; d.low = b.dataset.v === 'low';
        $$('[data-prio] button', el).forEach((x) => x.setAttribute('aria-pressed', x === b));
      }));
      $$('[data-fit]', el).forEach((b) => (b.onclick = () => { d.imgFit = b.dataset.fit; $$('[data-fit]', el).forEach((x) => x.setAttribute('aria-pressed', x === b)); }));

      // egenskaper
      const renderFields = () => {
        $('[data-fields]', el).innerHTML = d.fields.map((f, i) => `<div class="fieldrow ${detected.has(i) ? 'detected' : ''}">
          <input class="input" list="fieldnames" data-fk="${i}" value="${esc(f.k)}" placeholder="Egenskap" aria-label="Egenskap">
          ${f.opts?.length > 1 ? `<select class="input" data-fv="${i}" aria-label="Värde">${(f.opts.includes(f.v) ? f.opts : [f.v, ...f.opts]).filter((v) => v != null).map((o) => `<option ${o === f.v ? 'selected' : ''} value="${esc(o)}">${esc(o || '– välj –')}</option>`).join('')}</select>`
            : `<input class="input" data-fv="${i}" value="${esc(f.v)}" placeholder="Värde" aria-label="Värde">`}
          <button type="button" class="icon-btn" data-fx="${i}" aria-label="Ta bort">${icon('x', 16)}</button></div>`).join('');
        $$('[data-fk]', el).forEach((x) => (x.oninput = () => { d.fields[+x.dataset.fk].k = x.value; }));
        $$('[data-fv]', el).forEach((x) => (x.oninput = x.onchange = () => { d.fields[+x.dataset.fv].v = x.value; }));
        $$('[data-fx]', el).forEach((x) => (x.onclick = () => { d.fields.splice(+x.dataset.fx, 1); detected = new Set(); renderFields(); }));
      };
      $$('[data-q]', el).forEach((b) => (b.onclick = () => { d.fields.push({ k: b.dataset.q === 'Övrigt' ? '' : b.dataset.q, v: '' }); renderFields(); $$('[data-fv]', el).pop()?.focus(); }));

      // länkar
      const renderLinks = () => {
        $('[data-links]', el).innerHTML = d.links.map((l, i) => `<div class="link-row">
          <input class="input" data-lu="${i}" type="url" inputmode="url" value="${esc(l.url)}" placeholder="https://…" aria-label="Länk ${i + 1}">
          <input class="input" data-lp="${i}" inputmode="decimal" value="${l.price ?? ''}" placeholder="Pris" aria-label="Pris i butik ${i + 1}">
          <button type="button" class="icon-btn" data-lx="${i}" aria-label="Ta bort länk" style="width:40px;height:40px;box-shadow:none;background:transparent">${icon('x', 16)}</button></div>`).join('');
        $$('[data-lu]', el).forEach((x) => {
          x.oninput = () => { const l = d.links[+x.dataset.lu]; l.url = x.value.trim(); l.store = api.hostOf(l.url); };
          x.onchange = async () => {
            const i = +x.dataset.lu; const l = d.links[i];
            if (i > 0 && l.url && api.cfg.workerUrl && l.price == null) {
              try { const p = await api.fetchProduct(l.url); if (p.price != null) { l.price = p.price; l.currency = p.currency || 'SEK'; renderLinks(); } } catch {}
            }
          };
        });
        $$('[data-lp]', el).forEach((x) => (x.oninput = () => { d.links[+x.dataset.lp].price = parsePrice(x.value); }));
        $$('[data-lx]', el).forEach((x) => (x.onclick = () => { d.links.splice(+x.dataset.lx, 1); if (!d.links.length) d.links.push({ url: '', store: '', price: null }); renderLinks(); }));
      };
      // Prisjakt: sök på produktens namn; klistra in en butikslänk under "Fler butiker" så hämtas priset
      $('[data-prisjakt]', el).onclick = () => {
        const q = ($('[name=title]', form).value || '').trim();
        if (!q) return toast('Skriv ett namn först');
        window.open('https://www.prisjakt.nu/search?search=' + encodeURIComponent(q), '_blank', 'noopener');
        if (d.links[d.links.length - 1]?.url) { d.links.push({ url: '', store: '', price: null, currency: 'SEK' }); renderLinks(); }
      };
      $('[data-addlink]', el).onclick = () => { d.links.push({ url: '', store: '', price: null, currency: 'SEK' }); renderLinks(); $$('[data-lu]', el).pop()?.focus(); };
      $$('[data-qty]', el).forEach((b) => (b.onclick = () => { d.qty = Math.max(1, Math.min(99, (d.qty || 1) + +b.dataset.qty)); $('[data-qtyv]', el).textContent = d.qty; }));

      // hämta från länk
      const applyBundle = async (r, chosen) => {
        const b = await buildBundle(r, chosen);
        d.title = b.title; $('[name=title]', form).value = b.title;
        d.price = b.price; $('[name=price]', form).value = b.price ?? '';
        d.currency = b.currency;
        const cs = $('[name=currency]', form);
        if (![...cs.options].some((o) => o.value === b.currency)) cs.add(new Option(b.currency, b.currency));
        cs.value = b.currency;
        const img = b.cover || chosen.find((x) => x.image)?.image || null;
        candidates = img ? [img] : [];
        d.image = img; d.images = img ? [img] : []; d.imgFit = 'contain';
        $$('[data-fit]', el).forEach((x) => x.setAttribute('aria-pressed', x.dataset.fit === 'contain'));
        d.links = b.link ? [b.link] : []; d.bundle = b.bundle;
        if (!d.links.length) d.links.push({ url: '', store: '', price: null, currency: b.currency });
        renderImgs(); renderLinks(); updLoc();
      };
      const mergePrefill = (p, pre) => {
        if (p.guessed || p.via === 'microlink') return { ...p, title: pre.title || p.title, image: pre.image || p.image, images: [...new Set([pre.image, ...(p.images || [])].filter(Boolean))], price: pre.price ?? p.price, currency: pre.currency || p.currency, guessed: false };
        return { ...p, title: p.title || pre.title, image: p.image || pre.image, images: [...new Set([...(p.images || []), pre.image].filter(Boolean))], price: p.price ?? pre.price, currency: p.currency || pre.currency };
      };
      const fetchUrl = async (u, { prefill: pre = null, keepImage = false, quiet = false } = {}) => {
        u = (u || '').trim();
        if (!/^https?:\/\//i.test(u)) { const m = u.match(/https?:\/\/\S+/); if (m) u = m[0]; else return quiet ? null : toast('Klistra in en hel länk som börjar med https://'); }
        const found = $('[data-found]', el);
        if (!editing && isAmazonList(u)) {
          found.innerHTML = `<div class="skeleton" style="height:88px"></div>`;
          try {
            const r = await api.importList(u);
            if ((r.v || 0) < 4) throw new Error('Workern i Cloudflare behöver uppdateras för Amazon-listor. Lägg in nya worker/worker.js och tryck Deploy');
            if (!r.items?.length) throw new Error('Hittade inga saker i listan');
            await applyBundle(r, r.items);
            found.innerHTML = `<div class="found"><b>Amazon-lista · ${r.items.length} ${r.items.length === 1 ? 'sak' : 'saker'}</b></div>`;
          } catch (err) {
            found.innerHTML = `<div class="found"><b>Kunde inte läsa listan</b><div class="small">${esc(String(err.message).replace(/\.$/, ''))}. Kopiera hela listsidan (Ctrl+A, Ctrl+C) och klistra in den här.</div></div>`;
          }
          formOpen = true; show('link');
          return;
        }
        if (pre) { formOpen = true; applyProduct(pre, u); show('link'); }
        if (!quiet) found.innerHTML = `<div class="skeleton" style="height:88px"></div><div class="skeleton" style="height:48px;margin-top:10px;width:70%"></div>`;
        try {
          let p = await api.fetchProduct(u);
          if (pre) p = mergePrefill(p, pre);
          formOpen = true;
          applyProduct(p, u, { keepImage });
          if (quiet) return;
          const sel = (p.options || []).filter((o) => o.selected);
          const unk = (p.options || []).filter((o) => !o.selected && o.values?.length > 1);
          found.innerHTML = `<div class="found"><b>${p.guessed ? 'Fyll i resten nedan' : 'Hittade produkten'}</b>
            ${sel.length ? `<div class="tags">${sel.map((o) => `<span class="tag">${esc(o.name)}: <b>${esc(o.selected)}</b> ✓</span>`).join('')}</div>` : ''}
            ${unk.length ? `<div class="small">Välj ${unk.map((o) => esc(o.name.toLowerCase())).join(' och ')} nedan.</div>` : ''}
</div>`;
          show('link');
        } catch (e) {
          if (e.message === 'GOWISH_LIST' && !editing) {
            found.innerHTML = '';
            show('import');
            $('[data-imp] input', el).value = u;
            $('[data-implist]', el).innerHTML = `<div class="found"><b>Det här är en hel GoWish-lista</b><div class="small">GoWish släpper inte ut hela listor till servrar. Kopiera hela listsidan på gowish.com (Ctrl+A, Ctrl+C) och klistra in den här, eller klicka på bokmärket <a href="#/hjalp">+ Önska</a> när du är på listan.</div></div>`;
            return;
          }
          if (pre) { found.innerHTML = `<div class="found"><b>Hämtade ${pre.image ? 'namn och bild' : 'namnet'} från sidan</b></div>`; return; }
          if (!d.links[0].url) d.links[0] = { url: u, store: api.hostOf(u), price: null, currency: 'SEK' };
          if (quiet) { renderLinks(); return; }
          found.innerHTML = `<div class="found"><b>Kunde inte läsa sidan</b><div class="small muted">Länken är sparad.</div></div>`;
          formOpen = true; renderLinks(); show('link'); $('[name=title]', form).focus();
        }
      };
      function applyProduct(p, u, { keepImage = false } = {}) {
        d.title = p.title || d.title;
        $('[name=title]', form).value = d.title;
        if (p.price != null) { d.price = p.price; $('[name=price]', form).value = p.price; }
        if (p.currency) {
          d.currency = p.currency;
          const cs = $('[name=currency]', form);
          if (![...cs.options].some((o) => o.value === p.currency)) cs.add(new Option(p.currency, p.currency));
          cs.value = p.currency;
        }
        updLoc();
        const imgs = [...new Set([p.image, ...(p.images || [])].filter(Boolean))].slice(0, 8);
        if (imgs.length && keepImage && d.image) { candidates = [...new Set([...candidates, ...imgs])]; d.images = imgs; }
        else if (imgs.length) { candidates = [...new Set([...imgs, ...candidates])]; d.image = imgs[0]; d.images = imgs; d.imgFit = 'contain'; }
        d.links[0] = { url: p.url || u, store: p.store || api.hostOf(u), price: p.price ?? null, currency: p.currency || 'SEK' };
        const before = d.fields.length;
        for (const o of p.options || []) {
          const ex = d.fields.find((f) => f.k.toLowerCase() === o.name.toLowerCase());
          const v = o.selected || '';
          const opts = o.values?.length > 1 ? (v ? o.values : ['', ...o.values]) : undefined;
          if (ex) { ex.v = v || ex.v; ex.opts = opts; } else d.fields.push({ k: o.name, v, opts });
        }
        detected = new Set(d.fields.map((f, i) => i).filter((i) => i >= 0 && (p.options || []).some((o) => o.name === d.fields[i].k)));
        renderImgs(); renderFields(); renderLinks();
      }
      $('[data-fetch]', el).onsubmit = (e) => { e.preventDefault(); fetchUrl(e.target.url.value); };
      $('[data-paste]', el)?.addEventListener('click', () => pasteAny());
      $('[data-imppaste]', el)?.addEventListener('click', () => pasteAny());

      // flera länkar
      $('[data-bulkgo]', el).onclick = async (e) => {
        const urls = [...new Set(($('[data-bulktext]', el).value.match(/https?:\/\/[^\s"'<>]+/g) || []))];
        if (!urls.length) return toast('Hittade inga länkar');
        const btn = e.currentTarget; btn.disabled = true;
        const log = $('[data-bulklog]', el);
        let n = 0;
        log.innerHTML = `<div class="small muted" data-bprog>Hämtar 0 av ${urls.length}…</div>`;
        const items = [];
        await pool(urls, 3, async (u, i) => {
          let p = null;
          try { p = await api.fetchProduct(u); } catch {}
          items[i] = { title: p?.title || api.hostOf(u), url: p?.url || u, image: p?.image || p?.images?.[0] || null, price: p?.price ?? null, currency: p?.currency || 'SEK', qty: 1, options: p?.options || [] };
          const pr = $('[data-bprog]', log); if (pr) pr.textContent = `Hämtar ${++n} av ${urls.length}…`;
        });
        btn.disabled = false;
        const hosts = new Set(items.map((x) => api.hostOf(x.url)));
        showImport({ items, source: 'links', bundleable: true, editable: true, store: hosts.size === 1 ? [...hosts][0] : '', bundleTitle: hosts.size === 1 ? '' : 'Paket' }, log);
      };

      // import
      const showImport = (r, box = $('[data-implist]', el)) => {
        const bundleOk = !!(r.listUrl || r.bundleable);
        let mode = 'items';
        const row = (it, i) => r.editable
          ? `<div class="imp-row"><input type="checkbox" class="imp-check" data-ii="${i}" checked aria-label="Ta med"><span class="ithumb" data-ithumb="${i}">${it.image ? imgTag(it.image, { alt: '' }) : icon('image', 18)}</span><input class="input" data-ef="title" data-i="${i}" value="${esc(it.title)}" aria-label="Namn"><input class="input" data-ef="qty" data-i="${i}" value="${it.qty || 1}" inputmode="numeric" aria-label="Antal"><input class="input" data-ef="price" data-i="${i}" value="${it.price ?? ''}" inputmode="decimal" placeholder="Pris" aria-label="Pris"></div>`
          : `<label class="switch" style="min-height:44px"><span class="row" style="gap:10px">${it.image ? `<img src="${esc(it.image)}" alt="" style="width:40px;height:40px;object-fit:contain;border-radius:8px;background:#fff" referrerpolicy="no-referrer">` : ''}<span>${esc(it.title)}${it.price ? ` <span class="muted small">${fmtPrice(it.price, it.currency)}</span>` : ''}</span></span><input type="checkbox" data-ii="${i}" checked></label>`;
        box.innerHTML = `${bundleOk ? `<div class="seg" data-impmode style="margin-bottom:10px"><button type="button" data-v="items" aria-pressed="true">Separata önskningar</button><button type="button" data-v="bundle" aria-pressed="false">En samlad önskning</button></div>
          <label class="field" data-bname hidden style="margin-bottom:10px"><span>Namn</span><input class="input" data-bnamein value="${esc(bundleTitle(r))}"></label>` : ''}
          ${r.editable ? `<div class="imp-head tiny muted"><span></span><span></span><span>Namn</span><span>Antal</span><span>Pris</span></div>` : ''}
          <div class="stack" style="gap:6px">${r.items.map(row).join('')}
          <button type="button" class="btn primary" data-impgo>Lägg till valda</button></div>`;
        hydrate(box);
        $$('[data-ef]', box).forEach((inp) => (inp.oninput = () => {
          const it = r.items[+inp.dataset.i];
          if (inp.dataset.ef === 'title') it.title = inp.value.trim();
          else if (inp.dataset.ef === 'qty') it.qty = Math.max(1, Math.min(999, parseInt(inp.value, 10) || 1));
          else it.price = parsePrice(inp.value);
        }));
        $$('[data-impmode] button', box).forEach((bt) => (bt.onclick = () => {
          mode = bt.dataset.v;
          $$('[data-impmode] button', box).forEach((x) => x.setAttribute('aria-pressed', x === bt));
          $('[data-bname]', box).hidden = mode !== 'bundle';
          $('[data-impgo]', box).textContent = mode === 'bundle' ? 'Lägg till som en önskning' : 'Lägg till valda';
        }));
        // bilder till varor som bara har en länk (t.ex. från en CSV-fil)
        if (r.enrich && api.cfg.workerUrl) {
          pool(r.items.map((it, i) => [it, i]).filter(([it]) => it.url && !it.image), 3, async ([it, i]) => {
            try {
              const p = await api.fetchProduct(it.url);
              const img = p.image || p.images?.[0];
              if (!img || p.guessed) return;
              it.image = img;
              const th = $(`[data-ithumb="${i}"]`, box);
              if (th) { th.innerHTML = imgTag(img, { alt: '' }); hydrate(th); }
            } catch {}
          });
        }
        $('[data-impgo]', box).onclick = async (ev) => {
          ev.currentTarget.disabled = true;
          const tl = targetFromForm(); const titles = [];
          const chosen = $$('[data-ii]', box).filter((x) => x.checked).map((x) => r.items[+x.dataset.ii]).filter((x) => x.title);
          if (!chosen.length) { ev.currentTarget.disabled = false; return toast('Välj minst en'); }
          if (mode === 'bundle') {
            try {
              const b = await buildBundle(r, chosen, $('[data-bnamein]', box)?.value);
              const image = (b.cover ? await api.saveImage(b.cover).catch(() => null) : null) || chosen.find((x) => x.image)?.image || null;
              await api.addItem(tl, { title: b.title, image, images: image ? [image] : [], imgFit: 'contain', price: b.price, currency: b.currency, qty: 1, links: b.link ? [b.link] : [], bundle: b.bundle, fields: [], note: '' }, { silent: true });
              api.notifyFollowers(tl, [b.title]).catch(() => {});
              toast('Tillagd som en samlad önskning'); close();
            } catch (err) { errorToast(err); ev.currentTarget.disabled = false; }
            return;
          }
          for (const it of chosen) {
            await api.addItem(tl, { title: it.title, image: it.image || null, images: it.image ? [it.image] : [], price: it.price ?? null, currency: it.currency || 'SEK', qty: it.qty || 1,
              links: it.url ? [{ url: it.url, store: api.hostOf(it.url), price: it.price ?? null, currency: it.currency || 'SEK' }] : [], note: it.note || '',
              fields: (it.options || []).map((o) => ({ k: o.name, v: o.selected || '', opts: o.values?.length > 1 ? (o.selected ? o.values : ['', ...o.values]) : undefined })) }, { silent: true }).catch(errorToast);
            titles.push(it.title);
          }
          api.notifyFollowers(tl, titles).catch(() => {});
          toast(`${titles.length} önskningar tillagda`); close();
        };
      };
      // kundvagn från fil: CSV läses direkt, en skärmdump läses med textigenkänning (eller AI)
      const importCartFile = async (file) => {
        if (!file) return;
        show('import');
        const box = $('[data-implist]', el);
        if (/\.csv$/i.test(file.name || '') || /csv|comma-separated|text\/plain/i.test(file.type)) {
          const r = cartFromCsv(await file.text(), file.name);
          if (!r?.items.length) { box.innerHTML = `<div class="found"><b>Hittade inga varor i filen</b></div>`; return; }
          showImport(r);
          return;
        }
        box.innerHTML = `<div class="found"><b>Läser skärmdumpen…</b><div class="small muted" data-ocrp>Startar</div></div>`;
        try {
          const r = await readCartImage(file, (pct) => { const pp = $('[data-ocrp]', box); if (pp) pp.textContent = `${pct} %`; });
          if (!r.items.length) throw new Error('Hittade inga varor i bilden');
          const hosts = new Set(r.items.map((x) => x.url && api.hostOf(x.url)).filter(Boolean));
          showImport({ items: r.items, source: 'cart', bundleable: true, editable: true, store: r.store || (hosts.size === 1 ? [...hosts][0] : ''), coverFallback: r.small, enrich: true });
        } catch (err) { box.innerHTML = `<div class="found"><b>Kunde inte läsa skärmdumpen</b><div class="small">${esc(err.message)}</div></div>`; }
      };
      $('[data-impfile]', el)?.addEventListener('click', async () => importCartFile(await pickFile('.csv,text/csv,image/*')));
      const runImport = async (url) => {
        url = String(url || '').trim();
        if (!url) return;
        const box = $('[data-implist]', el);
        box.innerHTML = `<div class="skeleton" style="height:120px"></div>`;
        const gowish = /gowish|onskeskyen/i.test(url);
        const amazon = isAmazonList(url) || /^https?:\/\/(amzn\.(eu|to)|a\.co)\//i.test(url);
        try {
          const r = await api.importList(url);
          if (!r.v && gowish) throw new Error('Workern i Cloudflare är den gamla versionen. Lägg in nya worker/worker.js och tryck Deploy.');
          if (amazon && (r.v || 0) < 4) throw new Error('OLD_WORKER_AMAZON');
          if (!r.items?.length) throw new Error('Hittade inga önskningar på sidan. Om listan är privat kan du i stället kopiera länkarna och använda ”Flera länkar”.');
          showImport(r);
        } catch (err) {
          const gw = gowish && /GoWish svarade|blockerar|gamla versionen/i.test(err.message);
          const msg = gw ? 'GoWish släpper inte ut hela listor till servrar. Kopiera hela listsidan på gowish.com (Ctrl+A, Ctrl+C) och klistra in den här, eller klicka på bokmärket <a href="#/hjalp">+ Önska</a> när du är på listan.'
            : err.message === 'OLD_WORKER_AMAZON' ? 'Workern i Cloudflare behöver uppdateras för Amazon-listor. Lägg in nya worker/worker.js och tryck Deploy.'
            : amazon ? esc(err.message) + '. Kopiera hela listsidan på Amazon (Ctrl+A, Ctrl+C) och klistra in den här i stället.'
            : esc(err.message === 'NO_WORKER' ? 'Import kräver Cloudflare Worker (se README).' : err.message);
          box.innerHTML = `<div class="found"><b>Gick inte att importera</b><div class="small">${msg}</div></div>`;
        }
      };
      $('[data-imp]', el).onsubmit = (e) => { e.preventDefault(); runImport(e.target.url.value); };

      const targetFromForm = () => { const v = form.list?.value; return (v && state.lists.find((l) => l.id === v)) || targetList; };

      // spara
      form.onsubmit = async (e) => {
        e.preventDefault();
        const f = new FormData(form);
        const btn = e.submitter; btn.disabled = true;
        try {
          const tl = targetFromForm();
          let image = d.image || null;
          if (image?.startsWith('data:')) image = await api.saveImage(image);
          const images = [];
          for (const c of candidates.slice(0, 8)) images.push(c.startsWith('data:') ? (c === d.image ? image : await api.saveImage(c)) : c);
          const links = d.links.filter((l) => l.url).map((l) => ({ url: l.url, store: l.store || api.hostOf(l.url), price: l.price ?? null, currency: l.currency || f.get('currency') }));
          const data = {
            title: f.get('title').trim(), price: parsePrice(f.get('price')), currency: f.get('currency'),
            image, images: images.filter(Boolean), imgFit: d.imgFit || 'contain', links,
            fields: d.fields.filter((x) => x.k || x.v).map((x) => ({ k: (x.k || '').trim(), v: (x.v || '').trim(), ...(x.opts?.length ? { opts: x.opts.filter((o) => o) } : {}) })),
            qty: d.qty || 1, starred: api.prioOf(d) === 'high', low: api.prioOf(d) === 'low', groupGift: !!f.get('groupGift'), note: f.get('note').trim(),
            ...(d.bundle ? { bundle: d.bundle } : {}),
          };
          if (!data.title) throw new Error('Skriv ett namn');
          if (editing) await api.updateItem(list.id, item.id, data);
          else await api.addItem(tl, data);
          close();
          toast(editing ? 'Sparat' : `Tillagd i ${tl.title}`);
          if (!editing && tl.id !== list.id) go('#/l/' + tl.id);
        } catch (err) { errorToast(err); btn.disabled = false; }
      };

      renderImgs(); renderFields(); renderLinks();
      show(current);
      if (url && !editing) fetchUrl(url, { prefill });
      if (importUrl && !editing) { $('[data-imp] input', el).value = importUrl; runImport(importUrl); }
      if (imported && !editing) {
        const items = (imported.items || []).map((x) => ({ title: String(x.t || '').trim().slice(0, 200), url: /^https?:/.test(x.u || '') ? x.u : null, image: /^https?:/.test(x.i || '') ? x.i : null, price: parsePrice(x.p), currency: x.c ? String(x.c).toUpperCase().slice(0, 3) : null, qty: Math.max(1, Math.min(99, +x.q || 1)), note: String(x.n || '').trim().slice(0, 300) })).filter((x) => x.title);
        if (items.length) showImport({ items });
        else $('[data-implist]', el).innerHTML = `<div class="found"><b>Hittade inga önskningar på listan</b></div>`;
      }
    },
  });
}
