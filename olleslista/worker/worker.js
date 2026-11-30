// ─────────────────────────────────────────────────────────────
//  Olles lista – Cloudflare Worker
//  Gör fyra saker som en statisk GitHub Pages-sida inte kan:
//   1. /api/fetch   läser en produktsida (namn, pris, bilder, färg/storlek)
//   2. /api/check   kollar om en länk fungerar / varan finns kvar / priset
//   3. /api/img     visar produktbilder som butiken annars blockerar
//      /api/import  försöker läsa en GoWish-lista
//   4. /l/KOD, /p/KOD  korta delningslänkar med bild och rubrik i SMS
//      /i/ID          bilder som ligger i Firestore (t.ex. listans omslag)
//
//  Fyll i de tre värdena nedan (eller som "Variables" i Cloudflare).
// ─────────────────────────────────────────────────────────────

const SETTINGS = {
  FIREBASE_PROJECT_ID: 'wishlist-5558c',
  FIREBASE_API_KEY: 'AIzaSyDNSv5NkUrXDFkH-Gynp5C_oiYkDs77xnc',
  APP_URL: 'https://stekbring.github.io/olleslista/',
  ALLOWED_ORIGINS: ['https://stekbring.github.io', 'http://localhost:8765', 'http://127.0.0.1:8765'],
};

const WORKER_VERSION = 5; // höjs när appen behöver en ny worker
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const PAGE_HEADERS = {
  'user-agent': UA,
  accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'accept-language': 'sv-SE,sv;q=0.9,en;q=0.8',
  'cache-control': 'no-cache',
};

export default {
  async fetch(request, env = {}, ctx = {}) {
    const cfg = {
      projectId: env.FIREBASE_PROJECT_ID || SETTINGS.FIREBASE_PROJECT_ID,
      apiKey: env.FIREBASE_API_KEY || SETTINGS.FIREBASE_API_KEY,
      appUrl: (env.APP_URL || SETTINGS.APP_URL).replace(/\/?$/, '/'),
      origins: (env.ALLOWED_ORIGINS ? String(env.ALLOWED_ORIGINS).split(',').map((s) => s.trim()) : SETTINGS.ALLOWED_ORIGINS),
    };
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    try {
      if (request.method === 'OPTIONS') return cors(new Response(null, { status: 204 }), request, cfg);
      if (path.startsWith('/api/')) {
        if (path === '/api/version') return cors(json({ v: WORKER_VERSION, ai: !!(env.AI_PROVIDER && env.AI_API_KEY) }), request, cfg);
        if (path === '/api/img') return await imgProxy(url.searchParams.get('u'), request, cfg);
        const origin = request.headers.get('origin');
        if (origin && !cfg.origins.includes(origin)) return json({ error: 'Otillåten adress' }, 403);
        let out;
        if (path === '/api/vision') {
          // kostar pengar: bara från appens egna adresser och bara POST
          if (request.method !== 'POST' || !cfg.origins.includes(origin)) return cors(json({ error: 'Otillåten' }, 403), request, cfg);
          out = await apiVision(request, env);
        }
        else if (path === '/api/fetch') out = await apiFetch(url.searchParams.get('url'));
        else if (path === '/api/check') out = await apiCheck(url.searchParams.get('url'));
        else if (path === '/api/import') out = await apiImport(url.searchParams.get('url'));
        else return cors(json({ error: 'Finns inte' }, 404), request, cfg);
        return cors(json({ ...out, v: WORKER_VERSION }), request, cfg);
      }
      let m;
      if ((m = path.match(/^\/i\/([A-Za-z0-9_-]+)$/))) return await firestoreImage(m[1], cfg, ctx);
      if ((m = path.match(/^\/l\/([A-Za-z0-9]+)$/))) return await listPage(m[1].toUpperCase(), url, cfg);
      if ((m = path.match(/^\/p\/([A-Za-z0-9]+)$/))) return await profilePage(m[1].toUpperCase(), url, cfg);
      if ((m = path.match(/^\/s\/([A-Za-z0-9]+)$/))) return sharePage({ title: 'Secret Santa på Olles lista', desc: 'Du är inbjuden att vara med och dra namn.', image: cfg.appUrl + 'img/og-default.png', target: cfg.appUrl + '#/santa/join/' + m[1].toUpperCase(), self: url.href });
      if (path === '/') return Response.redirect(cfg.appUrl, 302);
      return new Response('Finns inte', { status: 404 });
    } catch (e) {
      const body = { error: e.message || 'Fel' };
      return path.startsWith('/api/') ? cors(json(body, 502), request, cfg) : new Response('Något gick fel: ' + body.error, { status: 500 });
    }
  },
};

