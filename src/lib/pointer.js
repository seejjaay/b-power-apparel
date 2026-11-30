// One shared rAF loop for every pointer-follow / looping effect, plus a pointer tracker.
const subs = new Set();
let raf = 0;
let last = 0;

function frame(now) {
  const dt = Math.min(now - last, 64);
  last = now;
  subs.forEach((fn) => fn(dt, now));
  raf = subs.size && !document.hidden ? requestAnimationFrame(frame) : 0;
}

function start() {
  if (!raf && subs.size && !document.hidden) {
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  } else start();
});

export const loop = {
  /** fn(dt, now) is called every frame. Returns a remove function. */
  add(fn) {
    subs.add(fn);
    start();
    return () => subs.delete(fn);
  },
};

/**
 * Tracks the pointer relative to `area`. Mouse: inside while hovering.
 * Touch/pen: inside only while pressed. `snap` is true on the first sample of a new
 * interaction so consumers can jump instead of gliding; consumers clear it.
 */
export function trackPointer(area) {
  const s = {
    x: 0,
    y: 0,
    nx: 0,
    ny: 0,
    inside: false,
    touching: false,
    type: 'mouse',
    snap: false,
    leftAt: -Infinity,
    downX: 0,
    downY: 0,
    moved: 0,
  };

  const setPos = (e) => {
    const r = area.getBoundingClientRect();
    s.x = e.clientX - r.left;
    s.y = e.clientY - r.top;
    s.nx = r.width ? (s.x / r.width) * 2 - 1 : 0;
    s.ny = r.height ? (s.y / r.height) * 2 - 1 : 0;
  };

  const enter = (e) => {
    if (!s.inside) s.snap = true;
    s.inside = true;
    s.type = e.pointerType;
    setPos(e);
  };
  const leave = () => {
    s.inside = false;
    s.touching = false;
    s.leftAt = performance.now();
  };

  const onMove = (e) => {
    if (e.pointerType === 'mouse') enter(e);
    else if (s.touching) {
      setPos(e);
      s.moved = Math.max(s.moved, Math.hypot(e.clientX - s.downX, e.clientY - s.downY));
    }
  };
  const onDown = (e) => {
    if (e.pointerType === 'mouse') return;
    s.touching = true;
    s.downX = e.clientX;
    s.downY = e.clientY;
    s.moved = 0;
    enter(e);
  };
  const onUp = (e) => {
    if (e.pointerType === 'mouse') return;
    leave();
  };
  const onLeave = (e) => {
    if (e.pointerType === 'mouse') leave();
  };

  area.addEventListener('pointermove', onMove, { passive: true });
  area.addEventListener('pointerdown', onDown, { passive: true });
  area.addEventListener('pointerup', onUp, { passive: true });
  area.addEventListener('pointercancel', onUp, { passive: true });
  area.addEventListener('pointerleave', onLeave, { passive: true });

  s.destroy = () => {
    area.removeEventListener('pointermove', onMove);
    area.removeEventListener('pointerdown', onDown);
    area.removeEventListener('pointerup', onUp);
    area.removeEventListener('pointercancel', onUp);
    area.removeEventListener('pointerleave', onLeave);
  };
  return s;
}
