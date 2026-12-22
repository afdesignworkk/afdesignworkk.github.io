// Contact in the menu glides down to this page's own footer (#contact), at
// Back to top's pace. Playground and the 404 page have no footer: their
// Contact links to the home page's (/#contact), which opens right on it.
export function contact(lenis, reduce) {
  const foot = document.getElementById('contact');
  if (!foot) return;
  const off = () => Math.abs(Math.min(foot.getBoundingClientRect().top, document.documentElement.scrollHeight - innerHeight - scrollY)) > 2;
  const land = () => {
    // a picture that loaded on the way may have moved the footer
    if (off()) lenis.scrollTo(foot, { duration: reduce ? 0 : .6 });
    foot.focus({ preventScroll: true });   // the keyboard carries on from the footer
  };
  foot.tabIndex = -1; foot.style.outline = 'none';
  for (const a of document.querySelectorAll('.top a[href="#contact"]')) a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    lenis.scrollTo(foot, { immediate: reduce, duration: 2, onComplete: land });
  });
  // opened at /#contact: once the page has its full height, sit on the
  // footer, unless the visitor has already scrolled away
  if (location.hash === '#contact') {
    let moved = false;
    for (const t of ['wheel', 'touchstart', 'keydown']) addEventListener(t, () => { moved = true; }, { once: true, passive: true });
    const sit = () => { if (moved) return; lenis.resize(); lenis.scrollTo(foot, { immediate: true, force: true }); };
    sit();
    Promise.all([document.readyState === 'complete' ? 0 : new Promise((r) => addEventListener('load', r, { once: true })), document.fonts?.ready]).then(() => { sit(); setTimeout(sit, 300); });
  }
}
