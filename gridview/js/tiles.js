// Kartrutor som klarar luckor, samma lösning som i Odlingsverktyget (bonde/): saknar Esri bilder på en
// zoomnivå (404, eller den grå rutan "Map data not yet available") används en förstorad bit av nivån under.
/* global L */
const probe = document.createElement('canvas'); probe.width = probe.height = 16;
const draw = probe.getContext('2d', { willReadFrequently: true });

function placeholder(img) {
  draw.drawImage(img, 0, 0, 16, 16);
  const d = draw.getImageData(0, 0, 16, 16).data;
  const [r, g, b] = d;
  if (Math.abs(r - g) > 6 || Math.abs(g - b) > 6 || r < 170) return false;
  let same = 0;
  for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - r) < 10 && Math.abs(d[i + 1] - g) < 10 && Math.abs(d[i + 2] - b) < 10) same++;
  return same > 192;
}

const picture = (url) => new Promise((done, fail) => {
  const img = new Image(); img.crossOrigin = 'anonymous';
  const timer = setTimeout(fail, 12000);
  img.onload = () => { clearTimeout(timer); done(img); };
  img.onerror = () => { clearTimeout(timer); fail(); };
  img.src = url;
});

export const Tiles = L.GridLayer.extend({
  initialize(url, options) { this.url = url; L.setOptions(this, options); },
  createTile(at, ready) {
    const box = document.createElement('div'); box.className = 'piece';
    const size = this.getTileSize().x;
    (async () => {
      for (let up = 0; up <= 6 && at.z - up >= 0; up++) {
        const f = 2 ** up; const x = Math.floor(at.x / f); const y = Math.floor(at.y / f);
        try {
          const img = await picture(L.Util.template(this.url, { x, y, z: at.z - up }));
          if (placeholder(img)) continue;
          Object.assign(img.style, { width: `${size * f + 1}px`, height: `${size * f + 1}px`, left: `${-(at.x - x * f) * size}px`, top: `${-(at.y - y * f) * size}px` });
          box.append(img); break;
        } catch { /* Prova nivån under. */ }
      }
      ready(null, box);
    })();
    return box;
  },
});
