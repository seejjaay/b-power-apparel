import { loop } from './pointer.js';

const rmq = window.matchMedia('(prefers-reduced-motion: reduce)');
export const reducedMotion = () => rmq.matches;
export const onReducedChange = (fn) => {
  rmq.addEventListener('change', fn);
  return () => rmq.removeEventListener('change', fn);
};
export const isMobile = () => window.matchMedia('(max-width: 639px)').matches;

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** frame-rate independent smoothing factor from a per-60fps-frame ease */
export const smoothK = (ease, dt) => 1 - Math.pow(1 - ease, dt / 16.667);

// cubic-bezier(0.22, 1, 0.36, 1), solved numerically
function makeBezier(x1, y1, x2, y2) {
  const cx = 3 * x1,
    bx = 3 * (x2 - x1) - cx,
    ax = 1 - cx - bx;
  const cy = 3 * y1,
    by = 3 * (y2 - y1) - cy,
    ay = 1 - cy - by;
  const X = (t) => ((ax * t + bx) * t + cx) * t;
  const Y = (t) => ((ay * t + by) * t + cy) * t;
  const dX = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const e = X(t) - x;
      const d = dX(t);
      if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    return Y(clamp(t));
  };
}
export const ease = makeBezier(0.22, 1, 0.36, 1);

/** Tween on the shared loop. Returns a cancel function. */
export function tween({ from = 0, to = 1, duration = 600, easing = ease, onUpdate, onDone }) {
  let elapsed = 0;
  let remove = null;
  const cancel = () => remove && remove();
  remove = loop.add((dt) => {
    elapsed += dt;
    const t = clamp(elapsed / duration);
    onUpdate(lerp(from, to, easing(t)));
    if (t >= 1) {
      cancel();
      onDone && onDone();
    }
  });
  return cancel;
}

/** Calls cb(isVisible) whenever `el` enters or leaves the viewport. */
export function watchVisible(el, cb, margin = '100px') {
  const io = new IntersectionObserver((es) => cb(es[es.length - 1].isIntersecting), { rootMargin: margin });
  io.observe(el);
  return () => io.disconnect();
}

/** Seeded PRNG so generated layouts are stable between loads. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