// ── hjälp ──
function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}
function cors(res, request, cfg) {
  const origin = request.headers.get('origin');
  const h = new Headers(res.headers);
  h.set('access-control-allow-origin', origin && cfg.origins.includes(origin) ? origin : '*');
  h.set('access-control-allow-methods', 'GET, POST, OPTIONS');
  h.set('access-control-allow-headers', 'content-type, accept');
  h.set('vary', 'origin');
  return new Response(res.body, { status: res.status, headers: h });
}
function safeUrl(raw) {
  let u;
  try { u = new URL(String(raw || '').trim()); } catch { throw new Error('Ogiltig länk'); }
  if (!/^https?:$/.test(u.protocol)) throw new Error('Bara http- och https-länkar');
  if (/^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.|\[?::1)/.test(u.hostname) || u.hostname.endsWith('.local') || u.hostname.endsWith('.internal')) throw new Error('Otillåten adress');
  return u;
}
async function readText(res, max = 3_000_000) {
  const reader = res.body?.getReader?.();
  if (!reader) return (await res.text()).slice(0, max);
  const dec = new TextDecoder();
  let out = '', size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length; out += dec.decode(value, { stream: true });
    if (size > max) { try { reader.cancel(); } catch {} break; }
  }
  return out;
}
async function getPage(u) {
  const res = await fetch(u.href, { headers: PAGE_HEADERS, redirect: 'follow', cf: { cacheTtl: 300, cacheEverything: true } });
  const ct = res.headers.get('content-type') || '';
  const html = /html|xml|text/i.test(ct) || !ct ? await readText(res) : '';
  return { res, html, finalUrl: res.url || u.href };
}
const decodeEntities = (s) => String(s || '')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, n) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }[n]));
const clean = (s) => decodeEntities(String(s ?? '')).replace(/\s+/g, ' ').trim();
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const abs = (src, base) => { if (!src) return null; try { return new URL(String(src).trim().replace(/^\/\//, 'https://'), base).href; } catch { return null; } };

export function parsePrice(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return isFinite(v) ? v : null;
  let t = String(v).replace(/[^\d.,-]/g, '');
  if (!t) return null;
  if (t.includes(',') && t.includes('.')) t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (t.includes(',')) t = /,\d{1,2}$/.test(t) ? t.replace(',', '.') : t.replace(/,/g, '');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = parseFloat(t);
  return isFinite(n) ? Math.round(n * 100) / 100 : null;
}
const availOf = (s) => { s = String(s || ''); if (/OutOfStock|SoldOut|Discontinued|out[_ ]of[_ ]stock|slutsåld/i.test(s)) return 'out_of_stock'; if (/InStock|LimitedAvailability|PreOrder|BackOrder|OnlineOnly|in[_ ]stock/i.test(s)) return 'in_stock'; return null; };

const NAMES = { color: 'Färg', colour: 'Färg', farg: 'Färg', 'färg': 'Färg', farve: 'Färg', size: 'Storlek', storlek: 'Storlek', 'størrelse': 'Storlek', material: 'Material', style: 'Stil', model: 'Modell', modell: 'Modell', length: 'Längd', 'längd': 'Längd', width: 'Bredd', volume: 'Volym', capacity: 'Volym', flavor: 'Smak', flavour: 'Smak', scent: 'Doft', pattern: 'Mönster', fit: 'Passform' };
const optName = (n) => NAMES[String(n || '').toLowerCase().trim()] || (String(n || '').trim().replace(/^./, (c) => c.toUpperCase()));
const pretty = (v) => { const s = clean(decodeURIComponent(String(v).replace(/\+/g, ' '))).replace(/[_-]+/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); };

// ── produktläsning ──
function metaMap(html) {
  const map = {};
  for (const m of html.matchAll(/<meta\s+[^>]*>/gi)) {
    const tag = m[0];
    const key = (tag.match(/(?:property|name|itemprop)\s*=\s*["']([^"']+)["']/i) || [])[1];
    const val = (tag.match(/content\s*=\s*"([^"]*)"/i) || tag.match(/content\s*=\s*'([^']*)'/i) || [])[1];
    if (key && val != null && !(key.toLowerCase() in map)) map[key.toLowerCase()] = decodeEntities(val);
  }
  return map;
}
function ldNodes(html) {
  const out = [];
  const walk = (x, depth = 0) => {
    if (!x || depth > 8) return;
    if (Array.isArray(x)) return x.forEach((y) => walk(y, depth + 1));
    if (typeof x !== 'object') return;
    out.push(x);
    if (x['@graph']) walk(x['@graph'], depth + 1);
    if (x.mainEntity) walk(x.mainEntity, depth + 1);
    if (x.itemListElement) walk(x.itemListElement, depth + 1);
    if (x.item && typeof x.item === 'object') walk(x.item, depth + 1);
  };
  for (const m of html.matchAll(/<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let t = m[1].trim().replace(/^<!--/, '').replace(/-->$/, '').replace(/^\/\*\s*<!\[CDATA\[\s*\*\//, '').replace(/\/\*\s*\]\]>\s*\*\/$/, '').trim();
    try { walk(JSON.parse(t)); } catch { try { walk(JSON.parse(t.replace(/[\u0000-\u001f]+/g, ' '))); } catch {} }
  }
  return out;
}
const isType = (n, t) => [].concat(n?.['@type'] || []).some((s) => String(s).toLowerCase().replace(/^.*[/:#]/, '') === t.toLowerCase());
const imgList = (img, base) => [].concat(img || []).map((i) => abs(typeof i === 'string' ? i : i?.url || i?.contentUrl || i?.['@id'], base)).filter(Boolean);
const textOf = (v) => (v == null ? '' : typeof v === 'string' || typeof v === 'number' ? clean(v) : clean(v.name || v.value || v['@value'] || ''));
function offerOf(o) {
  const list = [].concat(o || []).flatMap((x) => (x && x.offers ? [].concat(x.offers) : [x])).filter(Boolean);
  const first = list.find((x) => x.price != null || x.lowPrice != null || x.priceSpecification) || list[0] || {};
  const top = Array.isArray(o) ? o[0] || {} : o || {};
  const spec = [].concat(first.priceSpecification || [])[0] || {};
  return {
    price: parsePrice(first.price ?? first.lowPrice ?? top.lowPrice ?? spec.price),
    currency: first.priceCurrency || top.priceCurrency || spec.priceCurrency || null,
    availability: availOf(first.availability || top.availability),
    url: first.url || null,
  };
}
function sameUrl(a, b) {
  try {
    const x = new URL(a), y = new URL(b);
    return x.hostname.replace(/^www\./, '') === y.hostname.replace(/^www\./, '') && x.pathname.replace(/\/$/, '') === y.pathname.replace(/\/$/, '') && (!x.search || !y.search || x.search === y.search);
  } catch { return false; }
}

export function parseProduct(html, pageUrl) {
  const base = pageUrl;
  const u = new URL(pageUrl);
  const meta = metaMap(html);
  const nodes = ldNodes(html);
  const products = nodes.filter((n) => isType(n, 'Product') || isType(n, 'ProductGroup') || isType(n, 'IndividualProduct'));
  const group = products.find((n) => isType(n, 'ProductGroup') || (Array.isArray(n.hasVariant) && n.hasVariant.length));
  let main = group || products.find((n) => n.offers) || products[0] || null;

  const out = { url: pageUrl, store: host(pageUrl), title: '', brand: '', images: [], image: null, price: null, currency: null, availability: null, options: [], sku: null };
  const opts = {}; // namn → {values:Set, selected}
  const addOpt = (name, value, selected) => {
    const v = textOf(value); if (!v) return;
    const key = optName(name);
    const o = (opts[key] ||= { values: new Set(), selected: null });
    o.values.add(v);
    if (selected) o.selected = v;
  };

  if (main) {
    out.title = textOf(main.name);
    out.brand = textOf(main.brand);
    out.images.push(...imgList(main.image, base));
    const of = offerOf(main.offers);
    Object.assign(out, { price: of.price, currency: of.currency, availability: of.availability });
    out.sku = main.sku || null;
    const variants = group ? [].concat(group.hasVariant || []) : products.filter((p) => p !== main && textOf(p.name) && (p.color || p.size));
    const params = u.searchParams;
    const want = [params.get('variant'), params.get('sku'), params.get('articleCode'), params.get('article'), params.get('v'), params.get('pid')].filter(Boolean).map(String);
    let sel = null;
    for (const v of variants) {
      const vof = offerOf(v.offers);
      const hit = (v.url && sameUrl(abs(v.url, base), pageUrl)) || (vof.url && sameUrl(abs(vof.url, base), pageUrl)) || (v.sku && (want.includes(String(v.sku)) || u.pathname.includes(String(v.sku)))) || (v.productID && want.includes(String(v.productID))) || (v['@id'] && want.some((w) => String(v['@id']).endsWith(w)));
      if (hit && !sel) sel = v;
    }
    const varies = [].concat(group?.variesBy || []).map((s) => String(s).replace(/^.*[/:#]/, '').toLowerCase());
    for (const v of variants) {
      const isSel = v === sel;
      if (v.color || varies.includes('color')) addOpt('color', v.color, isSel);
      if (v.size || varies.includes('size')) addOpt('size', v.size, isSel);
      if (v.material && varies.includes('material')) addOpt('material', v.material, isSel);
      for (const ap of [].concat(v.additionalProperty || [])) if (ap?.name && ap?.value) addOpt(ap.name, ap.value, isSel);
    }
    if (sel) {
      const of2 = offerOf(sel.offers);
      if (of2.price != null) { out.price = of2.price; out.currency = of2.currency || out.currency; }
      out.availability = of2.availability || out.availability;
      const si = imgList(sel.image, base); if (si.length) out.images.unshift(...si);
      out.sku = sel.sku || out.sku;
      if (!group && sel.name) out.title = textOf(sel.name);
    }
    if (!group) { // en enskild variant-sida: färg/storlek på produkten är det valda
      if (main.color) addOpt('color', main.color, true);
      if (main.size) addOpt('size', main.size, true);
    }
  }

  // Open Graph / meta som reserv
  out.title ||= clean(meta['og:title'] || meta['twitter:title'] || (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
  const site = clean(meta['og:site_name'] || '');
  if (site && out.title.length > site.length + 3) out.title = out.title.replace(new RegExp(`\\s*[|–—-]\\s*${site.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i'), '');
  out.title = out.title.replace(/\s*\|\s*[^|]{2,40}$/, (m) => (out.title.length > 30 ? '' : m));
  for (const k of ['og:image:secure_url', 'og:image', 'og:image:url', 'twitter:image', 'twitter:image:src', 'image']) if (meta[k]) out.images.push(abs(meta[k], base));
  if (out.price == null) out.price = parsePrice(meta['product:price:amount'] || meta['og:price:amount'] || meta['product:sale_price:amount'] || meta.price || itemprop(html, 'price'));
  out.currency ||= meta['product:price:currency'] || meta['og:price:currency'] || meta.pricecurrency || itemprop(html, 'priceCurrency') || null;
  out.availability ||= availOf(meta['product:availability'] || meta['og:availability'] || itemprop(html, 'availability'));
  if (!opts['Färg'] && (meta['product:color'] || itemprop(html, 'color'))) addOpt('color', meta['product:color'] || itemprop(html, 'color'), true);

  // färg/storlek i länken (t.ex. ?color=svart&size=M)
  for (const [k, v] of u.searchParams) {
    const key = k.toLowerCase();
    if (['color', 'colour', 'farg', 'färg', 'size', 'storlek', 'material'].includes(key) && v && !/^\d{6,}$/.test(v)) {
      const name = optName(key);
      const o = opts[name];
      if (o) { const match = [...o.values].find((x) => x.toLowerCase() === pretty(v).toLowerCase()); o.selected ||= match || pretty(v); if (!match) o.values.add(pretty(v)); }
      else addOpt(key, pretty(v), true);
    }
  }

  out.images = [...new Set(out.images.filter((x) => x && !/^data:/.test(x) && !/\.svg(\?|$)/i.test(x)))].slice(0, 10);
  out.image = out.images[0] || null;
  out.currency = out.currency ? String(out.currency).toUpperCase().slice(0, 3) : (/\.se$/.test(out.store) && out.price != null ? 'SEK' : out.currency);
  out.options = Object.entries(opts).map(([name, o]) => ({ name, values: [...o.values].slice(0, 60), selected: o.selected }));
  return out;
}
function itemprop(html, prop) {
  const m = html.match(new RegExp(`itemprop\\s*=\\s*["']${prop}["'][^>]*?(?:content|value)\\s*=\\s*["']([^"']+)["']`, 'i')) || html.match(new RegExp(`(?:content|value)\\s*=\\s*["']([^"']+)["'][^>]*?itemprop\\s*=\\s*["']${prop}["']`, 'i'));
  if (m) return decodeEntities(m[1]);
  const m2 = html.match(new RegExp(`itemprop\\s*=\\s*["']${prop}["'][^>]*>([^<]{1,60})<`, 'i'));
  return m2 ? clean(m2[1]) : null;
}

// Shopify: /products/<handle>.js ger alla varianter med alternativ
async function shopify(u, html, out) {
  if (!/\/products\/[^/?#]+/.test(u.pathname) || !/shopify/i.test(html)) return out;
  const handle = u.pathname.match(/\/products\/([^/?#]+)/)[1].replace(/\.(js|json)$/, '');
  const prefix = u.pathname.split('/products/')[0];
  try {
    const r = await fetch(`${u.origin}${prefix}/products/${handle}.js`, { headers: { ...PAGE_HEADERS, accept: 'application/json' } });
    if (!r.ok) return out;
    const p = await r.json();
    const names = (p.options || []).map((o) => (typeof o === 'string' ? o : o.name));
    const variants = p.variants || [];
    const vid = u.searchParams.get('variant');
    const sel = variants.find((v) => String(v.id) === vid) || (variants.length === 1 ? variants[0] : null);
    const options = names.map((n, i) => ({ name: optName(n), values: [...new Set(variants.map((v) => v[`option${i + 1}`]).filter(Boolean))], selected: sel ? sel[`option${i + 1}`] : null }))
      .filter((o) => !(o.values.length === 1 && /default title/i.test(o.values[0])));
    const cents = (x) => (x == null ? null : typeof x === 'number' ? x / 100 : parsePrice(x));
    out.title = clean(p.title) || out.title;
    out.price = sel ? cents(sel.price) : cents(p.price) ?? out.price;
    out.availability = sel ? (sel.available ? 'in_stock' : 'out_of_stock') : (p.available === false ? 'out_of_stock' : out.availability);
    const imgs = [sel?.featured_image?.src, ...(p.images || [])].filter(Boolean).map((s) => abs(s, u.href));
    out.images = [...new Set([...imgs, ...out.images])].slice(0, 10); out.image = out.images[0] || out.image;
    if (options.length) out.options = options;
    out.platform = 'shopify';
  } catch {}
  return out;
}

// GoWish: en enskild önskning har namn, bild och "899 SEK hos butik.se" i sidans metadata.
// En hel lista har inga önskningar i HTML:en (de laddas av GoWish egen sajt), så den känns igen och skickas vidare.
const isGowish = (h) => /(^|\.)(gowish|onskeskyen)\./i.test(h || '');
function gowishWish(html, finalUrl, u) {
  const meta = metaMap(html);
  const where = meta['og:url'] || finalUrl;
  if (!/\/wish\/[A-Za-z0-9_-]+/.test(where) && !/\/wish\/[A-Za-z0-9_-]+/.test(finalUrl)) throw new Error('GOWISH_LIST');
  const title = clean(meta['og:title'] || '').replace(/^[^:]{0,80}(önskelista|ønskeliste|ønskeseddel|wish ?list|wunschliste)[^:]*:\s*/i, '');
  const desc = clean(meta['og:description'] || '');
  const m = desc.match(/^([\d\s.,]+)\s*([A-Z]{3})\b(?:\s+\S+\s+([a-z0-9.-]+\.[a-z]{2,}))?/i);
  const img = meta['og:image'] ? abs(meta['og:image'], finalUrl) : null;
  if (!title) throw new Error('Hittade ingen produkt på sidan');
  return { ok: true, status: 200, url: u.href, store: m?.[3] || 'gowish.com', title, brand: '', images: img ? [img] : [], image: img, price: m ? parsePrice(m[1]) : null, currency: m ? m[2].toUpperCase() : null, availability: null, options: [], sku: null, source: 'gowish' };
}

async function apiFetch(raw) {
  const u = safeUrl(raw);
  if (isGowish(u.hostname) && /\/wishlists\/[^/]+\/?$/.test(u.pathname)) throw new Error('GOWISH_LIST');
  const { res, html, finalUrl } = await getPage(u);
  if (!html) throw new Error(`Sidan svarade inte (${res.status})`);
  if (isGowish(u.hostname) || isGowish(host(finalUrl))) return gowishWish(html, finalUrl, u);
  let out = parseProduct(html, finalUrl);
  out = await shopify(new URL(finalUrl), html, out);
  if (!out.title) throw new Error('Hittade ingen produkt på sidan');
  out.ok = true;
  out.status = res.status;
  out.url = u.href; // behåll länken man klistrade in (med färg/storlek i)
  return out;
}

async function apiCheck(raw) {
  const u = safeUrl(raw);
  let res, html = '';
  try { ({ res, html } = await getPage(u)); } catch { return { ok: false, status: 0 }; }
  if (res.status === 404 || res.status === 410) return { ok: false, status: res.status };
  if (res.status >= 400) return { ok: true, blocked: true, status: res.status }; // butiken blockerar – vi vet inte
  let p = html ? parseProduct(html, res.url || u.href) : {};
  if (html) p = await shopify(new URL(res.url || u.href), html, p);
  return { ok: true, status: res.status, price: p.price ?? null, currency: p.currency || null, availability: p.availability || null };
}

// GoWish: sidan innehåller inga önskningar – de hämtas från GoWish GraphQL-API
// (samma anrop som gowish.com själv gör, fungerar utan inloggning för delade listor)
const GOWISH_Q = `query($id: ID!, $input: PaginationInput) { wishlist(id: $id) { id title wishes(input: $input) { totalCount nextCursor data { id title price currency quantity description photos url } } } }`;
async function gowishImport(u, html, finalUrl) {
  const pick = (x) => (String(x || '').match(/\/wishlists?\/([A-Za-z0-9_-]{6,})/) || [])[1];
  const id = pick(finalUrl) || pick(u.href) || pick(metaMap(html || '')['og:url']) || pick(html);
  if (!id) throw new Error('Hittade ingen GoWish-lista bakom länken');
  const items = [];
  let cursor = 0, title = '';
  for (let page = 0; page < 20 && cursor != null && items.length < 300; page++) {
    const r = await fetch('https://api.gowish.com/graphql', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json', 'user-agent': UA, origin: 'https://gowish.com', referer: 'https://gowish.com/' },
      body: JSON.stringify({ query: GOWISH_Q, variables: { id, input: { cursor, limit: 24 } } }),
    });
    if (!r.ok) { if (items.length) break; throw new Error(`GoWish svarade ${r.status}`); }
    const body = await r.json().catch(() => null);
    const wl = body?.data?.wishlist;
    if (!wl) { if (items.length) break; throw new Error(body?.errors?.[0]?.message ? 'GoWish: ' + body.errors[0].message : 'Listan är privat eller finns inte'); }
    title ||= clean(wl.title);
    for (const w of wl.wishes?.data || []) {
      const t = clean(w.title);
      if (!t) continue;
      items.push({
        title: t.slice(0, 200),
        url: /^https?:/.test(w.url || '') ? w.url : null,
        image: (w.photos || []).find((x) => /^https?:/.test(x)) || null,
        price: parsePrice(w.price),
        currency: w.currency ? String(w.currency).toUpperCase().slice(0, 3) : null,
        qty: Math.max(1, Math.min(99, +w.quantity || 1)),
        note: clean(w.description || '').slice(0, 300),
      });
    }
    // sista sidan svarar med nextCursor 0, så sluta när den inte går framåt
    const next = Number(wl.wishes?.nextCursor);
    const total = Number(wl.wishes?.totalCount) || 0;
    cursor = Number.isFinite(next) && next > cursor && (!total || items.length < total) ? next : null;
  }
  if (!items.length) throw new Error('Listan är tom');
  return { items, title, source: 'gowish' };
}

// ── Amazon: önskelistan finns i sidans HTML (listvyn), resten hämtas sida för sida med "showMoreUrl" ──
const isAmazon = (h) => /(^|\.)amazon\.(se|com|co\.uk|de|fr|it|es|nl|pl|com\.be|ca|com\.au)$/i.test(h || '');
const AMZ_CUR = { se: 'SEK', de: 'EUR', fr: 'EUR', it: 'EUR', es: 'EUR', nl: 'EUR', 'com.be': 'EUR', 'co.uk': 'GBP', com: 'USD', pl: 'PLN', ca: 'CAD', 'com.au': 'AUD' };
const amazonListId = (u) => (u.pathname.match(/\/(?:hz\/)?wishlist\/(?:ls|genericItemsPage)\/([A-Z0-9]{8,16})/i) || [])[1] || (u.pathname.includes('wishlist') ? u.searchParams.get('lid') : null);
const pick = (s, re) => decodeEntities((s.match(re) || [])[1] || '');
export function parseAmazonItems(html, origin) {
  const items = [];
  for (const part of html.split(/<li\b(?=[^>]*\bdata-itemid=)/i).slice(1)) {
    const li = part.slice(0, 60000);
    const asin = pick(li, /ASIN:([A-Z0-9]{10})/) || pick(li, /data-csa-c-item-id="([A-Z0-9]{10})"/) || pick(li, /\/dp\/([A-Z0-9]{10})/);
    const title = clean(pick(li, /id="itemName_[^"]*"[^>]*\btitle="([^"]+)"/i) || pick(li, /\btitle="([^"]+)"[^>]*id="itemName_/i) || pick(li, /id="itemName_[^"]*"[^>]*>([^<]+)</i) || pick(li, /<img[^>]*\balt="([^"]+)"/i));
    if (!title) continue;
    const href = pick(li, /href="(\/dp\/[^"]+)"/i);
    let url = asin ? `${origin}/dp/${asin}` : null;
    if (href) { try { const x = new URL(href, origin); x.searchParams.delete('ref_'); url = x.href; } catch {} }
    const dp = pick(li, /data-price="([^"]+)"/i);
    const price = /^\d+(\.\d+)?$/.test(dp) && +dp > 0 ? +dp : parsePrice(clean(pick(li, /class="a-offscreen">([^<]+)</i)));
    let image = pick(li, /<img[^>]*\bsrc="(https:\/\/[^"]*media-amazon\.com\/images\/I\/[^"]+)"/i) || null;
    if (image) image = image.replace(/\._[^/]*_\.(jpe?g|png|webp)$/i, '._SL500_.$1');
    const qty = parseInt(clean(pick(li, /id="itemRequested_[^"]*"[^>]*>([^<]*)</i)), 10) || 1;
    const note = clean(pick(li, /id="itemComment_[^"]*"[^>]*>([^<]*)</i)).slice(0, 300);
    items.push({ title: title.slice(0, 200), url, image, price: price ?? null, qty: Math.max(1, Math.min(99, qty)), note, asin: asin || null });
  }
  return items;
}
async function amazonImport(u) {
  const id = amazonListId(u);
  if (!id) throw new Error('Länken är inte en Amazon-önskelista');
  const origin = u.origin.replace('://amazon.', '://www.amazon.');
  const listUrl = `${origin}/hz/wishlist/ls/${id}`;
  const currency = AMZ_CUR[u.hostname.replace(/^www\./, '').replace(/^amazon\./, '')] || null;
  let r = await fetch(`${listUrl}?viewType=list`, { headers: PAGE_HEADERS, redirect: 'follow' });
  if (!r.ok) throw new Error(`Amazon svarade ${r.status}`);
  let html = await readText(r);
  if (!/data-itemid=/i.test(html)) {
    if (/captcha|robot|api-services-support@amazon/i.test(html)) throw new Error('Amazon blockerade läsningen');
    if (/id="endOfListMarker"|no-items-section|g-no-items/i.test(html)) throw new Error('Listan är tom');
    throw new Error('Listan är privat eller finns inte');
  }
  const title = clean(pick(html, /id="profile-list-name"[^>]*>([^<]+)</i)) || 'Amazon-önskelista';
  const items = [], seen = new Set();
  for (let page = 0; page < 30; page++) {
    for (const it of parseAmazonItems(html, origin)) {
      const k = it.asin || it.url || it.title;
      if (!seen.has(k)) { seen.add(k); items.push({ ...it, currency }); }
    }
    if (/id="endOfListMarker"/i.test(html) || items.length >= 300) break;
    const more = pick(html, /name="showMoreUrl"[^>]*\bvalue="([^"]+)"/i) || pick(html, /value="([^"]+)"[^>]*name="showMoreUrl"/i);
    if (!more || !/paginationToken=[^&]+/.test(more)) break;
    r = await fetch(new URL(more, origin).href, { headers: PAGE_HEADERS });
    if (!r.ok) break;
    html = await readText(r);
  }
  return { items, title, source: 'amazon', listUrl, store: host(listUrl) };
}

// GoWish m.fl.: leta efter önskningar i sidans inbäddade data
async function apiImport(raw) {
  let u = safeUrl(raw);
  // korta Amazon-länkar (amzn.eu/…, a.co/…) leder vidare till listan
  if (/^(amzn\.(eu|to|com)|a\.co)$/i.test(u.hostname)) { try { const r = await fetch(u.href, { headers: PAGE_HEADERS, redirect: 'follow' }); u = safeUrl(r.url); } catch {} }
  if (isAmazon(u.hostname)) return amazonImport(u);
  let page = null;
  try { page = await getPage(u); } catch {}
  const html = page?.html || '';
  const finalUrl = page?.finalUrl || u.href;
  if (/(^|\.)(gowish|onskeskyen|ønskeskyen)\./i.test(u.hostname) || /(^|\.)(gowish|onskeskyen)\./i.test(host(finalUrl))) {
    const g = await gowishImport(u, html, finalUrl);
    return { ...g, title: clean((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '') || g.title };
  }
  if (!html) throw new Error('Sidan gick inte att läsa');
  const items = [];
  const seen = new Set();
  const add = (o) => {
    const title = clean(o.title || o.name || o.productName || o.wishTitle || '');
    const link = o.url || o.link || o.productUrl || o.product_url || o.externalUrl || o.external_url || o.affiliateUrl || o.originalUrl || o.buyUrl;
    if (!title || title.length > 200) return;
    const url = typeof link === 'string' && /^https?:/.test(link) ? link : null;
    const key = (url || '') + '|' + title;
    if (seen.has(key)) return; seen.add(key);
    const img = o.image || o.imageUrl || o.image_url || o.picture || o.thumbnail || o.img || o.images?.[0];
    items.push({ title, url, image: abs(typeof img === 'string' ? img : img?.url || img?.src, finalUrl), price: parsePrice(o.price?.amount ?? o.price?.value ?? o.price ?? o.priceValue), note: clean(o.description || o.comment || o.note || '').slice(0, 300) });
  };
  const walk = (x, depth = 0) => {
    if (!x || depth > 14 || items.length > 400) return;
    if (Array.isArray(x)) { x.forEach((y) => walk(y, depth + 1)); return; }
    if (typeof x !== 'object') return;
    const hasTitle = typeof (x.title || x.name || x.productName) === 'string';
    const hasLink = ['url', 'link', 'productUrl', 'product_url', 'externalUrl', 'external_url', 'affiliateUrl', 'originalUrl', 'buyUrl'].some((k) => typeof x[k] === 'string' && /^https?:/.test(x[k]) && !x[k].includes(u.hostname));
    const hasImg = ['image', 'imageUrl', 'image_url', 'picture', 'thumbnail'].some((k) => x[k]);
    if (hasTitle && (hasLink || (hasImg && ('price' in x || 'wishId' in x || 'reserved' in x)))) add(x);
    for (const v of Object.values(x)) if (v && typeof v === 'object') walk(v, depth + 1);
  };
  for (const m of html.matchAll(/<script[^>]*(?:type\s*=\s*["']application\/json["']|id\s*=\s*["']__NEXT_DATA__["'])[^>]*>([\s\S]*?)<\/script>/gi)) { try { walk(JSON.parse(m[1])); } catch {} }
  for (const m of html.matchAll(/self\.__next_f\.push\(\[\d+,\s*"([\s\S]*?)"\]\)/g)) {
    try { const s = JSON.parse('"' + m[1] + '"'); for (const j of s.matchAll(/\{[^{}]*"(?:title|name)"[^{}]*\}/g)) { try { walk(JSON.parse(j[0])); } catch {} } } catch {}
  }
  for (const n of ldNodes(html)) if (isType(n, 'Product') || isType(n, 'ListItem')) add({ title: n.name || n.item?.name, url: n.url || n.item?.url, image: n.image || n.item?.image, price: offerOf(n.offers).price });
  return { items: items.slice(0, 300), title: clean((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '') };
}

// ── AI läser en skärmdump av en kundvagn ──
// Ställs in i Cloudflare (Settings → Variables and Secrets):
//   AI_PROVIDER = anthropic eller openai, AI_API_KEY = nyckeln (som Secret), AI_MODEL = valfri modell
const VISION_PROMPT = 'Det här är en skärmdump av en kundvagn i en webbutik. Svara ENDAST med JSON på formen {"store":"butikens namn eller domän om det syns, annars tom sträng","items":[{"title":"produktens fullständiga namn","qty":antal som heltal,"price":styckpris som tal utan valuta,"currency":"SEK, EUR eller liknande","url":"produktlänk om den syns, annars tom sträng"}]}. Ta inte med frakt, rabatter, moms eller summor.';
async function apiVision(request, env) {
  const provider = String(env.AI_PROVIDER || '').toLowerCase();
  const key = env.AI_API_KEY;
  if (!provider || !key) throw new Error('AI är inte inställd i workern');
  const body = await request.json().catch(() => ({}));
  const m = String(body.image || '').match(/^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) throw new Error('Ogiltig bild');
  if (m[2].length > 6_000_000) throw new Error('Bilden är för stor');
  let text = '';
  if (provider === 'anthropic') {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: env.AI_MODEL || 'claude-haiku-5-5', max_tokens: 3000, messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } }, { type: 'text', text: VISION_PROMPT }] }] }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error('AI: ' + (j.error?.message || r.status));
    text = (j.content || []).map((c) => c.text || '').join('');
  } else if (provider === 'openai') {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
      body: JSON.stringify({ model: env.AI_MODEL || 'gpt-4o-mini', response_format: { type: 'json_object' }, messages: [{ role: 'user', content: [{ type: 'text', text: VISION_PROMPT }, { type: 'image_url', image_url: { url: body.image } }] }] }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error('AI: ' + (j.error?.message || r.status));
    text = j.choices?.[0]?.message?.content || '';
  } else throw new Error('Okänd AI_PROVIDER (anthropic eller openai)');
  let data = {};
  try { data = JSON.parse((text.match(/\{[\s\S]*\}/) || ['{}'])[0]); } catch { throw new Error('AI:n svarade inte med varor'); }
  const items = (data.items || []).map((x) => ({
    title: clean(x.title).slice(0, 200),
    qty: Math.max(1, Math.min(99, parseInt(x.qty, 10) || 1)),
    price: parsePrice(x.price),
    currency: String(x.currency || 'SEK').toUpperCase().slice(0, 3),
    url: /^https?:\/\//.test(x.url || '') ? x.url : null,
    image: null,
  })).filter((x) => x.title);
  return { items, store: clean(data.store || '') };
}

// ── bildproxy ──
async function imgProxy(raw, request, cfg) {
  let u;
  try { u = safeUrl(raw); } catch (e) { return new Response(e.message, { status: 400 }); }
  const cache = globalThis.caches?.default;
  const key = new Request('https://img-cache/' + encodeURIComponent(u.href));
  const hit = cache && (await cache.match(key));
  if (hit) return cors(hit, request, cfg);
  const r = await fetch(u.href, { headers: { 'user-agent': UA, accept: 'image/avif,image/webp,image/*,*/*;q=0.8', referer: u.origin + '/' } });
  const ct = r.headers.get('content-type') || '';
  if (!r.ok || !/^image\//i.test(ct)) return cors(new Response('Ingen bild', { status: 404 }), request, cfg);
  const len = +(r.headers.get('content-length') || 0);
  if (len > 8_000_000) return new Response('För stor', { status: 413 });
  const res = new Response(r.body, { headers: { 'content-type': ct, 'cache-control': 'public, max-age=604800' } });
  const out = cors(res, request, cfg);
  if (cache) { try { await cache.put(key, out.clone()); } catch {} }
  return out;
}

// ── Firestore (läsning via REST, utan inloggning – reglerna styr vad som syns) ──
function fsVal(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return Date.parse(v.timestampValue);
  if ('mapValue' in v) return fsObj(v.mapValue.fields || {});
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fsVal);
  return null;
}
const fsObj = (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, fsVal(v)]));
async function fsGet(cfg, path) {
  if (!cfg.projectId || !cfg.apiKey) throw new Error('Worker saknar FIREBASE_PROJECT_ID/FIREBASE_API_KEY');
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents/${path}?key=${cfg.apiKey}`);
  if (!r.ok) return null;
  const j = await r.json();
  return j.fields ? fsObj(j.fields) : null;
}
async function firestoreImage(id, cfg, ctx) {
  const cache = globalThis.caches?.default;
  const key = new Request('https://fs-img/' + id);
  const hit = cache && (await cache.match(key));
  if (hit) return hit;
  const d = await fsGet(cfg, 'images/' + id);
  if (!d?.data) return new Response('Finns inte', { status: 404 });
  const bin = atob(d.data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const res = new Response(bytes, { headers: { 'content-type': d.mime || 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable', 'access-control-allow-origin': '*' } });
  if (cache) { const p = cache.put(key, res.clone()); ctx?.waitUntil ? ctx.waitUntil(p) : await p; }
  return res;
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const genitive = (n) => (/[sxz]$/i.test(n || '') ? n : (n || '') + 's');
const months = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'];
const fmtDate = (ms) => { const d = new Date(ms); return `${d.getUTCDate()} ${months[d.getUTCMonth()]}`; };

function sharePage({ title, desc, image, target, self, color = '#24453a' }) {
  const html = `<!doctype html><html lang="sv"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Olles lista">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:url" content="${esc(self)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:image" content="${esc(image)}">
<meta name="theme-color" content="${esc(color)}">
<meta http-equiv="refresh" content="0;url=${esc(target)}">
<link rel="apple-touch-icon" href="${esc(new URL('icons/apple-touch-icon.png', target.split('#')[0]).href)}">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#faf8f4;color:#1b1a17;font:18px Georgia,'Times New Roman',serif}a{color:inherit}</style>
</head><body><p><a href="${esc(target)}">Öppna ${esc(title)}</a></p>
<script>location.replace(${JSON.stringify(target)})</script></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=60' } });
}

async function listPage(code, url, cfg) {
  const fallback = { title: 'Olles lista', desc: 'En önskelista', image: cfg.appUrl + 'img/og-default.png', target: cfg.appUrl + '#/s/' + code, self: url.href };
  const sc = await fsGet(cfg, 'shareCodes/' + code).catch(() => null);
  if (!sc?.id) return sharePage(fallback);
  const l = await fsGet(cfg, 'lists/' + sc.id).catch(() => null);
  const target = cfg.appUrl + '#/l/' + sc.id;
  if (!l || l.deletedAt) return sharePage({ ...fallback, target, title: 'En privat önskelista', desc: 'Öppna för att se om du har tillgång.' });
  const who = (l.forOther || l.ownerName || '').split(' ')[0];
  const n = l.itemCount || 0;
  const desc = [`${n} ${n === 1 ? 'önskning' : 'önskningar'}`, l.date ? `till ${fmtDate(l.date)}` : '', `Reservera det du köper – ${who} ser inte vad.`].filter(Boolean).join(' · ');
  const image = l.cover && String(l.cover).startsWith('img:') ? `${url.origin}/i/${String(l.cover).slice(4)}` : cfg.appUrl + 'img/og-default.png';
  return sharePage({ title: `${l.title} – ${genitive(who)} önskelista`, desc, image, target, self: url.href, color: l.theme?.accent || l.coverColor || '#24453a' });
}
async function profilePage(code, url, cfg) {
  const p = await fsGet(cfg, 'profiles/' + code).catch(() => null);
  const target = cfg.appUrl + '#/p/' + code;
  if (!p) return sharePage({ title: 'Olles lista', desc: 'Önskelistor utan reklam', image: cfg.appUrl + 'img/og-default.png', target, self: url.href });
  const n = (p.lists || []).length;
  const image = p.avatar && String(p.avatar).startsWith('img:') ? `${url.origin}/i/${String(p.avatar).slice(4)}` : cfg.appUrl + 'img/og-default.png';
  return sharePage({ title: `${p.name} på Olles lista`, desc: `${n} ${n === 1 ? 'önskelista' : 'önskelistor'} · följ för att se när det kommer nya önskningar`, image, target, self: url.href });
}
