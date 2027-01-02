// Markens höjd ur de öppna Terrarium-plattorna. Ungefärlig, och utan träd och hus.
import { TERRAIN } from './config.js';

const SIZE = 256;
const tiles = new Map();

function load(x, y) {
  const key = `${x}/${y}`;
  if (!tiles.has(key)) {
    const job = (async () => {
      const url = TERRAIN.url.replace('{z}', TERRAIN.zoom).replace('{x}', x).replace('{y}', y);
      const answer = await fetch(url);
      if (!answer.ok) throw new Error(`Markhöjd ${answer.status}`);
      const image = await createImageBitmap(await answer.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = SIZE;
      const draw = canvas.getContext('2d', { willReadFrequently: true });
      draw.drawImage(image, 0, 0);
      return draw.getImageData(0, 0, SIZE, SIZE).data;
    })();
    job.catch(() => tiles.delete(key));
    tiles.set(key, job);
    if (tiles.size > 60) tiles.delete(tiles.keys().next().value);
  }
  return tiles.get(key);
}

/** Markens höjd över havet i varje punkt [lat, lon]. */
export async function heights(pts) {
  const n = 2 ** TERRAIN.zoom;
  return Promise.all(pts.map(async ([lat, lon]) => {
    const s = Math.sin(lat * Math.PI / 180);
    const px = (lon + 180) / 360 * n * SIZE - 0.5;
    const py = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n * SIZE - 0.5;
    const [x0, y0] = [Math.floor(px), Math.floor(py)];
    const at = async (x, y) => {
      const data = await load(Math.floor(x / SIZE), Math.floor(y / SIZE));
      const i = ((y % SIZE) * SIZE + (x % SIZE)) * 4;
      return data[i] * 256 + data[i + 1] + data[i + 2] / 256 - 32768;
    };
    const [a, b, c, d] = await Promise.all([at(x0, y0), at(x0 + 1, y0), at(x0, y0 + 1), at(x0 + 1, y0 + 1)]);
    const [fx, fy] = [px - x0, py - y0];
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
  }));
}
