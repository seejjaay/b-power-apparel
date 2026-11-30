export function init() {
  const header = document.getElementById('site-header');
  if (!header) return;

  // Transparent over the hero card, dark glass once the page moves.
  const onScroll = () => header.classList.toggle('is-solid', window.scrollY > 64);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile menu: a native modal dialog gives focus trapping and Escape for free.
  const sheet = document.getElementById('menu-sheet');
  const toggle = header.querySelector('.menu-toggle');
  let viaLink = false;
  toggle.setAttribute('aria-expanded', 'false');
  toggle.addEventListener('click', () => {
    viaLink = false;
    sheet.showModal();
    toggle.setAttribute('aria-expanded', 'true');
  });
  sheet.addEventListener('click', (e) => {
    const closer = e.target.closest('[data-close]');
    if (!closer) return;
    viaLink = closer.tagName === 'A';
    sheet.close();
  });
  sheet.addEventListener('close', () => {
    toggle.setAttribute('aria-expanded', 'false');
    if (!viaLink) toggle.focus();
  });
}
