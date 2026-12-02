/**
 * Toggles `.is-in` on a section: on once `threshold` of it is on screen, off again only when it has fully left,
 * so its entrance replays when you scroll back to it (up or down).
 */
export function replayOnView(section, threshold = 0.15) {
  new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting && e.intersectionRatio >= threshold) section.classList.add('is-in');
    },
    { threshold: [0, threshold] },
  ).observe(section);
  new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) section.classList.remove('is-in');
    },
    { threshold: 0 },
  ).observe(section);
}
