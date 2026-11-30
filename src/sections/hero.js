// Hero: a garment switcher on a color-changing card, plus the Mystique reveal —
// the garment sits as a blank and the cursor uncovers the finished print.
import { heroSlides } from '../data/catalog.js';
import { createRevealMask } from '../lib/reveal-mask.js';
import { reducedMotion, isMobile, tween, ease } from '../lib/motion.js';

const pad = (n) => String(n).padStart(2, '0');
const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';

export function init() {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const root = document.documentElement;
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const wrap = hero.querySelector('.stage-wrap');
  const stage = hero.querySelector('.stage');
  const art = stage.querySelector('.stage-art');
  const base = art.querySelector('.layer.base');
  const reveal = art.querySelector('.layer.reveal');
  const floor = wrap.querySelector('.stage-floor');
  const nameEl = hero.querySelector('.hero-name');
  const blurbEl = hero.querySelector('.hero-blurb');
  const featEl = hero.querySelector('.hero-features');
  const srEl = hero.querySelector('.hero-sr');
  const countNow = hero.querySelector('.hero-count-now');
  const countOf = hero.querySelector('.hero-count-of');
  const thumbsEl = hero.querySelector('.hero-thumbs');
  const n = heroSlides.length;
  let index = 0;

  // Warm the cache so a switch never waits on the network.
  heroSlides.forEach((s) =>
    [s.plain, s.print].forEach((src) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
    }),
  );

  // ---- Reveal: soft circle over the blank; idles on its own path until someone hovers ----
  const mask = createRevealMask({
    area: wrap,
    targets: [stage],
    radius: () => (isMobile() ? 92 : 148),
    smoothing: 0.14,
    idleDelay: 1400,
    idlePath: (now, w, h) =>
      reducedMotion()
        ? { x: w * 0.5, y: h * 0.48 }
        : {
            x: w * (0.5 + 0.22 * Math.sin(now * 0.00052)),
            y: h * (0.5 + 0.2 * Math.sin(now * 0.00078 + 1.1)),
          },
  });
  // Reduced motion: no drifting circle; it appears only under the pointer.
  if (reducedMotion()) mask.pointer.leftAt = performance.now() + 1e9;

  let revealed = false;
  let cancelGrow = null;
  const fullRadius = () => {
    const r = stage.getBoundingClientRect();
    return Math.hypot(r.width, r.height) * 1.2;
  };
  const labelStage = () =>
    stage.setAttribute(
      'aria-label',
      revealed ? `${heroSlides[index].name}: show the blank` : `${heroSlides[index].name}: show the full print`,
    );

  function setRevealed(next, instant = false) {
    revealed = next;
    stage.setAttribute('aria-pressed', String(next));
    wrap.dataset.state = next ? 'revealed' : 'plain';
    labelStage();
    if (cancelGrow) cancelGrow();
    cancelGrow = null;
    if (!next) stage.classList.remove('is-revealed'); // mask returns before it shrinks
    if (instant) {
      mask.setGrow(next ? 1 : 0, fullRadius());
      if (next) stage.classList.add('is-revealed');
      return;
    }
    cancelGrow = tween({
      from: mask.grow,
      to: next ? 1 : 0,
      duration: 600,
      easing: ease,
      onUpdate: (g) => mask.setGrow(g, fullRadius()),
      onDone: () => {
        if (next) stage.classList.add('is-revealed');
        cancelGrow = null;
      },
    });
  }

  stage.addEventListener('click', () => {
    const p = mask.pointer;
    if (p.type !== 'mouse' && p.moved > 8) {
      p.moved = 0; // a drag across the garment, not a tap
      return;
    }
    setRevealed(!revealed);
  });
  window.addEventListener('resize', () => revealed && mask.setGrow(1, fullRadius()));

  // ---- Thumbnails ----
  const thumbs = heroSlides.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'thumb';
    b.setAttribute('aria-label', `Show ${s.name}`);
    b.innerHTML = `<img src="${s.print}" alt="" width="400" height="460" decoding="async" draggable="false">`;
    b.addEventListener('click', () => go(i, i > index ? 1 : -1));
    thumbsEl.append(b);
    return b;
  });

  // ---- Slide state ----
  // Garment photos aren't all the same shape; the stage takes each one's own proportions.
  function setRatio(slide) {
    wrap.style.setProperty('--ar', String(slide.ratio ?? 400 / 460));
  }
  function paint(slide) {
    root.style.setProperty('--hero-bg', slide.bg);
    root.style.setProperty('--hero-ink', slide.ink);
    root.style.setProperty('--hero-accent', slide.accent);
    root.style.setProperty('--hero-accent-ink', slide.accentInk);
    if (themeMeta) themeMeta.setAttribute('content', slide.bg);
  }
  function writeDetail(slide, i) {
    nameEl.textContent = slide.name;
    blurbEl.textContent = slide.blurb;
    featEl.replaceChildren(
      ...slide.features.map((f) => {
        const li = document.createElement('li');
        li.textContent = f;
        return li;
      }),
    );
    countNow.textContent = pad(i + 1);
    thumbs.forEach((t, k) => t.setAttribute('aria-current', String(k === i)));
  }

  let seq = 0;
  function go(next, dir = 1) {
    next = (next + n) % n;
    if (next === index) return;
    const prev = heroSlides[index];
    const slide = heroSlides[next];
    const wasRevealed = revealed;
    const token = ++seq;
    index = next;

    paint(slide);
    setRatio(slide);
    srEl.textContent = `${slide.name}, ${next + 1} of ${n}`;

    if (reducedMotion()) {
      base.src = slide.plain;
      reveal.src = slide.print;
      setRevealed(false, true);
      writeDetail(slide, next);
      return;
    }

    // Where the corners of the hero card are, relative to the middle of the stage. The garment travels
    // there at a small scale: next goes out bottom right and comes in from top left; back reverses it.
    const card = hero.querySelector('.hero-card').getBoundingClientRect();
    const sr = wrap.getBoundingClientRect();
    const cx = sr.left + sr.width / 2;
    const cy = sr.top + sr.height / 2;
    const INSET = 40;
    const brX = card.right - cx - INSET;
    const brY = card.bottom - cy - INSET;
    const tlX = card.left - cx + INSET;
    const tlY = card.top - cy + INSET;
    const exit = dir > 0 ? [brX, brY] : [tlX, tlY];
    const enter = dir > 0 ? [tlX, tlY] : [brX, brY];
    const SMALL = 0.1;

    // Outgoing garment: a ghost copy shrinks and flies to its corner.
    wrap.querySelectorAll('.stage-ghost').forEach((g) => g.remove());
    const ghost = document.createElement('span');
    ghost.className = 'stage-ghost';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.innerHTML = `<img src="${wasRevealed ? prev.print : prev.plain}" alt="" draggable="false">`;
    const tilt = stage.style.transform || 'none';
    ghost.style.transform = tilt;
    wrap.append(ghost);
    ghost
      .animate(
        [
          { transform: `${tilt === 'none' ? '' : tilt} translate(0px, 0px) scale(1)`, opacity: 1 },
          { transform: `translate(${exit[0]}px, ${exit[1]}px) scale(${SMALL})`, opacity: 1, offset: 0.85 },
          { transform: `translate(${exit[0]}px, ${exit[1]}px) scale(${SMALL})`, opacity: 0 },
        ],
        { duration: 780, easing: 'cubic-bezier(0.45, 0, 0.2, 1)', fill: 'forwards' },
      )
      .finished.then(() => ghost.remove(), () => ghost.remove());

    // Incoming garment arrives from the opposite corner.
    base.src = slide.plain;
    reveal.src = slide.print;
    setRevealed(false, true);
    art.getAnimations().forEach((a) => a.cancel());
    art.animate(
      [
        { transform: `translate(${enter[0]}px, ${enter[1]}px) scale(${SMALL})`, opacity: 0 },
        { transform: `translate(${enter[0] * 0.92}px, ${enter[1] * 0.92}px) scale(${SMALL * 1.1})`, opacity: 1, offset: 0.08 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 1000, delay: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' },
    );
    floor.getAnimations().forEach((a) => a.cancel());
    floor.animate(
      [
        { opacity: 1, transform: 'scaleX(1)' },
        { opacity: 0.15, transform: 'scaleX(0.5)', offset: 0.4 },
        { opacity: 1, transform: 'scaleX(1)' },
      ],
      { duration: 1040, easing: 'ease-in-out' },
    );

    // Copy on the right swaps under a quick fade.
    const parts = [nameEl, blurbEl, featEl];
    parts.forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
    const outs = parts.map((el, k) =>
      el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-8px)' }], {
        duration: 200,
        delay: k * 30,
        easing: 'ease-in',
        fill: 'forwards',
      }),
    );
    Promise.all(outs.map((a) => a.finished))
      .then(() => {
        if (token !== seq) return;
        writeDetail(slide, next);
        outs.forEach((a) => a.cancel());
        parts.forEach((el, k) =>
          el.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], {
            duration: 640,
            delay: k * 70,
            easing: EASE_OUT,
            fill: 'backwards',
          }),
        );
      })
      .catch(() => {});
  }

  hero.querySelector('[data-hero-prev]').addEventListener('click', () => go(index - 1, -1));
  hero.querySelector('[data-hero-next]').addEventListener('click', () => go(index + 1, 1));

  // Arrow keys, only while focus is on the hero's own controls.
  hero.addEventListener('keydown', (e) => {
    if (!e.target.closest('.hero-ctrl, .hero-thumbs, .stage')) return;
    if (e.key === 'ArrowRight') go(index + 1, 1);
    else if (e.key === 'ArrowLeft') go(index - 1, -1);
    else return;
    e.preventDefault();
    if (e.target.classList.contains('thumb')) thumbs[index].focus();
  });

  // Start in sync with the data file, whatever the static HTML says.
  setRatio(heroSlides[0]);
  paint(heroSlides[0]);
  writeDetail(heroSlides[0], 0);
  countOf.textContent = '/' + pad(n);
  setRevealed(false, true);
}
