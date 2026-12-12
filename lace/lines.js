// Lines rising from behind a mask: each word sits in its own clipped box,
// and as you scroll down to a paragraph its lines rise into view one after
// another, every word of a line together. Scrolling back up nothing moves:
// the text is simply there. Once a paragraph has gone off the bottom of the
// screen (you went back up past it) it quietly resets, so reading down again
// plays it again (her pick, 2026-12-12). Links keep working: the words are
// wrapped inside them. Used by the home page's About statements, the About
// page's chapters and the case studies (lines.css rules live in lace.css).
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function wrap(node, out) {
  for (const n of [...node.childNodes]) {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      for (const part of n.textContent.split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) { frag.append(' '); continue; }
        const box = document.createElement('span'), w = document.createElement('span');
        box.className = 'mw'; w.className = 'mw__in'; w.textContent = part;
        box.append(w); frag.append(box); out.push(box);
      }
      n.replaceWith(frag);
    } else if (n.nodeType === 1) wrap(n, out);
  }
  return out;
}

export function rows(words) {
  const m = new Map();
  for (const w of words) { const k = Math.round(w.getBoundingClientRect().top); if (!m.has(k)) m.set(k, []); m.get(k).push(w); }
  return [...m.keys()].sort((a, b) => a - b).map((k) => m.get(k));
}

// options: at = how far up the screen a paragraph's top must come (0..1 from
// the top),
// gap = seconds between lines, after(el) = called as the last line lands,
// reset(el) = called when it has gone off the screen and been put back
export function lines(targets, { at = .85, gap = .09, after, reset } = {}) {
  const { gsap } = window;
  const els = typeof targets === 'string' ? [...document.querySelectorAll(targets)] : [...targets];
  const inner = (p) => p._mw.map((w) => w.firstChild);
  const hide = (p) => {
    gsap.killTweensOf(inner(p));
    for (const w of p._mw) w.classList.remove('up');
    gsap.set(inner(p), { yPercent: 140, rotation: 2.5, transformOrigin: '0% 100%' });
    p._shown = false;
  };
  // met from above (scrolling up, or the page opened lower down): just there
  const place = (p) => {
    gsap.killTweensOf(inner(p));
    gsap.set(inner(p), { yPercent: 0, rotation: 0 });
    for (const w of p._mw) w.classList.add('up');
    p._shown = true; after?.(p);
  };
  const play = (p) => {
    p._shown = true;
    const ls = rows(p._mw);
    ls.forEach((row, i) => {
      gsap.to(row.map((w) => w.firstChild), { yPercent: 0, rotation: 0, duration: 1.1, ease: 'expo.out', delay: i * gap, overwrite: true,
        onComplete: () => { for (const w of row) w.classList.add('up'); if (i === ls.length - 1) after?.(p); } });
    });
  };
  const show = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting && !e.target._shown) (e.boundingClientRect.top < e.rootBounds.top ? place : play)(e.target);
  }, { rootMargin: `0px 0px ${-(1 - at) * 100}% 0px` });
  // gone off the bottom: ready to rise again; gone off the top: left as it is,
  // and anything above the screen when the page opens is put in place
  const gone = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) continue;
      if (e.boundingClientRect.top >= e.rootBounds.bottom) { if (e.target._shown) { hide(e.target); reset?.(e.target); } }
      else if (!e.target._shown) place(e.target);
    }
  });
  for (const p of els) {
    p._mw = wrap(p, []);
    if (reduce) { for (const w of p._mw) w.classList.add('up'); after?.(p); continue; }
    hide(p);
    show.observe(p); gone.observe(p);
  }
  return els;
}
