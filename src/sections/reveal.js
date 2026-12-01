// Page-wide scroll reveal. Each section's own pieces (headings, paragraphs, buttons, cards, list rows) fade up one
// after another as they scroll into view, so a section arrives as a sequence instead of one block.
// Sections that already run their own entrance (gallery, standard promises, details facts) are left to it.
// Once an element has landed, its reveal attributes are removed, so hover and other transitions are untouched.
import { reducedMotion } from '../lib/motion.js';

// Each entry is one sequence: elements are staggered in the order listed (and in document order within a selector).
const SEQUENCES = [
  // hero: plays on load
  ['.hero-ctrl', '.hero-copy .hero-title', '.hero-copy .hero-lede', '.hero-copy .btn', '.stage-wrap', '.hero-foot'],
  // rack
  ['.rack-title', '.rack-intro', '.rack-controls', '.rack-viewport', '.rack-foot .btn', '.rack-progress'],
  // film
  ['.film-title', '.film-lede'],
  // brand band
  ['.marquee'],
  // standard + details headings (their cards run their own entrance)
  ['.standard-head .standard-title', '.standard-head .standard-sub'],
  ['.details-head .details-title', '.details-head .details-sub'],
  // process
  ['.process-head .process-title', '.process-head p', '.step'],
  // contact
  ['.contact-intro .contact-title', '.contact-intro p', '.contact-intro .btn', '.contact-list li'],
  // footer
  ['.footer-grid > *'],
];
const STEP = 90; // ms between neighbours in a sequence
const MAX_DELAY = 700;

export function init() {
  if (reducedMotion()) return;

  const items = [];
  SEQUENCES.forEach((seq) => {
    let n = 0;
    seq.forEach((sel) => {
      document.querySelectorAll(sel).forEach((el) => {
        if (el.hasAttribute('data-reveal')) return;
        const delay = Math.min(n * STEP, MAX_DELAY);
        el.setAttribute('data-reveal', '');
        el.style.setProperty('--rd', delay + 'ms');
        items.push({ el, delay });
        n++;
      });
    });
  });

  const done = (el, delay) =>
    setTimeout(() => {
      el.removeAttribute('data-reveal');
      el.classList.remove('is-revealed');
      el.style.removeProperty('--rd');
    }, delay + 1400);

  const byEl = new Map(items.map((i) => [i.el, i.delay]));
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        io.unobserve(el);
        el.classList.add('is-revealed');
        done(el, byEl.get(el) || 0);
      }),
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
  );
  items.forEach(({ el }) => io.observe(el));
}
