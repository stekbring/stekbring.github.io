// En önskning: detaljvy, reservation, gå ihop, och redigeraren (länk, bild, manuellt, flera länkar, import).
import * as api from '../api.js';
import { state, go } from '../state.js';
import { $, $$, esc, icon, toast, errorToast, openSheet, confirmBox, imgTag, hydrate, fmtPrice, parsePrice, compressImage, pickFile, burst, menu } from '../ui.js';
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
  const links = (it.links || []).filter((l) => l.url);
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

  const viewerBtns = !owner && !archived ? `
    ${mine ? `<button class="btn block" data-unres>${icon('x', 18)} Ångra min ${mine.kind === 'part' ? 'del' : 'reservation'}</button>`
      : !r?.full ? `<button class="btn primary block" data-res>${icon('gift', 18)} Reservera${(it.qty || 1) > 1 ? ` (${r ? r.left : it.qty} kvar)` : ''}</button>${it.groupGift ? `<button class="btn block" data-part>${icon('handshake', 18)} Gå ihop med andra</button>` : ''}` : ''}
    <button class="btn ghost block" data-copy>${icon('copy', 18)} Kopiera till min lista</button>` : '';
  const ownerBtns = owner ? `<div class="d-owner">
      <button class="btn" data-edit>${icon('edit', 17)} Redigera</button>
      <button class="btn" data-star>${icon(it.starred ? 'starfill' : 'star', 17)} ${it.starred ? 'Ta bort stjärna' : 'Mest önskad'}</button>
      <button class="btn" data-move>${icon('box', 17)} Flytta/kopiera</button>
      ${archived ? `<button class="btn" data-reopen>${icon('restore', 17)} Önska igen</button>` : `<button class="btn" data-got>${icon('check', 17)} Har fått/köpt</button>`}
      ${api.cfg.workerUrl && links[0] ? `<button class="btn" data-check>${icon('refresh', 17)} Kolla länken</button>` : ''}
      <button class="btn" data-del style="color:var(--danger)">${icon('trash', 17)} Ta bort</button>
    </div>` : '';

  openSheet({
    html: `
      <div class="detail-img">${imgTag(imgs[0], { alt: it.title, fit })}</div>
      ${imgs.length > 1 ? `<div class="thumbs">${imgs.map((src, i) => `<button data-img="${i}" aria-pressed="${i === 0}" aria-label="Bild ${i + 1}">${imgTag(src, { alt: '' })}</button>`).join('')}</div>` : ''}
      <h2 class="d-title">${it.starred ? `<span style="color:var(--acc)">${icon('starfill', 22)}</span> ` : ''}${esc(it.title)}</h2>
      ${it.price != null ? `<div class="d-price">${fmtPrice(it.price, it.currency)}${(it.qty || 1) > 1 ? ` <span class="small muted">· önskar ${it.qty} st</span>` : ''}</div>` : ''}
      ${it.fields?.length ? `<div class="d-fields">${it.fields.filter((f) => f.v).map((f) => `<span class="tag">${f.k ? esc(f.k) + ': ' : ''}<b>${esc(f.v)}</b></span>`).join('')}</div>` : ''}
      ${it.note ? `<div class="d-note">${esc(it.note)}</div>` : ''}
      ${group}
      ${links.length ? `<div class="stores">${links.map((l) => `<a class="store-link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer"><span>${icon('cart', 18)} ${esc(l.store || api.hostOf(l.url))}</span><span class="row">${l.price != null ? `<span class="sp">${fmtPrice(l.price, l.currency || it.currency)}</span>` : ''}${icon('external', 16)}</span></a>`).join('')}</div>` : ''}
      <div class="d-actions">${statusHtml}${viewerBtns}</div>
      ${ownerBtns}`,
    onMount(el, close) {
      $$('[data-img]', el).forEach((b) => (b.onclick = () => {
        $$('[data-img]', el).forEach((x) => x.setAttribute('aria-pressed', x === b));
        $('.detail-img', el).innerHTML = imgTag(imgs[+b.dataset.img], { alt: it.title, fit }); hydrate(el);
      }));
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
        try { await api.updateItem(list.id, it.id, { starred: !it.starred }); setTimeout(close, 250); } catch (err) { errorToast(err); }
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
      $('[data-got]', el)?.addEventListener('click', async () => {
        const pick = await menu([{ label: 'Jag fick den i present', k: 'received', icon: 'gift' }, { label: 'Jag köpte den själv', k: 'bought', icon: 'cart' }]);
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
        try { await api.deleteItem(list.id, it.id); close(); toast('Borttagen', { action: 'Ångra', onAction: () => api.restoreItem(list.id, it.id) }); } catch (e) { errorToast(e); }
      });
    },
  });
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
        <label class="field"><span>Ditt namn (syns för andra som tittar, inte för ${esc((list.forOther || list.ownerName || '').split(' ')[0])})</span><input class="input" name="name" value="${esc(defName)}" required autocomplete="name" autofocus></label>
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
    html: `<p style="margin-top:0">Flera kan dela på <b>${esc(it.title)}</b> (${fmtPrice(it.price, it.currency)}). Skriv hur mycket du vill bidra med.</p>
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

// ── redigeraren ──
export function openEditor({ list, item = null, url = '', tab = null }) {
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
    title: editing ? 'Redigera önskning' : 'Ny önskning',
    wide: true,
    html: `${tabs}
      <div data-pane="link" class="stack" style="margin-top:14px">
        <form class="input-group" data-fetch><input name="url" type="url" inputmode="url" placeholder="Klistra in länk till produkten" value="${esc(url)}" aria-label="Länk" ${!editing ? 'autofocus' : ''}><button class="btn sm primary">Hämta</button></form>
        ${navigator.clipboard?.readText ? `<button type="button" class="btn ghost sm" data-paste style="align-self:flex-start">${icon('copy', 15)} Klistra in från urklipp</button>` : ''}
        <div data-found></div>
      </div>
      <div data-pane="photo" class="stack" style="margin-top:14px">
        <p class="muted" style="margin:0">Ta en bild eller välj en skärmdump. Sedan fyller du i namn, pris och det som behövs.</p>
        <div class="row wrap"><button type="button" class="btn" data-photo>${icon('image', 18)} Välj bild</button><button type="button" class="btn" data-cam>${icon('camera', 18)} Ta foto</button></div>
      </div>
      <div data-pane="bulk" class="stack" style="margin-top:14px">
        <p class="muted" style="margin:0">Klistra in flera länkar – en per rad. Varje länk blir en önskning.</p>
        <textarea class="input" data-bulktext rows="6" placeholder="https://…&#10;https://…"></textarea>
        <button type="button" class="btn primary" data-bulkgo>${icon('plus', 18)} Lägg till alla</button>
        <div class="bulk-log" data-bulklog></div>
      </div>
      <div data-pane="import" class="stack" style="margin-top:14px">
        <p class="muted" style="margin:0">Klistra in länken till din GoWish-lista (Dela → Kopiera länk). Om GoWish inte släpper ut innehållet kan du i stället kopiera länkarna och använda ”Flera länkar”.</p>
        <form class="input-group" data-imp><input name="url" type="url" placeholder="https://gowish.com/…" aria-label="GoWish-länk"><button class="btn sm primary">Hämta</button></form>
        <div data-implist></div>
      </div>
      <form data-pane="form" class="stack" style="margin-top:16px" data-form>
        <div class="field"><span>Bild</span><div class="img-pick" data-imgs></div>
          <div class="seg" style="margin-top:6px"><button type="button" data-fit="contain" aria-pressed="${d.imgFit !== 'cover'}">Hela bilden</button><button type="button" data-fit="cover" aria-pressed="${d.imgFit === 'cover'}">Fyll rutan</button></div></div>
        <label class="field"><span>Namn</span><input class="input" name="title" value="${esc(d.title)}" required placeholder="Vad önskar du dig?"></label>
        <div class="row">
          <label class="field grow"><span>Pris</span><input class="input" name="price" inputmode="decimal" value="${d.price ?? ''}" placeholder="t.ex. 499"></label>
          <label class="field" style="width:110px"><span>Valuta</span><select class="input" name="currency">${CURRENCIES.map((c) => `<option ${c === d.currency ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
        </div>
        <div class="field"><span>Egenskaper – det som är viktigt för att det ska bli rätt</span>
          <div class="stack" style="gap:8px" data-fields></div>
          <div class="quickfields" data-quick>${['Färg', 'Storlek', 'Modell', 'Material', 'Variant', 'Övrigt'].map((f) => `<button type="button" data-q="${f}">+ ${f}</button>`).join('')}</div>
          <datalist id="fieldnames">${FIELD_NAMES.map((f) => `<option value="${f}">`).join('')}</datalist>
        </div>
        <div class="field"><span>Länkar och butiker</span><div class="stack" style="gap:8px" data-links></div>
          <button type="button" class="btn ghost sm" data-addlink style="align-self:flex-start">${icon('plus', 15)} Lägg till fler butiker</button></div>
        <div class="row wrap" style="justify-content:space-between">
          <span class="label">Antal</span>
          <div class="stepper"><button type="button" data-qty="-1" aria-label="Färre">−</button><span data-qtyv>${d.qty || 1}</span><button type="button" data-qty="1" aria-label="Fler">+</button></div>
        </div>
        <label class="switch"><span>${icon('star', 17)} Mest önskad</span><input type="checkbox" name="starred" ${d.starred ? 'checked' : ''}></label>
        <label class="switch"><span>${icon('handshake', 17)} Flera kan gå ihop och dela på den</span><input type="checkbox" name="groupGift" ${d.groupGift ? 'checked' : ''}></label>
        <label class="field"><span>Anteckning till den som köper</span><textarea class="input" name="note" rows="2" placeholder="t.ex. ”hellre svart än vit”">${esc(d.note || '')}</textarea></label>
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

      // bilder
      const renderImgs = () => {
        const sel = d.image;
        $('[data-imgs]', el).innerHTML = candidates.map((src, i) => `<button type="button" data-ci="${i}" aria-pressed="${src === sel}" aria-label="Välj bild ${i + 1}">${src.startsWith('data:') ? `<img src="${src}" alt="">` : imgTag(src, { alt: '' })}</button>`).join('') +
          `<button type="button" class="add-img" data-upload>${icon('image', 22)}<span>Egen bild</span></button>`;
        hydrate(el);
        $$('[data-ci]', el).forEach((b) => (b.onclick = () => { d.image = candidates[+b.dataset.ci]; renderImgs(); }));
        $('[data-upload]', el).onclick = () => addPhoto();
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
      $$('[data-fit]', el).forEach((b) => (b.onclick = () => { d.imgFit = b.dataset.fit; $$('[data-fit]', el).forEach((x) => x.setAttribute('aria-pressed', x === b)); }));

      // egenskaper
      const renderFields = () => {
        $('[data-fields]', el).innerHTML = d.fields.map((f, i) => `<div class="fieldrow ${detected.has(i) ? 'detected' : ''}">
          <input class="input" list="fieldnames" data-fk="${i}" value="${esc(f.k)}" placeholder="t.ex. Färg" aria-label="Egenskap">
          ${f.opts?.length > 1 ? `<select class="input" data-fv="${i}" aria-label="Värde">${(f.opts.includes(f.v) ? f.opts : [f.v, ...f.opts]).filter((v) => v != null).map((o) => `<option ${o === f.v ? 'selected' : ''} value="${esc(o)}">${esc(o || '– välj –')}</option>`).join('')}</select>`
            : `<input class="input" data-fv="${i}" value="${esc(f.v)}" placeholder="t.ex. Svart" aria-label="Värde">`}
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
      $('[data-addlink]', el).onclick = () => { d.links.push({ url: '', store: '', price: null, currency: 'SEK' }); renderLinks(); $$('[data-lu]', el).pop()?.focus(); };
      $$('[data-qty]', el).forEach((b) => (b.onclick = () => { d.qty = Math.max(1, Math.min(99, (d.qty || 1) + +b.dataset.qty)); $('[data-qtyv]', el).textContent = d.qty; }));

      // hämta från länk
      const fetchUrl = async (u) => {
        u = (u || '').trim();
        if (!/^https?:\/\//i.test(u)) { const m = u.match(/https?:\/\/\S+/); if (m) u = m[0]; else return toast('Klistra in en hel länk som börjar med https://'); }
        const found = $('[data-found]', el);
        found.innerHTML = `<div class="skeleton" style="height:88px"></div><div class="skeleton" style="height:48px;margin-top:10px;width:70%"></div>`;
        try {
          const p = await api.fetchProduct(u);
          formOpen = true;
          applyProduct(p, u);
          const sel = (p.options || []).filter((o) => o.selected);
          const unk = (p.options || []).filter((o) => !o.selected && o.values?.length > 1);
          found.innerHTML = `<div class="found"><b>${p.guessed ? 'Utan Worker kan jag bara gissa namnet från länken – fyll i resten nedan.' : 'Hittade produkten'}</b>
            ${sel.length ? `<div class="tags">${sel.map((o) => `<span class="tag">${esc(o.name)}: <b>${esc(o.selected)}</b> ✓</span>`).join('')}</div>` : ''}
            ${unk.length ? `<div class="small">Välj ${unk.map((o) => esc(o.name.toLowerCase())).join(' och ')} nedan så att det blir rätt.</div>` : ''}
            ${!sel.length && !unk.length && !p.guessed ? '<div class="small muted">Hittade inga varianter – lägg till färg eller storlek själv om det behövs.</div>' : ''}</div>`;
          show('link');
        } catch (e) {
          found.innerHTML = `<div class="found"><b>Kunde inte läsa sidan</b><div class="small">${esc(api.hostOf(u))} släpper inte ut produktinfo. Fyll i själv nedan – länken är sparad.</div></div>`;
          if (!d.links[0].url) d.links[0] = { url: u, store: api.hostOf(u), price: null, currency: 'SEK' };
          formOpen = true; renderLinks(); show('link'); $('[name=title]', form).focus();
        }
      };
      function applyProduct(p, u) {
        d.title = p.title || d.title;
        $('[name=title]', form).value = d.title;
        if (p.price != null) { d.price = p.price; $('[name=price]', form).value = p.price; }
        if (p.currency) { d.currency = p.currency; $('[name=currency]', form).value = CURRENCIES.includes(p.currency) ? p.currency : 'SEK'; }
        const imgs = [...new Set([p.image, ...(p.images || [])].filter(Boolean))].slice(0, 8);
        if (imgs.length) { candidates = [...new Set([...imgs, ...candidates])]; d.image = imgs[0]; d.images = imgs; d.imgFit = 'contain'; }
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
      $('[data-paste]', el)?.addEventListener('click', async () => {
        try { const t = await navigator.clipboard.readText(); $('[data-fetch] input', el).value = t; fetchUrl(t); } catch { toast('Tillåt urklipp, eller klistra in själv'); }
      });

      // flera länkar
      $('[data-bulkgo]', el).onclick = async (e) => {
        const urls = [...new Set(($('[data-bulktext]', el).value.match(/https?:\/\/[^\s"'<>]+/g) || []))];
        if (!urls.length) return toast('Hittade inga länkar');
        const btn = e.currentTarget; btn.disabled = true;
        const log = $('[data-bulklog]', el);
        const titles = [];
        const tl = targetFromForm();
        for (const [i, u] of urls.entries()) {
          log.insertAdjacentHTML('beforeend', `<div data-l="${i}">${icon('refresh', 14)} ${esc(api.hostOf(u))}…</div>`);
          let p;
          try { p = await api.fetchProduct(u); } catch { p = { title: api.hostOf(u), url: u, store: api.hostOf(u) }; }
          try {
            const imgs = [...new Set([p.image, ...(p.images || [])].filter(Boolean))].slice(0, 6);
            await api.addItem(tl, { title: p.title || api.hostOf(u), image: imgs[0] || null, images: imgs, price: p.price ?? null, currency: p.currency || 'SEK',
              links: [{ url: p.url || u, store: p.store || api.hostOf(u), price: p.price ?? null, currency: p.currency || 'SEK' }],
              fields: (p.options || []).map((o) => ({ k: o.name, v: o.selected || '', opts: o.values?.length > 1 ? (o.selected ? o.values : ['', ...o.values]) : undefined })) }, { silent: true });
            titles.push(p.title);
            $(`[data-l="${i}"]`, log).innerHTML = `${icon('check', 14)} ${esc(p.title || u)}`;
          } catch (err) { $(`[data-l="${i}"]`, log).innerHTML = `${icon('x', 14)} ${esc(u)} – ${esc(err.message)}`; }
        }
        api.notifyFollowers(tl, titles).catch(() => {});
        toast(`${titles.length} önskningar tillagda`);
        btn.disabled = false;
      };

      // import
      $('[data-imp]', el).onsubmit = async (e) => {
        e.preventDefault();
        const box = $('[data-implist]', el);
        box.innerHTML = `<div class="skeleton" style="height:120px"></div>`;
        try {
          const r = await api.importList(e.target.url.value.trim());
          if (!r.items?.length) throw new Error('Hittade inga önskningar på sidan.');
          box.innerHTML = `<div class="stack" style="gap:6px">${r.items.map((it, i) => `<label class="switch" style="min-height:44px"><span class="row" style="gap:10px">${it.image ? `<img src="${esc(it.image)}" alt="" style="width:40px;height:40px;object-fit:contain;border-radius:8px;background:#fff" referrerpolicy="no-referrer">` : ''}<span>${esc(it.title)}${it.price ? ` <span class="muted small">${fmtPrice(it.price)}</span>` : ''}</span></span><input type="checkbox" data-ii="${i}" checked></label>`).join('')}
            <button type="button" class="btn primary" data-impgo>Lägg till valda</button></div>`;
          $('[data-impgo]', el).onclick = async (ev) => {
            ev.currentTarget.disabled = true;
            const tl = targetFromForm(); const titles = [];
            for (const x of $$('[data-ii]', el)) {
              if (!x.checked) continue;
              const it = r.items[+x.dataset.ii];
              await api.addItem(tl, { title: it.title, image: it.image || null, images: it.image ? [it.image] : [], price: it.price ?? null, links: it.url ? [{ url: it.url, store: api.hostOf(it.url), price: it.price ?? null, currency: 'SEK' }] : [], note: it.note || '' }, { silent: true }).catch(errorToast);
              titles.push(it.title);
            }
            api.notifyFollowers(tl, titles).catch(() => {});
            toast(`${titles.length} önskningar importerade`); close();
          };
        } catch (err) { box.innerHTML = `<div class="found"><b>Gick inte att importera</b><div class="small">${esc(err.message === 'NO_WORKER' ? 'Import kräver Cloudflare Worker (se README).' : err.message)}</div></div>`; }
      };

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
            qty: d.qty || 1, starred: !!f.get('starred'), groupGift: !!f.get('groupGift'), note: f.get('note').trim(),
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
      if (url && !editing) fetchUrl(url);
    },
  });
}
