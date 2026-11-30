// Soft radial-mask reveal. Used by the hero stage, the hero text and the final section.
// Writes --x --y (px, relative to each target), --r (px), --o (0..1 fade) and --g (0..1 grow)
// onto every target. The CSS decides what the numbers draw.
import { loop, trackPointer } from './pointer.js';
import { clamp, ease, smoothK, watchVisible } from './motion.js';

export function createRevealMask({
  area,
  targets,
  radius = 170,
  smoothing = 0.16,
  fade = 300,
  idlePath = null, // (now, w, h) => {x, y} in area px; null disables idle drift/wander
  idleDelay = 1500,
}) {
  const ptr = trackPointer(area);
  const st = { x: 0, y: 0, alpha: 0, grow: 0, rFull: 0, sweep: null, visible: true, placed: false, drawn: false };

  const stopWatch = watchVisible(area, (v) => (st.visible = v), '50px');

  // Layout reads are cached: they only change on scroll / resize, never per pointer frame.
  let dirty = true;
  let ar = null;
  let rects = [];
  const markDirty = () => (dirty = true);
  window.addEventListener('scroll', markDirty, { passive: true });
  window.addEventListener('resize', markDirty);
  const ro = new ResizeObserver(markDirty);
  ro.observe(area);
  if (document.fonts) document.fonts.ready.then(markDirty);

  const tick = (dt, now) => {
    if (!st.visible) return;
    if (dirty) {
      ar = area.getBoundingClientRect();
      rects = targets.map((t) => t.getBoundingClientRect());
      if (st.sweep) st.sweep.rect = st.sweep.el.getBoundingClientRect();
      dirty = false;
    }
    let tx = st.x;
    let ty = st.y;
    let aT = 0;
    let snap = false;

    if (st.sweep) {
      const sw = st.sweep;
      if (sw.t0 === null) {
        sw.t0 = now;
        sw.rect = sw.el.getBoundingClientRect();
      }
      const t = clamp((now - sw.t0) / sw.dur);
      const er = sw.rect;
      const r = typeof radius === 'function' ? radius() : radius;
      const x0 = er.left - ar.left - r * 0.4;
      const x1 = er.right - ar.left + r * 0.4;
      tx = x0 + (x1 - x0) * ease(t);
      ty = er.top - ar.top + er.height / 2;
      aT = 1;
      snap = t === 0 || !st.placed;
      if (t >= 1) st.sweep = null;
    } else if (ptr.inside) {
      tx = ptr.x;
      ty = ptr.y;
      aT = 1;
      if (ptr.snap) {
        snap = true;
        ptr.snap = false;
      }
    } else if (idlePath && now - ptr.leftAt > idleDelay) {
      const p = idlePath(now, ar.width, ar.height);
      tx = p.x;
      ty = p.y;
      aT = 1;
    }
    if (st.grow > 0) aT = 1;

    if (!st.placed || snap) {
      st.x = tx;
      st.y = ty;
      st.placed = true;
    } else {
      const k = smoothK(smoothing, dt);
      st.x += (tx - st.x) * k;
      st.y += (ty - st.y) * k;
    }

    const step = dt / fade;
    st.alpha = aT > st.alpha ? Math.min(aT, st.alpha + step) : Math.max(aT, st.alpha - step);

    if (st.alpha === 0 && st.grow === 0) {
      if (!st.drawn) return;
      st.drawn = false;
    } else st.drawn = true;

    const r0 = typeof radius === 'function' ? radius() : radius;
    const r = r0 + (Math.max(st.rFull, r0) - r0) * st.grow;
    for (let i = 0; i < targets.length; i++) {
      const el = targets[i];
      const rect = rects[i];
      el.style.setProperty('--x', (st.x - (rect.left - ar.left)).toFixed(1) + 'px');
      el.style.setProperty('--y', (st.y - (rect.top - ar.top)).toFixed(1) + 'px');
      el.style.setProperty('--r', r.toFixed(1) + 'px');
      el.style.setProperty('--o', st.alpha.toFixed(3));
      el.style.setProperty('--g', st.grow.toFixed(3));
    }
  };

  const remove = loop.add(tick);

  return {
    pointer: ptr,
    /** grow: 0..1, rFull: radius (px) that fully covers the target at grow = 1 */
    setGrow(g, rFull) {
      st.grow = g;
      if (rFull !== undefined) st.rFull = rFull;
    },
    get grow() {
      return st.grow;
    },
    /** one-shot colored spot sweeping across `el` left to right */
    sweep(el, dur = 1600) {
      st.sweep = { el, dur, t0: null };
    },
    destroy() {
      window.removeEventListener('scroll', markDirty);
      window.removeEventListener('resize', markDirty);
      ro.disconnect();
      remove();
      stopWatch();
      ptr.destroy();
    },
  };
}
