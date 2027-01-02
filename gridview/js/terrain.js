// Markens och trädens höjd. Filen har inga beroenden till sidan: appen Gridview Pilot använder samma fil.
//
// Marken: Mapterhorn, som i Sverige är Lantmäteriets laserskannade markhöjdmodell med en meter mellan punkterna (CC0).
// Träden: Skogsstyrelsens trädhöjdsraster ur Lantmäteriets laserdata, en meter per ruta, höjd i decimeter.
// Ingen av dem kräver nyckel. Trädhöjden är ofta några år gammal och mäter sällan den allra högsta toppen.

const GROUND = 'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp';
const TREES = 'https://geodata.skogsstyrelsen.se/arcgis/rest/services/Publikt/Tradhojd_3_2/ImageServer/exportImage';
const SIZE = 512;                         // bildpunkter per platta
const CELLS = 10000; const MOST = 20000;  // rutor per uppdrag: så många vi siktar på, och högst
const CELL = [3, 10];                     // rutans sida i meter
const TREE_SIDE = 2000;                   // största bilden med trädhöjder, i punkter per sida
const RAD = Math.PI / 180;
const LAT = 111320;                       // meter per breddgrad

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const tiles = new Map();

async function get(url, wait, what) {
  let answer;
  try { answer = await fetch(url, { signal: AbortSignal.timeout(wait) }); } catch { throw new Error(`${what} svarar inte.`); }
  return answer;
}

