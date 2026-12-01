// Dela: kort länk, QR-kod, önskelapp som bild, PDF med klickbara länkar och utskrift.
import * as api from './api.js';
import qrcode from './vendor/qrcode.js';
import { $, $$, esc, icon, toast, errorToast, openSheet, imgTag, hydrate, fmtPrice, priceText, copyText, shareNative, fmtDate } from './ui.js';
import { genitive } from './state.js';

export function qrSvg(text, { dark = '#111', margin = 0 } = {}) {
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  const n = q.getModuleCount();
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + margin},${r + margin}h1v1h-1z`;
  const s = n + margin * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" shape-rendering="crispEdges" role="img" aria-label="QR-kod"><rect width="${s}" height="${s}" fill="#fff"/><path d="${d}" fill="${dark}"/></svg>`;
}
function qrCanvas(text, px = 600) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(), m = 4, cell = Math.floor(px / (n + m * 2));
  const c = document.createElement('canvas'); c.width = c.height = cell * (n + m * 2);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#111';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect((k + m) * cell, (r + m) * cell, cell, cell);
  return c;
}
const download = (url, name) => { const a = Object.assign(document.createElement('a'), { href: url, download: name }); document.body.appendChild(a); a.click(); a.remove(); };
const slug = (s) => String(s || 'lista').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function loadItems(list) {
  return new Promise((resolve) => {
    const off = api.watchItems(list.id, (items) => { setTimeout(() => off(), 0); resolve(items.filter((i) => !i.deletedAt && i.status === 'open').sort((a, b) => (a.order ?? 0) - (b.order ?? 0))); });
  });
}

