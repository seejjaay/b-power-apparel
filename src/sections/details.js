// The order details fade up once, when the section scrolls into view.
export function init() {
  const section = document.querySelector('.details');
  if (!section) return;
  new IntersectionObserver(
    ([e], io) => {
      if (e.isIntersecting) {
        section.classList.add('is-in');
        io.disconnect();
      }
    },
    { threshold: 0.12 },
  ).observe(section);
}
