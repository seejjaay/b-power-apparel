// The contact headline's shimmer drifts on its own; moving the cursor over the section steers it instead.
// Writes one CSS variable (--sx), so the cursor never triggers layout or re-render work.
import { reducedMotion } from '../lib/motion.js';

export function init() {
  const section = document.querySelector('.contact');
  const title = section?.querySelector('.contact-title');
  if (!title || reducedMotion()) return;

  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  let raf = 0;
  let x = 0;
  const apply = () => {
    raf = 0;
    const r = section.getBoundingClientRect();
    const pct = Math.min(1, Math.max(0, (x - r.left) / r.width)) * 100;
    title.style.setProperty('--sx', pct.toFixed(1) + '%');
  };
  section.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse' || !fine.matches) return;
      title.classList.add('is-tracking');
      x = e.clientX;
      if (!raf) raf = requestAnimationFrame(apply);
    },
    { passive: true },
  );
  section.addEventListener('pointerleave', () => {
    title.classList.remove('is-tracking');
    title.style.removeProperty('--sx');
  });
}