// ── dela-ark för lista ──
export function openShareList(list) {
  let off = null;
  const url = api.shareUrl(list);
  const owner = (list.forOther || list.ownerName || '');
  const title = `${list.title} – ${genitive(owner.split(' ')[0])} ${api.isBuy(list) ? 'inköpslista' : 'önskelista'}`;
  const acc = list.theme?.accent || list.coverColor || '#24453a';
  openSheet({
    title: 'Dela listan',
    html: `
      <div class="preview-sms" aria-label="Så här ser länken ut i ett meddelande">
        <div class="pimg" style="background:${esc(acc)}">${list.cover ? imgTag(list.cover, { alt: '', fit: 'cover' }) : '<img class="pi" src="icons/ikon-A-mork-transparent.png" alt="">'}</div>
        <div class="ptxt"><b>${esc(title)}</b><span class="tiny muted">${esc(url.replace(/^https?:\/\//, ''))}</span></div>
      </div>
      <div class="row-btns" style="margin-top:16px">
        <button class="btn" data-copy>${icon('copy', 18)} Kopiera länk</button>
        <button class="btn primary" data-native>${icon('share', 18)} Dela…</button>
      </div>
      <p class="tiny muted center" style="margin:8px 0 0">”Dela…” öppnar telefonens delning: SMS, AirDrop, Messenger, mejl m.m.</p>
      <div class="section"><h3>QR-kod</h3><div class="qr-big">${qrSvg(url)}</div>
        <div class="row" style="justify-content:center"><button class="btn sm" data-qrdl>${icon('download', 16)} Spara QR-kod</button></div></div>
      <div class="section"><h3>Som önskelapp</h3>
        <p class="small muted" style="margin-top:0">Klassisk lista på en lapp, med QR-kod till listan.</p>
        <div class="share-grid">
          <button class="btn" data-img>${icon('image', 20)} Bild</button>
          <button class="btn" data-pdf>${icon('note', 20)} PDF med länkar</button>
          <button class="btn" data-print>${icon('print', 20)} Skriv ut</button>
          <button class="btn" data-text>${icon('rows', 20)} Som text</button>
        </div>
        <label class="switch" style="margin-top:8px"><span class="small">Ta med bilder på lappen</span><input type="checkbox" data-withimg checked></label>
      </div>`,
    // iPhone kräver att delning, utskrift och kopiering startar direkt när man trycker.
    // Därför hämtas listan och bilden förbereds redan när arket öppnas.
    onMount(el) {
      let items = null, img = null, imgJob = null, printReady = null;
      const withImg = () => $('[data-withimg]', el).checked;
      const prepare = () => {
        img = null;
        const opt = withImg();
        imgJob = (async () => {
          const canvas = await noteCanvas(list, items, { withImages: opt });
          const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
          if (opt === withImg()) img = blob;
          return blob;
        })();
        imgJob.catch(() => {});
        printReady = buildPrint(list, items, { withImages: opt }).catch(() => null);
      };
      off = api.watchItems(list.id, (all) => { items = openSorted(all); prepare(); });
      $('[data-withimg]', el).onchange = () => items && prepare();
      const need = async () => items || (items = await loadItems(list));

      $('[data-copy]', el).onclick = () => copyText(url, 'Länken är kopierad');
      $('[data-native]', el).onclick = () => shareNative({ title, text: `${title}`, url });
      $('[data-qrdl]', el).onclick = () => download(qrCanvas(url, 900).toDataURL('image/png'), `qr-${slug(list.title)}.png`);
      const fileName = `${api.isBuy(list) ? 'inkopslista' : 'onskelista'}-${slug(list.title)}.png`;
      $('[data-img]', el).onclick = (e) => {
        if (img) return shareImage(img, fileName, title);
        const b = e.currentTarget, label = b.innerHTML;
        b.disabled = true; b.innerHTML = `${icon('image', 20)} Förbereder…`;
        (imgJob || need().then(() => (prepare(), imgJob)))
          .then((blob) => showImage(blob, fileName, title)) // nytt tryck i förhandsvisningen ger iPhone tillåtelse att dela
          .catch(errorToast)
          .finally(() => { b.disabled = false; b.innerHTML = label; });
      };
      $('[data-pdf]', el).onclick = (e) => run(e, async () => exportPdf(list, await need(), { withImages: withImg() }));
      $('[data-print]', el).onclick = (e) => {
        // hemskärmsappar på iPhone kan inte skriva ut – där blir det en PDF som kan skrivas ut från delningsmenyn
        if (navigator.standalone) return run(e, async () => exportPdf(list, await need(), { withImages: withImg() }));
        if (printReady && $('#print-root').dataset.ready === '1') { window.print(); return; }
        run(e, async () => { await buildPrint(list, await need(), { withImages: withImg() }); window.print(); });
      };
      $('[data-text]', el).onclick = async () => {
        const txt = (its) => `${title}\n\n` + its.map((it) => `• ${it.title}${(it.fields || []).filter((f) => f.v).length ? ' (' + it.fields.filter((f) => f.v).map((f) => f.v).join(', ') + ')' : ''}${it.price != null ? ' – ' + priceText(it.price, it.currency) : ''}${it.links?.[0]?.url ? '\n  ' + it.links[0].url : ''}`).join('\n') + `\n\n${api.isBuy(list) ? 'Listan' : 'Reservera här'}: ${url}`;
        copyText(txt(items || (await need())), 'Listan är kopierad som text');
      };
    },
    onClose() { off?.(); },
  });
}
const openSorted = (all) => all.filter((i) => !i.deletedAt && i.status === 'open').sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
const touch = () => matchMedia('(pointer: coarse)').matches;
function shareImage(blob, name, title) {
  const file = new File([blob], name, { type: 'image/png' });
  if (touch() && navigator.canShare?.({ files: [file] })) {
    navigator.share({ files: [file], title }).catch((err) => { if (err.name !== 'AbortError') showImage(blob, name, title); });
    return;
  }
  if (touch()) return showImage(blob, name, title);
  download(URL.createObjectURL(blob), name);
}
function showImage(blob, name, title) {
  const src = URL.createObjectURL(blob);
  openSheet({
    title: 'Önskelapp',
    html: `<img src="${src}" alt="${esc(title)}" style="width:100%;border-radius:14px;border:1px solid var(--line2);display:block">
      <p class="small muted center" style="margin:10px 0">Håll fingret på bilden för att spara eller dela den.</p>
      <div class="row-btns"><button class="btn" data-dl>${icon('download', 18)} Ladda ner</button>${navigator.share ? `<button class="btn primary" data-sh>${icon('share', 18)} Dela…</button>` : ''}</div>`,
    onMount(el) {
      $('[data-dl]', el).onclick = () => download(src, name);
      $('[data-sh]', el)?.addEventListener('click', () => {
        const file = new File([blob], name, { type: 'image/png' });
        navigator.share(navigator.canShare?.({ files: [file] }) ? { files: [file], title } : { title, url: src }).catch((e) => { if (e.name !== 'AbortError') errorToast(e); });
      });
    },
    onClose() { setTimeout(() => URL.revokeObjectURL(src), 60000); },
  });
}
async function run(e, fn) {
  const b = e.currentTarget; b.disabled = true;
  try { await fn(); } catch (err) { errorToast(err); } finally { b.disabled = false; }
}

