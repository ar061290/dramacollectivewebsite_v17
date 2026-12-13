// The New Year: the "2027" party glasses baked into copies of the people's photographs, as the Santa hats
// were at Christmas (tools/season/bake-hats.mjs; the owner's call: baked in, they can never slip where a
// photo is shown at another size or crop). The glasses are the front of the owner's own pair, cut out of
// their photo (assets/season/glasses-2027.webp; where its lenses' middles are, glasses-2027.json). For
// each photo in src/season/nyGlasses.js (NY_PHOTOS: the Core team's headshots, assets/team/, and the
// October stage photo, assets/publication/), each pair is drawn on the picture at its own size: its
// lenses' middles on the eyes, as far apart as they are (times SIZE, and its own size), turned to the line
// between them (or its tilt), narrower by its squash, darker by its dim, with a soft shadow on the face
// (and the near arm back to the ear, for a face seen from the side). The copies are saved, for each year with
// glasses (src/season/nyYear.js: each its own picture, assets/season/glasses-<year>.webp), as
// public/ny/<year>/team/<file> and public/ny/<year>/<stage photo>, served at ny/<year>/team/<file> and
// ny/<year>/<file> (swapNyPhotos puts that year's in place at the New Year). Needs the dev server (npm run
// dev) for the pictures; run: node tools/season/bake-glasses.mjs [--year 2028] [--sheet out.png] (one year,
// or every one; a contact sheet of them all, each beside a close look at its glasses, to look at).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from '../perf/lib/chrome.mjs';
import { NY_PHOTOS, glassesImage, GLASSES_META } from '../../src/season/nyGlasses.js';
import { GLASSES_YEARS } from '../../src/season/nyYear.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BASE = process.env.DEV_URL || 'http://127.0.0.1:5173/';
const sheetAt = process.argv.indexOf('--sheet');
const yearAt = process.argv.indexOf('--year');
const YEARS = yearAt > 0 ? [Number(process.argv[yearAt + 1])] : GLASSES_YEARS;
for (const year of YEARS) fs.mkdirSync(path.join(root, `public/ny/${year}/team`), { recursive: true });
const meta = JSON.parse(fs.readFileSync(path.join(root, GLASSES_META), 'utf8'));
// (the lenses a little further apart than the eyes: the frame then as wide as the face, as a pair worn is)
const SIZE = 1.05;

// each photo: where it is in the repository, and where its copy goes (under its year)
const where = (file) => (fs.existsSync(path.join(root, 'assets/team', file))
  ? { from: `assets/team/${file}`, to: `team/${file}` }
  : { from: `assets/publication/${file}`, to: file });
const jobs = Object.entries(NY_PHOTOS).map(([file, items]) => ({ file, items, ...where(file) })).filter((j) => fs.existsSync(path.join(root, j.from)));

