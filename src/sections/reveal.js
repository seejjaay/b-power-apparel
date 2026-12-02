// Page-wide scroll reveal. Each section's own pieces (headings, paragraphs, buttons, cards, list rows) fade up one
// after another as they scroll into view, so a section arrives as a sequence instead of one block.
// Sections that already run their own entrance (gallery, standard promises, details facts) are left to it.
// It replays whenever an element comes back into view, in either scroll direction.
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

  // Show once enough of an element is on screen; hide again only when it has fully left the viewport, so it can
  // play again on the way back (from above when scrolling up, from below when scrolling down).
  const showIO = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting && e.intersectionRatio >= 0.12) e.target.classList.add('is-revealed');
      }),
    { threshold: [0, 0.12], rootMargin: '0px 0px -6% 0px' },
  );
  const hideIO = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) return;
        e.target.dataset.side = e.boundingClientRect.top < 0 ? 'above' : 'below';
        e.target.classList.remove('is-revealed');
      }),
    { threshold: 0 },
  );
  items.forEach(({ el }) => {
    showIO.observe(el);
    hideIO.observe(el);
  });
}