// ── dela profil ──
export function openShareProfile(p, code) {
  const url = api.profileUrl(code);
  openSheet({
    title: 'Dela din profil',
    html: `<p class="muted" style="margin-top:0">Med din profilkod kan andra hitta dina listor och följa dig. Utan koden går det inte att hitta dig.</p>
      <div class="code-big">${esc(code)}</div>
      <div class="qr-big">${qrSvg(url)}</div>
      <div class="row-btns"><button class="btn" data-copy>${icon('copy', 18)} Kopiera länk</button><button class="btn primary" data-native>${icon('share', 18)} Dela…</button></div>
      <div class="row" style="justify-content:center;margin-top:10px"><button class="btn sm ghost" data-qrdl>${icon('download', 16)} Spara QR-kod</button></div>`,
    onMount(el) {
      $('[data-copy]', el).onclick = () => copyText(url, 'Länken är kopierad');
      $('[data-native]', el).onclick = () => shareNative({ title: `${p.name} på Olles lista`, text: `Här är mina önskelistor – profilkod ${code}`, url });
      $('[data-qrdl]', el).onclick = () => download(qrCanvas(url, 900).toDataURL('image/png'), `profil-${code}.png`);
    },
  });
}

// ── bilder till canvas/PDF ──
async function loadImage(ref) {
  if (!ref) return null;
  let src = await api.resolveImg(ref);
  if (!src) return null;
  if (src.startsWith('http')) { if (!api.cfg.workerUrl) return null; src = api.proxied(src); }
  return new Promise((resolve) => {
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img); img.onerror = () => resolve(null);
    img.src = src;
    setTimeout(() => resolve(null), 8000);
  });
}
function fitDraw(g, img, x, y, w, h, cover = false) {
  const r = cover ? Math.max(w / img.width, h / img.height) : Math.min(w / img.width, h / img.height);
  const iw = img.width * r, ih = img.height * r;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); g.restore();
}

