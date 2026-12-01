// Listans inställningar: namn, datum, omslag, utseende, synlighet, samarbete, följare, avslöjande m.m.
import * as api from '../api.js';
import { state, go } from '../state.js';
import { $, $$, esc, icon, toast, errorToast, openSheet, confirmBox, imgTag, hydrate, compressImage, pickFile, debounce, dateInput, fromDateInput, promptBox, avatarHtml } from '../ui.js';

const BGS = [['standard', 'Standard'], ['tonad', 'Tonad'], ['prickar', 'Prickar'], ['rutor', 'Rutor'], ['papper', 'Papper']];
const FONTS = [['galleri', 'Galleri'], ['klassisk', 'Klassisk (Times)'], ['garamond', 'Garamond']];
const LAYOUTS = [['grid', 'Rutnät'], ['rows', 'Lista'], ['note', 'Önskelapp']];
const DISPLAY = [['both', 'Bild och text'], ['image', 'Bara bild'], ['text', 'Bara text']];
const VIS = [['profile', 'globe', 'På min profil'], ['link', 'link', 'Bara via länk'], ['private', 'lock', 'Privat']];
const VIS_HELP = {
  profile: 'Syns för alla som har din profilkod, och för alla med länken.',
  link: 'Syns inte på profilen – bara för den som får länken.',
  private: 'Bara de du bjuder in med deras profilkod kan se listan.',
};