/** En platta som höjder över havet, eller null där den saknas. */
function tile(z, x, y) {
  const key = `${z}/${x}/${y}`;
  if (!tiles.has(key)) {
    const job = (async () => {
      const answer = await get(GROUND.replace('{z}', z).replace('{x}', x).replace('{y}', y), 15000, 'Tjänsten med markhöjder');
      if (answer.status === 404 || answer.status === 204) return null;
      if (!answer.ok) throw new Error(`Tjänsten med markhöjder svarar inte (${answer.status}).`);
      // Färgerna är siffror, så de får inte färgkorrigeras.
      const image = await createImageBitmap(await answer.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = SIZE;
      const draw = canvas.getContext('2d', { willReadFrequently: true });
      draw.drawImage(image, 0, 0, SIZE, SIZE);
      const d = draw.getImageData(0, 0, SIZE, SIZE).data;
      const out = new Float32Array(SIZE * SIZE);
      for (let i = 0; i < out.length; i++) out[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768;
      return out;
    })();
    job.catch(() => tiles.delete(key));
    tiles.set(key, job);
    if (tiles.size > 40) tiles.delete(tiles.keys().next().value);
  }
  return tiles.get(key);
}

const pixel = (lat, lon, z) => {
  const s = Math.sin(lat * RAD); const n = 2 ** z * SIZE;
  return [(lon + 180) / 360 * n - 0.5, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n - 0.5];
};

/** Markens höjd över havet i meter, i varje punkt [lat, lon]. */
export async function heights(points, zoom = 15) {
  for (let z = zoom; z >= 11; z--) {
    const at = points.map(([lat, lon]) => pixel(lat, lon, z));
    const wanted = new Map();
    for (const [x, y] of at) for (const a of [0, 1]) for (const b of [0, 1]) {
      const tx = Math.floor((Math.floor(x) + a) / SIZE); const ty = Math.floor((Math.floor(y) + b) / SIZE);
      wanted.set(`${tx}/${ty}`, [tx, ty]);
    }
    const loaded = new Map(await Promise.all([...wanted].map(async ([k, [x, y]]) => [k, await tile(z, x, y)])));
    if ([...loaded.values()].some((t) => !t)) continue;   // saknas på den här nivån: prova en grövre
    const value = (x, y) => { const tx = Math.floor(x / SIZE); const ty = Math.floor(y / SIZE); return loaded.get(`${tx}/${ty}`)[(y - ty * SIZE) * SIZE + x - tx * SIZE]; };
    return at.map(([x, y]) => {
      const x0 = Math.floor(x); const y0 = Math.floor(y); const fx = x - x0; const fy = y - y0;
      return (value(x0, y0) * (1 - fx) + value(x0 + 1, y0) * fx) * (1 - fy) + (value(x0, y0 + 1) * (1 - fx) + value(x0 + 1, y0 + 1) * fx) * fy;
    });
  }
  throw new Error('Markhöjd saknas här.');
}

/** Det högsta trädet i varje ruta, i decimeter. */
async function trees(g) {
  const edge = { w: g.lon0 - g.dLon / 2, s: g.lat0 - g.dLat / 2, e: g.lon0 + (g.cols - 0.5) * g.dLon, n: g.lat0 + (g.rows - 0.5) * g.dLat };
  // Hela antal punkter per ruta, så nära en meter som möjligt, så att inget träd hamnar mellan två punkter.
  const per = clamp(Math.ceil(g.dLat * LAT), 1, Math.floor(TREE_SIDE / Math.max(g.cols, g.rows)) || 1);
  const [w, h] = [g.cols * per, g.rows * per];
  const query = new URLSearchParams({
    bbox: [edge.w, edge.s, edge.e, edge.n].join(), bboxSR: 4326, imageSR: 4326, size: `${w},${h}`, adjustAspectRatio: false,
    format: 'bsq', pixelType: 'S16', interpolation: 'RSP_NearestNeighbor', f: 'image',
  });
  const answer = await get(`${TREES}?${query}`, 12000, 'Skogsstyrelsen');
  const data = await answer.arrayBuffer();
  // Råa 16-bitarstal rad för rad från norr, och efter dem en mask. Fel kommer som text.
  if (!answer.ok || data.byteLength < w * h * 2 || data.byteLength > w * h * 2.2 + 64) {
    const text = new TextDecoder().decode(data.slice(0, 300));
    throw new Error(/token|499|403/i.test(text + answer.status) ? 'Skogsstyrelsen kräver inloggning för trädhöjderna.' : 'Skogsstyrelsen lämnade inga trädhöjder.');
  }
  const view = new DataView(data);
  const out = new Array(g.rows * g.cols).fill(0);
  for (let y = 0; y < h; y++) {
    const row = (g.rows - 1 - Math.floor(y / per)) * g.cols;
    for (let x = 0; x < w; x++) {
      const v = view.getInt16((y * w + x) * 2, true);
      const i = row + Math.floor(x / per);
      if (v > out[i] && v < 600) out[i] = v;
    }
  }
  return out;
}

/**
 * Höjderna i ett område, som de sparas i uppdraget. Rad för rad från söder, väster till öster, hela decimeter.
 * ground är höjd över havet och canopy trädens höjd över marken. Går träden inte att hämta är canopy null och missing säger varför.
 */
export async function fetchTerrain({ south, west, north, east }) {
  const k = Math.cos((south + north) / 2 * RAD);
  const [wide, high] = [(east - west) * LAT * k, (north - south) * LAT];
  if (!(wide > 0 && high > 0)) throw new Error('Området för höjderna är ogiltigt.');
  const cell = clamp(Math.sqrt(wide * high / CELLS), ...CELL);
  const g = { lat0: south, lon0: west, dLat: cell / LAT, dLon: cell / LAT / k, rows: Math.ceil(high / cell) + 1, cols: Math.ceil(wide / cell) + 1 };
  if (g.rows * g.cols > MOST) throw new Error('Området är för stort för att följa marken. Dela upp det.');
  for (const key of ['lat0', 'lon0', 'dLat', 'dLon']) g[key] = +g[key].toFixed(9);

  const spots = [];
  for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) spots.push([g.lat0 + r * g.dLat, g.lon0 + c * g.dLon]);
  const [ground, canopy] = await Promise.allSettled([heights(spots, cell < 6 ? 15 : 14), trees(g)]);
  if (ground.status === 'rejected') throw ground.reason;
  const out = { ...g, ground: ground.value.map((v) => Math.round(v * 10)), canopy: canopy.status === 'fulfilled' ? canopy.value : null, source: 'Mark: Lantmäteriet via Mapterhorn' };
  if (out.canopy) out.source += '. Träd: Skogsstyrelsen'; else out.missing = canopy.reason.message;
  return out;
}