export async function noteCanvas(list, items, { withImages = true } = {}) {
  await Promise.all(['italic 80px "Instrument Serif"', '30px "Tinos"', 'italic 26px "Tinos"', '30px "Newsreader"'].map((f) => document.fonts?.load(f).catch(() => {})));
  const W = 1080, pad = 80, rowH = withImages ? 118 : 92;
  const H = 420 + items.length * rowH + 300;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#fbf8f2'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#1d1b18'; g.textAlign = 'center';
  g.font = 'italic 104px "Instrument Serif", "Times New Roman", serif';
  g.fillText(api.isBuy(list) ? 'Inköpslista' : 'Önskelista', W / 2, 190);
  g.font = '26px "Tinos", "Times New Roman", serif'; g.fillStyle = '#6a6257';
  const sub = `${list.title} · ${list.forOther || (list.ownerName || '').split(' ')[0]}`.toUpperCase();
  g.letterSpacing = '6px'; g.fillText(sub, W / 2, 250); g.letterSpacing = '0px';
  const acc = list.theme?.accent || '#24453a';
  g.strokeStyle = '#d6cebf'; g.lineWidth = 2; g.beginPath(); g.moveTo(pad, 300); g.lineTo(W / 2 - 24, 300); g.moveTo(W / 2 + 24, 300); g.lineTo(W - pad, 300); g.stroke();
  g.fillStyle = acc; g.save(); g.translate(W / 2, 300); g.rotate(Math.PI / 4); g.fillRect(-8, -8, 16, 16); g.restore();
  let y = 340;
  const imgs = withImages ? await Promise.all(items.map((it) => loadImage(it.image))) : [];
  g.textAlign = 'left';
  items.forEach((it, i) => {
    let x = pad;
    if (withImages) {
      g.save(); g.beginPath(); g.arc(pad + 42, y + rowH / 2, 42, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill(); g.clip();
      if (imgs[i]) fitDraw(g, imgs[i], pad + 6, y + rowH / 2 - 36, 72, 72, it.imgFit === 'cover');
      g.restore(); x = pad + 108;
    }
    const price = it.price != null ? fmtPrice(it.price, it.currency) : '';
    g.font = '34px "Tinos", "Times New Roman", serif'; g.fillStyle = '#1d1b18';
    const pw = g.measureText(price).width;
    let name = it.title; const maxW = W - pad - x - pw - 40;
    while (g.measureText(name).width > maxW && name.length > 3) name = name.slice(0, -2);
    if (name !== it.title) name = name.trimEnd() + '…';
    const ty = y + (withImages ? 52 : 44);
    g.fillText(name, x, ty);
    g.textAlign = 'right'; g.fillText(price, W - pad, ty); g.textAlign = 'left';
    const nw = g.measureText(name).width;
    g.setLineDash([2, 8]); g.strokeStyle = '#a89f90'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + nw + 14, ty - 6); g.lineTo(W - pad - pw - 14, ty - 6); g.stroke(); g.setLineDash([]);
    const vars = [(it.fields || []).filter((f) => f.v).map((f) => f.v).join(', '), it.starred ? '★ önskar mest' : it.low ? 'bonus' : '', it.links?.[0]?.store || ''].filter(Boolean).join(' · ');
    if (vars) { g.font = 'italic 25px "Tinos", "Times New Roman", serif'; g.fillStyle = '#6a6257'; g.fillText(vars, x, ty + 36); }
    g.strokeStyle = '#e2dbcd'; g.lineWidth = 1.5; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(pad, y + rowH); g.lineTo(W - pad, y + rowH); g.stroke(); g.setLineDash([]);
    y += rowH;
  });
  const q = qrCanvas(api.shareUrl(list), 220);
  g.drawImage(q, pad, y + 50, 190, 190);
  g.font = 'italic 30px "Tinos", "Times New Roman", serif'; g.fillStyle = '#4c463e';
  g.fillText('Skanna för bilder och länkar', pad + 220, y + 130);
  g.fillText('– och för att reservera.', pad + 220, y + 172);
  g.font = '22px "Tinos", serif'; g.fillStyle = '#9a9185'; g.fillText('Olles lista', pad + 220, y + 222);
  return c;
}

