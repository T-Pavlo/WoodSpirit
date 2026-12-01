// Motion effects (draft, built only with MOTION=1): hero entrance, hero parallax, staggered reveals, counting stats, card hover.
// Loads after motion.js and before site.js; sets window.WS_MOTION so site.js skips its own reveal.
(() => {
  const M = window.Motion;
  // shortcut: the *-motion demo pages ignore the 'reduce motion' setting so the boss sees the effect; drop this before going live
  const demo = /index-motion/.test(location.pathname);
  if (!M || (!demo && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  const { animate, inView, scroll, stagger, hover } = M;
  const ease = [0.22, 1, 0.36, 1];
  window.WS_MOTION = true;
  document.documentElement.classList.add('motion-on');

  document.addEventListener('DOMContentLoaded', () => {
    // Hero: eyebrow, title, lead and buttons arrive one after another; the photo settles from a slight zoom
    const heroText = document.querySelectorAll('.hero-text > *');
    if (heroText.length) animate(heroText, { opacity: [0, 1], y: [48, 0] }, { duration: 1.1, delay: stagger(0.12, { startDelay: 0.15 }), ease });
    const img = document.querySelector('.hero-img'), media = document.querySelector('.hero-media');
    if (img && media) {
      // The photo stays 10% larger than its frame, so the ±4% parallax drift never shows an edge
      animate(img, { scale: [1.18, 1.1] }, { duration: 1.8, ease });
      scroll(animate(img, { y: ['-4%', '4%'] }, { ease: 'linear' }), { target: media, offset: ['start end', 'end start'] });
    }

    // Reveals: siblings in one row come in one after another (index capped so long lists do not lag)
    inView('.reveal', el => {
      const sibs = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
      const i = Math.min(Math.max(sibs.indexOf(el), 0), 5);
      animate(el, { opacity: [0, 1], y: [56, 0], scale: [0.97, 1] }, { duration: 1, delay: i * 0.12, ease });
    }, { margin: '0px 0px -8% 0px' });

    // Stats: numbers count up once, keeping any suffix such as "+"
    inView('.stats-list strong, .stats-stack strong', el => {
      const m = el.textContent.trim().match(/^(\d+)(.*)$/);
      if (!m) return;
      const end = Number(m[1]), tail = m[2];
      animate(0, end, { duration: 1.6, ease, onUpdate: v => { el.textContent = Math.round(v) + tail; } });
    });

    // Cards and gallery tiles lift gently under the pointer (spring)
    hover('.card, .g-item, .rv-card, .adv', el => {
      animate(el, { y: -6 }, { type: 'spring', stiffness: 320, damping: 22 });
      return () => animate(el, { y: 0 }, { type: 'spring', stiffness: 320, damping: 22 });
    });
  });
})();
