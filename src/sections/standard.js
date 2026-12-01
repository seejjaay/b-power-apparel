// The standard: its four promises stitch and fade in once, when the band scrolls into view.
export function init() {
  const section = document.querySelector('.standard');
  if (!section) return;
  new IntersectionObserver(
    ([e], io) => {
      if (e.isIntersecting) {
        section.classList.add('is-in');
        io.disconnect();
      }
    },
    { threshold: 0.2 },
  ).observe(section);
}