export async function exportPdf(list, items, { withImages = true } = {}) {
  const { jsPDF } = await import('./vendor/jspdf.js');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210, M = 18;
  doc.setFont('times', 'italic'); doc.setFontSize(40);
  doc.text('Önskelista', W / 2, 32, { align: 'center' });
  doc.setFont('times', 'normal'); doc.setFontSize(10); doc.setTextColor(110);
  doc.text(`${list.title} · ${list.forOther || list.ownerName || ''}${list.date ? ' · ' + fmtDate(list.date) : ''}`.toUpperCase(), W / 2, 41, { align: 'center', charSpace: 1 });
  doc.setDrawColor(200); doc.line(M, 47, W - M, 47);
  const imgs = withImages ? await Promise.all(items.map(async (it) => {
    const im = await loadImage(it.image); if (!im) return null;
    const c = document.createElement('canvas'); c.width = c.height = 200; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 200, 200); fitDraw(g, im, 10, 10, 180, 180, it.imgFit === 'cover');
    try { return c.toDataURL('image/jpeg', 0.85); } catch { return null; }
  })) : [];
  let y = 56;
  const rowH = withImages ? 24 : 17;
  items.forEach((it, i) => {
    if (y + rowH > 270) { doc.addPage(); y = 20; }
    let x = M;
    if (withImages) { if (imgs[i]) doc.addImage(imgs[i], 'JPEG', M, y - 1, 18, 18); x = M + 23; }
    doc.setTextColor(20); doc.setFont('times', 'normal'); doc.setFontSize(14);
    const price = it.price != null ? fmtPrice(it.price, it.currency).replace(/ | /g, ' ') : '';
    const title = doc.splitTextToSize(it.title, W - M - x - 30)[0];
    const url = it.links?.[0]?.url;
    if (url) doc.textWithLink(title, x, y + 5, { url }); else doc.text(title, x, y + 5);
    doc.text(price, W - M, y + 5, { align: 'right' });
    const vars = [(it.fields || []).filter((f) => f.v).map((f) => (f.k ? f.k + ': ' : '') + f.v).join(', '), it.starred ? 'önskar mest' : it.low ? 'bonus' : ''].filter(Boolean).join(' · ');
    doc.setFont('times', 'italic'); doc.setFontSize(10); doc.setTextColor(100);
    if (vars) doc.text(doc.splitTextToSize(vars, W - M - x)[0], x, y + 10.5);
    if (url) { doc.setTextColor(40, 70, 120); doc.setFont('times', 'normal'); doc.setFontSize(8.5); doc.textWithLink(doc.splitTextToSize(url.replace(/^https?:\/\/(www\.)?/, ''), W - M - x)[0], x, y + (vars ? 15 : 10.5), { url }); }
    doc.setDrawColor(215); doc.setLineDashPattern([1, 1.5], 0); doc.line(M, y + rowH - 3, W - M, y + rowH - 3); doc.setLineDashPattern([], 0);
    y += rowH;
  });
  if (y > 230) { doc.addPage(); y = 20; }
  const share = api.shareUrl(list);
  doc.addImage(qrCanvas(share, 400).toDataURL('image/png'), 'PNG', M, y + 8, 34, 34);
  doc.setFont('times', 'italic'); doc.setFontSize(12); doc.setTextColor(60);
  doc.text('Skanna för bilder och länkar – och för att reservera.', M + 40, y + 22);
  doc.setFont('times', 'normal'); doc.setFontSize(9); doc.setTextColor(40, 70, 120);
  doc.textWithLink(share.replace(/^https?:\/\//, ''), M + 40, y + 29, { url: share });
  doc.save(`onskelista-${slug(list.title)}.pdf`);
}

export async function printList(list, items, opts) {
  await buildPrint(list, items, opts);
  window.print();
}
export async function buildPrint(list, items, { withImages = true } = {}) {
  const root = document.getElementById('print-root');
  root.dataset.ready = '0';
  const srcs = withImages ? await Promise.all(items.map((it) => api.resolveImg(it.image).catch(() => null))) : [];
  root.innerHTML = `<div class="pnote"><h1>${api.isBuy(list) ? 'Inköpslista' : 'Önskelista'}</h1><div class="sub">${esc(list.title)} · ${esc(list.forOther || list.ownerName || '')}</div>
    ${items.map((it, i) => `<div class="pl">${withImages && srcs[i] ? `<img src="${esc(srcs[i])}" alt="" referrerpolicy="no-referrer">` : ''}<div class="m"><div class="n">${esc(it.title)}</div>
      <div class="v">${esc([(it.fields || []).filter((f) => f.v).map((f) => (f.k ? f.k + ': ' : '') + f.v).join(', '), it.starred ? 'önskar mest' : it.low ? 'bonus' : ''].filter(Boolean).join(' · '))}</div>
      ${it.links?.[0]?.url ? `<div class="u"><a href="${esc(it.links[0].url)}">${esc(it.links[0].url)}</a></div>` : ''}</div><div class="pr">${it.price != null ? fmtPrice(it.price, it.currency) : ''}</div></div>`).join('')}
    <div class="foot">${qrSvg(api.shareUrl(list))}<div><i>Skanna för bilder och länkar – och för att reservera.</i><br>${esc(api.shareUrl(list))}</div></div></div>`;
  await Promise.all([...root.querySelectorAll('img')].map((im) => (im.complete ? null : new Promise((r) => { im.onload = im.onerror = r; setTimeout(r, 6000); }))));
  root.dataset.ready = '1';
}
