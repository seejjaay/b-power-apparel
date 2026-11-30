// The rack: garments hang side-on along a brass rail. Hover (or focus) turns one to face you;
// on touch screens the one nearest the middle turns. Drag, swipe or use the arrows to browse.
import { rackItems } from '../data/catalog.js';
import { reducedMotion } from '../lib/motion.js';

const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

export function init() {
  const section = document.querySelector('.rack');
  if (!section) return;
  const scroller = section.querySelector('.rack-scroller');
  const track = section.querySelector('.rack-track');
  const kindEl = section.querySelector('.rack-kind');
  const nameEl = section.querySelector('.rack-name');
  const prevBtn = section.querySelector('[data-rack-prev]');
  const nextBtn = section.querySelector('[data-rack-next]');
  const bar = section.querySelector('.rack-progress span');

  const items = rackItems.map((it, i) => {
    const li = document.createElement('li');
    li.className = 'rack-item';
    li.style.setProperty('--z', String(i + 1));
    li.innerHTML = `
      <button class="rack-btn" type="button" aria-label="${it.name}, ${it.kind}">
        <span class="rack-swing"><span class="rack-turn">
          <svg class="rack-hanger" aria-hidden="true"><use href="#i-hanger"/></svg>
          <img class="rack-garment" src="${it.img}" alt="" width="480" height="520" loading="lazy" decoding="async" draggable="false">
          ${it.tag ? `<span class="rack-tag">${it.tag}</span>` : ''}
        </span></span>
      </button>`;
    li.addEventListener('animationend', () => li.classList.remove('is-swinging'));
    track.append(li);
    return li;
  });

  // ---- Active garment ----
  let active = -1;
  function setActive(i, { swing = true } = {}) {
    if (i === active || i < 0 || i >= items.length) return;
    if (active >= 0) items[active].classList.remove('is-active');
    active = i;
    const li = items[i];
    li.classList.add('is-active');
    if (swing && !reducedMotion()) {
      li.classList.remove('is-swinging');
      void li.offsetWidth; // restart the swing
      li.classList.add('is-swinging');
    }
    kindEl.textContent = rackItems[i].kind;
    nameEl.textContent = rackItems[i].name;
  }

  // Where the scroller must sit to center item i once it has opened (widths are still animating,
  // so this is computed from the final sizes rather than measured).
  const sizes = () => {
    const cs = getComputedStyle(section);
    return {
      item: parseFloat(cs.getPropertyValue('--item')) || 92,
      open: parseFloat(cs.getPropertyValue('--item-open')) || 272,
      pad: parseFloat(getComputedStyle(track).paddingLeft) || 0,
    };
  };
  function centerOn(i, behavior = 'smooth') {
    const s = sizes();
    const center = s.pad + i * s.item + s.open / 2;
    scroller.scrollTo({ left: center - scroller.clientWidth / 2, behavior: reducedMotion() ? 'auto' : behavior });
  }

  // ---- Pointer: hover on desktop ----
  items.forEach((li, i) => {
    const btn = li.querySelector('.rack-btn');
    li.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse' && !dragging) setActive(i);
    });
    btn.addEventListener('focus', () => {
      setActive(i);
      if (btn.matches(':focus-visible')) centerOn(i);
    });
    btn.addEventListener('click', () => {
      setActive(i);
      if (!finePointer()) centerOn(i);
    });
  });

  // Arrow keys move along the rail.
  track.addEventListener('keydown', (e) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    const next = Math.min(items.length - 1, Math.max(0, active + step));
    items[next].querySelector('.rack-btn').focus();
    e.preventDefault();
  });

  // ---- Touch: whichever garment is nearest the middle faces front, then the rail settles on it ----
  let settleTimer = 0;
  let ticking = false;
  const nearestCenter = () => {
    const r = scroller.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    let best = 0;
    let bestD = Infinity;
    items.forEach((li, i) => {
      const b = li.getBoundingClientRect();
      const d = Math.abs(b.left + b.width / 2 - cx);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  };

  // ---- Mouse drag to scroll ----
  let drag = null;
  let dragging = false;
  scroller.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, left: scroller.scrollLeft };
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!dragging && Math.abs(dx) > 6) {
      dragging = true;
      scroller.classList.add('is-dragging');
    }
    if (dragging) scroller.scrollLeft = drag.left - dx;
  });
  window.addEventListener('pointerup', () => {
    if (!drag) return;
    drag = null;
    // keep clicks suppressed for the frame that ends the drag
    requestAnimationFrame(() => {
      dragging = false;
      scroller.classList.remove('is-dragging');
    });
  });

  // ---- Arrows + progress ----
  const page = (dir) => scroller.scrollBy({ left: dir * scroller.clientWidth * 0.6, behavior: reducedMotion() ? 'auto' : 'smooth' });
  prevBtn.addEventListener('click', () => page(-1));
  nextBtn.addEventListener('click', () => page(1));

  function onScrollFrame() {
    ticking = false;
    const max = scroller.scrollWidth - scroller.clientWidth;
    const p = max > 0 ? scroller.scrollLeft / max : 0;
    bar.style.setProperty('--p', (0.08 + p * 0.92).toFixed(3));
    const atStart = scroller.scrollLeft <= 2;
    const atEnd = scroller.scrollLeft >= max - 2;
    prevBtn.disabled = atStart;
    nextBtn.disabled = atEnd;
    scroller.classList.toggle('at-start', atStart);
    scroller.classList.toggle('at-end', atEnd);
    if (!finePointer()) setActive(nearestCenter());
  }
  scroller.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(onScrollFrame);
      }
      if (!finePointer()) {
        clearTimeout(settleTimer);
        settleTimer = setTimeout(() => centerOn(active), 160);
      }
    },
    { passive: true },
  );
  window.addEventListener('resize', () => requestAnimationFrame(onScrollFrame));

  setActive(0, { swing: false });
  if (!finePointer()) centerOn(0, 'auto');
  onScrollFrame();
}
