// Christmas: the Santa hats baked into copies of the people's photographs (the owner's call, 11 Dec 2026:
// drawn over the photo, a hat could slip out of place where the photo is shown at another size or crop,
// the Core team's and the writers' panel; baked in, it is the photo). For each headshot in
// src/season/photos.js (PHOTOS, the files in assets/team/), its hat is drawn on the picture at its own
// size, as the overlay drew it (brim middle at x, y; width w; tilt; the overlay's soft shadow), and the
// copy saved as public/xmas/team/<file>, served at xmas/team/<file> (src/season/photos.js swaps it in
// at Christmas). Needs the dev server (npm run dev) for the pictures; run: node tools/season/bake-hats.mjs
// [--sheet out.png] (a contact sheet of them all, to look at).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from '../perf/lib/chrome.mjs';
import { PHOTOS, HAT } from '../../src/season/photos.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.join(root, 'public/xmas/team');
const BASE = process.env.DEV_URL || 'http://127.0.0.1:5173/';
const sheetAt = process.argv.indexOf('--sheet');
fs.mkdirSync(out, { recursive: true });

const heads = Object.entries(PHOTOS).filter(([file, items]) => fs.existsSync(path.join(root, 'assets/team', file)) && items.every((it) => it.kind === 'hat'));
const b = await launch({ windowSize: '800,600' });
try {
  const page = await b.newPage({ probe: false });
  await page.goto(BASE + 'assets/team/' + heads[0][0]);
  await sleep(500);
  const svg = HAT.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
  const shots = [];
  for (const [file, items] of heads) {
    const url = await page.evaluate(`(async () => {
      const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
      const photo = await load(${JSON.stringify(BASE + 'assets/team/' + file)});
      const W = photo.naturalWidth, H = photo.naturalHeight;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d');
      g.drawImage(photo, 0, 0);
      // (the overlay's shadow, drop-shadow(0 3px 4px rgb(0 0 0 / .35)) on a card about 260px wide)
      const k = W / 260;
      for (const it of ${JSON.stringify(items)}) {
        const w = it.w, h = w * 0.8;
        const hat = await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(${JSON.stringify(svg)}.replace('<svg ', '<svg width="' + Math.round(w * 2) + '" height="' + Math.round(h * 2) + '" ')));
        g.save();
        // (turned about its point at half its width and 80% of its height, as the overlay was)
        g.translate(it.x, it.y - h * 0.86 + h * 0.8);
        g.rotate(((it.tilt || 0) * Math.PI) / 180);
        if (it.flip) g.scale(-1, 1);
        g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 4 * k; g.shadowOffsetY = 3 * k;
        g.drawImage(hat, -w / 2, -h * 0.8, w, h);
        g.restore();
      }
      return c.toDataURL('image/webp', 0.9);
    })()`);
    const buf = Buffer.from(url.split(',')[1], 'base64');
    fs.writeFileSync(path.join(out, file), buf);
    shots.push([file, url]);
    console.log(file, Math.round(buf.length / 1024) + ' KB');
  }
  if (sheetAt > 0) {
    const html = `<body style="margin:0;background:#2a0f1c;display:flex;flex-wrap:wrap;gap:8px;padding:8px;width:1600px">${shots.map(([f, u]) => `<figure style="margin:0;color:#fff;font:12px sans-serif"><img src="${u}" style="width:190px;height:237px;object-fit:cover;display:block"><figcaption>${f}</figcaption></figure>`).join('')}</body>`;
    fs.writeFileSync(path.join(root, '..', '_labtmp', 'bake-sheet.html'), html);
    await page.goto('file:///' + path.join(root, '..', '_labtmp', 'bake-sheet.html').replace(/\\/g, '/'));
    await sleep(1200);
    await page.send('Emulation.setDeviceMetricsOverride', { width: 1620, height: 800, deviceScaleFactor: 1, mobile: false });
    const h = await page.evaluate('document.body.scrollHeight');
    fs.writeFileSync(process.argv[sheetAt + 1], Buffer.from((await page.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1620, height: h, scale: 1 }, captureBeyondViewport: true })).data, 'base64'));
  }
} finally { await b.close().catch(() => {}); }
