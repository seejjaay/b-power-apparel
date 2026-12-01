// Gallery: the panels and copy fade in once, and while the section is on screen each photo drifts against its
// panel. Scroll writes a single number (--gp, -1..1) onto the section; the CSS turns it into per-panel movement.
import { reducedMotion } from '../lib/motion.js';

export function init() {
  const section = document.querySelector('.gallery');
  if (!section) return;

  new IntersectionObserver(
    ([e], io) => {
      if (e.isIntersecting) {
        section.classList.add('is-in');
        io.disconnect();
      }
    },
    { threshold: 0.18 },
  ).observe(section);
  if (reducedMotion()) return;

  let visible = false;
  let ticking = false;
  const update = () => {
    ticking = false;
    const r = section.getBoundingClientRect();
    const vh = window.innerHeight;
    // 0 when the section's middle is at the middle of the screen; -1 / 1 as it enters / leaves
    const p = (vh / 2 - (r.top + r.height / 2)) / (vh / 2 + r.height / 2);
    section.style.setProperty('--gp', Math.max(-1, Math.min(1, p)).toFixed(3));
  };
  const queue = () => {
    if (visible && !ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      queue();
    },
    { rootMargin: '120px 0px' },
  ).observe(section);
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
}
