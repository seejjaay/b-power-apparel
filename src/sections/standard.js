// The standard cards: each one rises into view, and as the next card slides over it the one underneath
// shrinks and darkens a little. Scroll writes --cover (0..1) onto each card; the CSS draws it.
import { reducedMotion } from '../lib/motion.js';

const STEP = 18; // px each stuck card sits lower than the last: keep in step with `.pillar { top }` in standard.css

export function init() {
  const cards = [...document.querySelectorAll('.pillar')];
  if (!cards.length) return;

  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      }),
    { threshold: 0.2 },
  );
  cards.forEach((c) => io.observe(c));
  if (reducedMotion()) return;

  let ticking = false;
  const update = () => {
    ticking = false;
    const vh = window.innerHeight;
    cards.forEach((card, i) => {
      const next = cards[i + 1];
      if (!next) return;
      const rest = (i + 1) * STEP;
      const p = Math.min(1, Math.max(0, (vh - next.getBoundingClientRect().top) / (vh - rest)));
      card.style.setProperty('--cover', p.toFixed(3));
    });
  };
  const queue = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  update();
}