export function newListSheet() {
  return new Promise((resolve) => {
    let created = null;
    openSheet({
      title: 'Ny lista', cls: 'small',
      html: `<form class="stack">
        <div class="seg kind-seg" data-kind><button type="button" data-v="wish" aria-pressed="true">${icon('gift', 16)} Önskelista</button><button type="button" data-v="buy" aria-pressed="false">${icon('cart', 16)} Inköpslista</button></div>
        <p class="small muted" data-kindhelp style="margin:0">Dela med andra som reserverar det de köper.</p>
        <label class="field"><span>Namn</span><input class="input" name="title" placeholder="t.ex. Jul 2026" required autofocus></label>
        <label class="field" data-wishonly><span>Datum (valfritt – visar nedräkning och påminner följare)</span><input class="input" type="date" name="date"></label>
        <label class="field" data-wishonly><span>Gör du listan åt någon annan? (valfritt)</span><input class="input" name="forOther" placeholder="t.ex. Lilla Elsa"></label>
        <div class="field"><span>Färg</span><div class="swatches">${api.ACCENTS.map((c, i) => `<button type="button" class="swatch" style="background:${c}" data-c="${c}" aria-pressed="${i === 0}" aria-label="Färg ${c}"></button>`).join('')}</div></div>
        <div class="row-btns"><button type="button" class="btn ghost" data-close>Avbryt</button><button class="btn primary">${icon('plus', 18)} Skapa</button></div></form>`,
      onMount(el, close) {
        let accent = api.ACCENTS[0], kind = 'wish';
        $$('[data-kind] button', el).forEach((b) => (b.onclick = () => {
          kind = b.dataset.v;
          $$('[data-kind] button', el).forEach((x) => x.setAttribute('aria-pressed', x === b));
          $$('[data-wishonly]', el).forEach((x) => (x.hidden = kind === 'buy'));
          $('[data-kindhelp]', el).textContent = kind === 'buy' ? 'Din egen lista över saker att köpa – privat, med totalsumma, prisbevakning och bocka av när det är köpt.' : 'Dela med andra som reserverar det de köper.';
          $('[name=title]', el).placeholder = kind === 'buy' ? 't.ex. Till verkstaden' : 't.ex. Jul 2026';
        }));
        $$('[data-c]', el).forEach((b) => (b.onclick = () => { accent = b.dataset.c; $$('[data-c]', el).forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
        $$('[data-close]', el).forEach((b) => (b.onclick = () => close()));
        $('form', el).onsubmit = async (e) => {
          e.preventDefault();
          const f = new FormData(e.target); e.submitter.disabled = true;
          try {
            created = await api.createList({ title: f.get('title').trim(), date: kind === 'buy' ? null : fromDateInput(f.get('date')), forOther: kind === 'buy' ? null : f.get('forOther').trim() || null, accent, kind });
            close(); go('#/l/' + created);
          } catch (err) { errorToast(err); e.submitter.disabled = false; }
        };
      },
      onClose() { resolve(created); },
    });
  });
}

export function openListSettings(list) {
  const t = { ...api.defaultTheme(), ...(list.theme || {}), show: { ...api.defaultTheme().show, ...(list.theme?.show || {}) } };
  const segs = (name, opts, val) => `<div class="seg" data-seg="${name}">${opts.map(([k, lbl]) => `<button type="button" data-v="${k}" aria-pressed="${val === k}">${lbl}</button>`).join('')}</div>`;
  let unsubF = null, unsubL = null;
  openSheet({
    title: 'Listans inställningar', wide: true,
    html: `
    <div class="section stack">
      <div class="field"><span>Typ av lista</span><div class="seg kind-seg" data-kind><button type="button" data-v="wish" aria-pressed="${!api.isBuy(list)}">${icon('gift', 16)} Önskelista</button><button type="button" data-v="buy" aria-pressed="${api.isBuy(list)}">${icon('cart', 16)} Inköpslista</button></div></div>
      <label class="field"><span>Namn</span><input class="input" data-k="title" value="${esc(list.title)}"></label>
      <label class="field"><span>Beskrivning (visas överst i listan)</span><textarea class="input" data-k="description" rows="2" placeholder="t.ex. Reservera det du köper så blir det inga dubbletter">${esc(list.description || '')}</textarea></label>
      <label class="field" data-wishonly><span>Datum – nedräkning och påminnelse till följare en vecka innan</span><input class="input" type="date" data-k="date" value="${dateInput(list.date)}"></label>
    </div>
    <div class="section"><h3>Omslag</h3>
      <div class="row wrap" data-cover>${coverBox(list)}</div>
      <p class="tiny muted">Omslagsbilden och listans namn syns när du delar länken i SMS, Messenger m.m.</p>
    </div>
    <div class="section stack"><h3>Utseende</h3>
      <div class="field"><span>Färg</span><div class="swatches" data-acc>${api.ACCENTS.map((c) => `<button type="button" class="swatch" style="background:${c}" data-c="${c}" aria-pressed="${t.accent === c}" aria-label="Färg ${c}"></button>`).join('')}
        <label class="swatch swatch-custom" title="Egen färg"><input type="color" value="${esc(t.accent)}" aria-label="Egen färg"></label></div></div>
      <div class="field"><span>Bakgrund</span>${segs('bg', BGS, t.bg)}</div>
      <div class="field"><span>Typsnitt</span>${segs('font', FONTS, t.font)}</div>
      <div class="field"><span>Hur listan visas</span>${segs('layout', LAYOUTS, t.layout)}</div>
      <div class="field"><span>Kolumner på mobil (rutnät)</span>${segs('cols', [['1', '1'], ['2', '2'], ['3', '3']], String(t.cols))}</div>
      <div class="field"><span>Visa</span>${segs('display', DISPLAY, t.display)}</div>
      <label class="switch"><span>Visa pris</span><input type="checkbox" data-show="price" ${t.show.price !== false ? 'checked' : ''}></label>
      <label class="switch"><span>Visa butik</span><input type="checkbox" data-show="store" ${t.show.store !== false ? 'checked' : ''}></label>
      <label class="switch"><span>Visa egenskaper (färg, storlek …)</span><input type="checkbox" data-show="fields" ${t.show.fields !== false ? 'checked' : ''}></label>
      <label class="switch"><span>Visa anteckningar</span><input type="checkbox" data-show="note" ${t.show.note !== false ? 'checked' : ''}></label>
    </div>
    <div class="section stack"><h3>Vem ser listan?</h3>
      <div class="seg" data-vis>${VIS.map(([k, ic, lbl]) => `<button type="button" data-v="${k}" aria-pressed="${list.visibility === k}">${icon(ic, 15)} ${lbl}</button>`).join('')}</div>
      <p class="small muted" data-vishelp style="margin:0">${VIS_HELP[list.visibility]}</p>
      <div data-viewers></div>
    </div>
    <div class="section stack" data-wishonly><h3>Reservationer</h3>
      <label class="field"><span>Listan är åt någon annan (t.ex. ett barn) – då ser du vad som är reserverat</span><input class="input" data-k="forOther" value="${esc(list.forOther || '')}" placeholder="Namn, eller tomt om listan är din"></label>
      <label class="field"><span>Avslöja vem som köpte vad efter (valfritt)</span><input class="input" type="date" data-k="revealAt" value="${dateInput(list.revealAt)}"></label>
      <button type="button" class="btn ghost" data-reset>${icon('refresh', 17)} Nollställ alla reservationer</button>
      <p class="tiny muted" style="margin:0">Bra inför nästa år – alla som reserverat tappar sin reservation.</p>
    </div>
    <div class="section stack"><h3>Skriva tillsammans</h3>
      <p class="small muted" style="margin:0">Bjud in någon med deras profilkod, t.ex. till en bröllopslista. De kan lägga till och ändra önskningar.</p>
      <div data-members></div>
      <button type="button" class="btn ghost" data-invite>${icon('users', 17)} Bjud in med profilkod</button>
    </div>
    <div class="section stack" data-wishonly><h3>Följare</h3><div data-followers class="stack" style="gap:6px"><p class="muted small">Laddar…</p></div></div>
    <div class="section"><button type="button" class="btn danger block" data-del>${icon('trash', 17)} Ta bort listan</button></div>`,
    onMount(el, close) {
      const save = (patch) => api.updateList(list.id, patch).catch(errorToast);
      const showKind = (k) => $$('[data-wishonly]', el).forEach((x) => (x.hidden = k === 'buy'));
      showKind(list.kind);
      $$('[data-kind] button', el).forEach((b) => (b.onclick = () => {
        $$('[data-kind] button', el).forEach((x) => x.setAttribute('aria-pressed', x === b));
        showKind(b.dataset.v);
        save(b.dataset.v === 'buy' ? { kind: 'buy', forOther: null, revealAt: null } : { kind: 'wish' });
      }));
      const saveText = debounce((k, v) => save({ [k]: v }), 500);
      $$('[data-k]', el).forEach((x) => (x.oninput = x.onchange = () => {
        const k = x.dataset.k;
        if (k === 'date' || k === 'revealAt') save({ [k]: fromDateInput(x.value) });
        else if (k === 'forOther') saveText(k, x.value.trim() || null);
        else saveText(k, x.value.trim());
      }));
      const setAcc = (c) => { $$('[data-c]', el).forEach((x) => x.setAttribute('aria-pressed', x.dataset.c === c)); save({ 'theme.accent': c, coverColor: c }); };
      $$('[data-c]', el).forEach((b) => (b.onclick = () => setAcc(b.dataset.c)));
      $('[data-acc] input[type=color]', el).onchange = (e) => setAcc(e.target.value);
      $$('[data-seg]', el).forEach((g) => $$('button', g).forEach((b) => (b.onclick = () => {
        $$('button', g).forEach((x) => x.setAttribute('aria-pressed', x === b));
        const v = g.dataset.seg === 'cols' ? +b.dataset.v : b.dataset.v;
        save({ ['theme.' + g.dataset.seg]: v });
      })));
      $$('[data-show]', el).forEach((x) => (x.onchange = () => save({ ['theme.show.' + x.dataset.show]: x.checked })));
      $$('[data-vis] button', el).forEach((b) => (b.onclick = () => {
        $$('[data-vis] button', el).forEach((x) => x.setAttribute('aria-pressed', x === b));
        $('[data-vishelp]', el).textContent = VIS_HELP[b.dataset.v];
        save({ visibility: b.dataset.v });
      }));
      // omslag
      const bindCover = (l) => {
        $('[data-cover]', el).innerHTML = coverBox(l); hydrate(el);
        $('[data-coverup]', el).onclick = async () => {
          const file = await pickFile(); if (!file) return;
          try { const data = await compressImage(file, { max: 1400, maxBytes: 700000 }); const ref = await api.saveImage(data); await save({ cover: ref }); toast('Omslaget är uppdaterat'); } catch (e) { errorToast(e); }
        };
        $('[data-coverdel]', el)?.addEventListener('click', () => save({ cover: null }));
      };
      // live-data för medlemmar, tittare och följare
      unsubL = api.watchList(list.id, (l) => {
        if (!l) return;
        list = l; bindCover(l);
        const names = l.memberNames || {};
        $('[data-members]', el).innerHTML = (l.members || []).map((m) => `<div class="row">${avatarHtml(names[m] || '?', null, 34)}<span class="grow">${esc(names[m] || 'Medlem')}${m === l.owner ? ' <span class="muted small">(ägare)</span>' : ''}</span>${m !== l.owner && l.owner === api.uid() ? `<button class="btn sm ghost" data-rm="${m}">Ta bort</button>` : ''}</div>`).join('') +
          ((l.invited || []).length ? `<p class="small muted" style="margin:6px 0 0">${l.invited.length} inbjudan väntar på svar.</p>` : '');
        $$('[data-rm]', el).forEach((b) => (b.onclick = () => api.removeMember(l.id, b.dataset.rm).catch(errorToast)));
        $('[data-viewers]', el).innerHTML = l.visibility === 'private' ? `<div class="stack" style="gap:6px"><span class="label">${(l.viewers || []).length} har tillgång</span><button type="button" class="btn ghost" data-addviewer>${icon('plus', 17)} Ge någon tillgång med profilkod</button></div>` : '';
        $('[data-addviewer]', el)?.addEventListener('click', async () => {
          const c = await promptBox({ title: 'Ge tillgång', label: 'Personens profilkod', placeholder: 't.ex. K7PQ2M', ok: 'Lägg till', text: 'Profilkoden hittar personen under Profil i sin app.' });
          if (!c) return;
          try { const p = await api.inviteByCode(l, c, 'viewer'); toast(p.name + ' kan nu se listan'); } catch (e) { errorToast(e); }
        });
      });
      const watchF = () => {
        unsubF?.();
        let got = false;
        const t = setTimeout(() => {
          if (got || !el.isConnected) return;
          $('[data-followers]', el).innerHTML = `<p class="muted small" style="margin:0">Kunde inte hämta följarna just nu.</p><button type="button" class="btn sm ghost" data-retryf style="align-self:flex-start">${icon('refresh', 15)} Försök igen</button>`;
          $('[data-retryf]', el).onclick = () => { $('[data-followers]', el).innerHTML = '<p class="muted small">Laddar…</p>'; watchF(); };
        }, 8000);
        unsubF = api.watchFollowers(list.id, (f) => { got = true; clearTimeout(t); showF(f); });
      };
      const showF = (f) => {
        $('[data-followers]', el).innerHTML = f.length ? f.map((x) => `<div class="row">${avatarHtml(x.name, null, 34)}<span class="grow">${esc(x.name)}</span><button class="btn sm ghost" data-unf="${x.id}">Ta bort</button></div>`).join('') : '<p class="muted small" style="margin:0">Ingen följer listan än.</p>';
        $$('[data-unf]', el).forEach((b) => (b.onclick = async () => { if (await confirmBox({ title: 'Ta bort följare?', text: 'Personen kan fortfarande se listan om den har länken.', ok: 'Ta bort' })) api.removeFollower(list.id, b.dataset.unf).catch(errorToast); }));
      };
      watchF();
      $('[data-invite]', el).onclick = async () => {
        const c = await promptBox({ title: 'Bjud in', label: 'Personens profilkod', placeholder: 't.ex. K7PQ2M', ok: 'Bjud in', text: 'Personen får en inbjudan under Följer och kan sedan lägga till önskningar.' });
        if (!c) return;
        try { const p = await api.inviteByCode(list, c, 'member'); toast('Inbjudan skickad till ' + p.name); } catch (e) { errorToast(e); }
      };
      $('[data-reset]', el).onclick = async () => {
        if (!(await confirmBox({ title: 'Nollställ reservationer?', text: 'Alla reservationer på listan försvinner. Det går inte att ångra.', ok: 'Nollställ', danger: true }))) return;
        try { await api.resetReservations(list); toast('Reservationerna är nollställda'); } catch (e) { errorToast(e); }
      };
      $('[data-del]', el).onclick = async () => {
        if (!(await confirmBox({ title: 'Ta bort listan?', text: 'Den hamnar i papperskorgen i 30 dagar.', ok: 'Ta bort', danger: true }))) return;
        try { await api.deleteList(list.id); close(); toast('Listan ligger i papperskorgen', { action: 'Ångra', onAction: () => api.restoreList(list.id) }); go('#/'); } catch (e) { errorToast(e); }
      };
      bindCover(list);
    },
    onClose() { unsubF?.(); unsubL?.(); },
  });
}

function coverBox(l) {
  return `<div style="width:150px;height:84px;border-radius:14px;overflow:hidden;background:${esc(l.theme?.accent || l.coverColor || '#24453a')};display:grid;place-items:center">${l.cover ? imgTag(l.cover, { alt: 'Omslag', fit: 'cover' }).replace('<img ', '<img style="width:100%;height:100%;object-fit:cover" ') : '<img src="icons/ikon-A-mork-transparent.png" alt="" style="width:56px">'}</div>
    <div class="stack" style="gap:6px"><button type="button" class="btn sm" data-coverup>${icon('image', 16)} ${l.cover ? 'Byt bild' : 'Välj bild'}</button>${l.cover ? `<button type="button" class="btn sm ghost" data-coverdel>Ta bort bild</button>` : ''}</div>`;
}
