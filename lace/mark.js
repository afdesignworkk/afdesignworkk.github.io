// The footer's wordmark: her name across the whole page, cropped by its
// bottom edge, printed in the hero butterfly's dots (field.js soft: full round
// dots along the letters' edges, fine dots inside; 2026-12-12, was lace). The pointer is a small butterfly passing over: the
// dots under it swell and the lattice shows faintly round it, growing fast
// and settling slowly, so it leaves a trail. Hover only: no click effect.

import { soft } from './field.js?v=2';

const foot = document.querySelector('.foot');
const WORD = 'Anna Fesenko';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const box = document.createElement('div');
box.className = 'foot__mark';
box.setAttribute('aria-hidden', 'true');
const cv = document.createElement('canvas');
box.append(cv);
foot.append(box);
const ctx = cv.getContext('2d');

const S = 4;                                     // mask pixels a cell
const mask = document.createElement('canvas'), m = mask.getContext('2d', { willReadFrequently: true });
let cols = 0, rows = 0, c = 8, dpr = 1, W = 0, H = 0;
let ox = 0, oy = 0, cc = 8;                      // where the dots are drawn: fitted to the column (her 732:246, 2026-12-12)
let base, cur;                                   // letter cover, shown value
let intro = reduce ? 1 : 0, seen = false;          // the word rises in, row by row, when it comes into view
const P = { x: -1e4, y: -1e4, on: false };

function size() {
  W = box.clientWidth; dpr = Math.min(devicePixelRatio, 2);
  if (!W) return;                                // not laid out yet: the fonts-ready call sizes it
  c = Math.max(3, Math.min(8.5, W / 118));       // the page dot grid's half pitch; narrower columns: her desktop wordmark scaled to the column (her 1131:10079)
  cols = Math.ceil(W / c);
  // the type fills the width; its lower part runs off the page
  m.setTransform(1, 0, 0, 1, 0, 0); m.filter = 'none'; m.letterSpacing = '-3px';  // measure at 100 px with the drawn tracking (−.03 em)
  m.font = `500 100px "Hanken Grotesk"`;
  const fs = 100 * (cols * c * .985) / m.measureText(WORD).width;
  const cap = fs * .72;                           // cap height of Hanken Grotesk
  // every row of dots shows (her 732:246: 138 tall at 1440), the last at the page's foot
  rows = Math.ceil((cap * .8 + fs * .06) / c);
  H = Math.round(rows * c + c * .4);
  // the mask: the word, blurred a little, read once per cell
  mask.width = cols * S; mask.height = rows * S;
  const k = S / c;
  m.setTransform(k, 0, 0, k, 0, 0); m.clearRect(0, 0, W, H);
  m.filter = `blur(${c * .35}px)`;
  m.font = `500 ${fs}px "Hanken Grotesk"`; m.letterSpacing = `${-.03 * fs}px`;
  m.textBaseline = 'alphabetic'; m.fillStyle = '#000';
  const w = m.measureText(WORD).width;
  m.fillText(WORD, (W - w) / 2, fs * .06 + cap);
  const d = m.getImageData(0, 0, mask.width, mask.height).data;
  base = new Float32Array(cols * rows);
  cur = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const n = j * cols + i;
    base[n] = d[((j * S + S / 2) * mask.width + i * S + S / 2) * 4 + 3] / 255;
    cur[n] = intro >= 1 ? base[n] : 0;
  }
  // her 732:246: the outer dots touch the column's sides and the box's top;
  // the box ends at the lowest dots, the page's foot
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const v = base[j * cols + i];
    if (v < .03) continue;
    const r = c * (v > .5 ? .1 + .28 * Math.max(0, 1 - Math.abs(v - .5) * 2) : .06 + .32 * v * 2 * .9);
    const x = (i + .5) * c, y = (j + .5) * c;
    x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r);
  }
  const fit = x1 > x0 ? W / (x1 - x0) : 1;
  cc = c * fit; ox = -x0 * fit; oy = -y0 * fit;
  H = x1 > x0 ? Math.round((y1 - y0) * fit) : H;
  box.style.height = H + 'px';
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  wake();
}


function frame(dt) {
  const f = dt * 60, ku = 1 - Math.pow(.7, f), kd = 1 - Math.pow(.95, f);
  const R = cc * 9;                              // the butterfly's reach
  let busy = intro < 1;
  if (seen && intro < 1) intro = Math.min(1, intro + dt / 1.4);
  for (let j = 0; j < rows; j++) {
    const cy = oy + (j + .5) * cc;
    // rows rise in from the bottom of the word
    const show = intro >= 1 ? 1 : Math.min(1, Math.max(0, (intro * 1.4 - (1 - j / rows) * .4) / 1));
    for (let i = 0; i < cols; i++) {
      const n = j * cols + i, cx = ox + (i + .5) * cc;
      let t = base[n] * show;
      if (P.on) {
        const dd = Math.hypot(cx - P.x, cy - P.y);
        if (dd < R) { const g = 1 - dd / R, s = g * g * (3 - 2 * g); t = t > .05 ? Math.min(1.25, t + s * .55) : Math.max(t, s * .32); }
      }
      const v = cur[n], nv = v + (t - v) * (t > v ? ku : kd);
      cur[n] = nv;
      if (Math.abs(nv - t) > .004) busy = true;
    }
  }
  draw();
  return busy;
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  soft(ctx, cur, cols, rows, { x: ox, y: oy, c: cc }, getComputedStyle(foot).color || '#1b1b1b');
  ctx.globalCompositeOperation = 'source-over';
}

// run only while something moves
let raf = 0, last = 0;
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  raf = frame(dt) ? requestAnimationFrame(loop) : 0;
}
function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }

const local = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
box.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; Object.assign(P, local(e), { on: true }); wake(); });
box.addEventListener('pointerleave', () => { P.on = false; wake(); });

new IntersectionObserver(([e]) => { if (e.isIntersecting && !seen) { seen = true; if (reduce) intro = 1; wake(); } }, { threshold: .25 }).observe(box);
addEventListener('resize', () => { clearTimeout(size.t); size.t = setTimeout(size, 150); });
(document.fonts?.ready || Promise.resolve()).then(size);
size();