const b = await launch({ windowSize: '800,600' });
try {
  const page = await b.newPage({ probe: false });
  await page.goto(BASE + jobs[0].from);
  await sleep(500);
  const shots = [];
  for (const year of YEARS) {
  // the year's glasses, once: their picture, their lenses' middles, and their hinges (the outermost of the
  // front, at either side, where an arm would start)
  await page.evaluate(`(async () => {
    const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
    const pic = await load(${JSON.stringify(BASE + glassesImage(year))});
    const M = ${JSON.stringify(meta)};
    const W = pic.naturalWidth, H = pic.naturalHeight, fx = W / M.w, fy = H / M.h;
    const lenses = M.lenses.map(([x, y]) => [x * fx, y * fy]);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.drawImage(pic, 0, 0);
    const px = g.getImageData(0, 0, W, H).data;
    const solid = (x) => { const ys = []; for (let y = 0; y < H * 0.6; y++) if (px[(y * W + x) * 4 + 3] > 128) ys.push(y); return ys; };
    const edge = (from, step) => { for (let x = from; x >= 0 && x < W; x += step) { const ys = solid(x); if (ys.length > H * 0.02) return [x + step * W * 0.015, ys.reduce((a, b) => a + b, 0) / ys.length]; } return [from, H * 0.3]; };
    window.__glasses = { pic, W, H, lenses, hinges: [edge(0, 1), edge(W - 1, -1)] };
  })()`);
  for (const job of jobs) {
    const { url, looks } = await page.evaluate(`(async () => {
      const G = window.__glasses, SIZE = ${SIZE};
      const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
      // (made smaller by halves, then drawn: one long step down would lose its fine lines to shimmer)
      const shrink = (w) => {
        let src = G.pic, sw = G.W, sh = G.H;
        while (sw / 2 > w * 1.5) {
          const s = document.createElement('canvas'); s.width = Math.round(sw / 2); s.height = Math.round(sh / 2);
          const sg = s.getContext('2d'); sg.imageSmoothingQuality = 'high'; sg.drawImage(src, 0, 0, s.width, s.height);
          src = s; sw = s.width; sh = s.height;
        }
        return src;
      };
      const photo = await load(${JSON.stringify(BASE + job.from)});
      const W = photo.naturalWidth, H = photo.naturalHeight;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d');
      g.drawImage(photo, 0, 0);
      g.imageSmoothingQuality = 'high';
      const [[ax, ay], [bx, by]] = G.lenses;
      const lensGap = Math.hypot(bx - ax, by - ay), lensTurn = Math.atan2(by - ay, bx - ax), cx = (ax + bx) / 2, cy = (ay + by) / 2;
      const boxes = [];
      for (const it of ${JSON.stringify(job.items)}) {
        const d = Math.hypot(it.rx - it.lx, it.ry - it.ly);
        const turn = (it.tilt != null ? (it.tilt * Math.PI) / 180 : Math.atan2(it.ry - it.ly, it.rx - it.lx)) - lensTurn;
        // (the glasses' pixels to the picture's: across, the eyes' distance over the lenses'; up and down, the
        // same before the squash)
        const kx = (d / lensGap) * SIZE * (it.size ?? 1), ky = kx / (it.squash ?? 1);
        const w = G.W * kx, h = G.H * ky;
        const mx = (it.lx + it.rx) / 2, my = (it.ly + it.ry) / 2;
        g.save();
        g.shadowColor = 'rgba(0,0,0,.38)'; g.shadowBlur = Math.max(1.5, w * 0.03); g.shadowOffsetY = Math.max(1, w * 0.015);
        if (it.dim) g.filter = 'brightness(' + it.dim + ')';
        if (it.arm) {
          // the near side's arm, from the hinge nearer the ear back to it: under the front, tapering
          const at = ([u, v]) => [mx + Math.cos(turn) * (u - cx) * kx - Math.sin(turn) * (v - cy) * ky, my + Math.sin(turn) * (u - cx) * kx + Math.cos(turn) * (v - cy) * ky];
          const far = (p) => Math.hypot(p[0] - it.arm[0], p[1] - it.arm[1]);
          const [hx, hy] = G.hinges.map(at).sort((p, q) => far(p) - far(q))[0];
          const [ex, ey] = it.arm, len = Math.hypot(ex - hx, ey - hy), nx = -(ey - hy) / len, ny = (ex - hx) / len;
          const t0 = G.H * 0.07 * ky / 2, t1 = G.H * 0.045 * ky / 2;
          g.fillStyle = '#0d0d10';
          g.beginPath();
          g.moveTo(hx + nx * t0, hy + ny * t0); g.lineTo(ex + nx * t1, ey + ny * t1); g.lineTo(ex - nx * t1, ey - ny * t1); g.lineTo(hx - nx * t0, hy - ny * t0);
          g.closePath(); g.fill();
        }
        g.translate(mx, my);
        g.rotate(turn);
        g.drawImage(shrink(w), -cx * kx, -cy * ky, w, h);
        g.restore();
        boxes.push([mx, my, w]);
      }
      // a close look at each pair, for the contact sheet
      const looks = boxes.map(([x, y, w]) => {
        const cw = w * 1.9, ch = cw * 0.75, z = document.createElement('canvas');
        z.width = 300; z.height = 225;
        z.getContext('2d').drawImage(c, x - cw / 2, y - ch * 0.42, cw, ch, 0, 0, 300, 225);
        return z.toDataURL('image/jpeg', 0.85);
      });
      return { url: c.toDataURL('image/webp', 0.9), looks };
    })()`);
    const buf = Buffer.from(url.split(',')[1], 'base64');
    const to = `public/ny/${year}/${job.to}`;
    fs.writeFileSync(path.join(root, to), buf);
    shots.push([`${year} ${job.file}`, url, looks]);
    console.log(to, Math.round(buf.length / 1024) + ' KB');
  }
  }
  if (sheetAt > 0) {
    const fig = ([f, u, looks]) => `<figure style="margin:0;color:#fff;font:12px sans-serif;display:flex;gap:4px;align-items:flex-start;flex-wrap:wrap;max-width:${f.includes('stage') ? 1100 : 500}px">
      <img src="${u}" style="height:225px;display:block">${looks.map((l) => `<img src="${l}" style="width:300px;height:225px;display:block">`).join('')}<figcaption style="width:100%">${f}</figcaption></figure>`;
    const html = `<body style="margin:0;background:#1d1424;display:flex;flex-wrap:wrap;gap:10px;padding:10px;width:1560px">${shots.map(fig).join('')}</body>`;
    const tmp = path.join(root, '..', '_labtmp', 'bake-glasses-sheet.html');
    fs.writeFileSync(tmp, html);
    await page.goto('file:///' + tmp.replace(/\\/g, '/'));
    await sleep(1200);
    await page.send('Emulation.setDeviceMetricsOverride', { width: 1580, height: 800, deviceScaleFactor: 1, mobile: false });
    const h = await page.evaluate('document.body.scrollHeight');
    fs.writeFileSync(process.argv[sheetAt + 1], Buffer.from((await page.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1580, height: h, scale: 1 }, captureBeyondViewport: true })).data, 'base64'));
  }
} finally { await b.close().catch(() => {}); }
