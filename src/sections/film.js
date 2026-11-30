// Full-bleed process video, looping and muted, with nothing on it to click.
// The <video> plays off-screen and its frames are painted onto a canvas. Browsers and extensions hang their
// own overlay buttons (picture-in-picture, skip, playback speed) on visible <video> elements, never on a canvas.
// Loads only when the section is near the viewport and plays only while visible. Keeps the animated
// stand-in if no source is set in catalog.js. With reduced motion on, it shows the first frame and stays still.
import { processVideo } from '../data/catalog.js';
import { reducedMotion } from '../lib/motion.js';

export function init() {
  const film = document.querySelector('.film');
  if (!film || !processVideo.src) return;
  const video = film.querySelector('.film-video');
  const canvas = film.querySelector('.film-canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  video.loop = true;
  video.muted = true;
  video.controls = false;
  video.disablePictureInPicture = true;
  video.disableRemotePlayback = true;
  // no media-key / lock-screen controls (skip, seek) for a background loop
  if ('mediaSession' in navigator) {
    ['play', 'pause', 'seekbackward', 'seekforward', 'seekto', 'previoustrack', 'nexttrack'].forEach((a) => {
      try {
        navigator.mediaSession.setActionHandler(a, null);
      } catch {}
    });
  }

  let loaded = false;
  let visible = false;
  let painting = false;

  const paint = () => {
    if (video.readyState < 2 || !video.videoWidth) return;
    if (canvas.width !== video.videoWidth) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  };
  const loop = () => {
    paint();
    if (visible && !video.paused) {
      if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(loop);
      else requestAnimationFrame(loop);
    } else painting = false;
  };
  const startPainting = () => {
    if (painting) return;
    painting = true;
    loop();
  };

  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        if (!loaded) {
          video.preload = 'auto';
          video.src = processVideo.src;
          loaded = true;
        }
        if (!reducedMotion()) video.play().catch(() => {});
      } else if (!video.paused) {
        video.pause();
      }
    },
    { rootMargin: '200px 0px' },
  ).observe(film);

  video.addEventListener('loadeddata', () => {
    paint();
    film.classList.add('has-video');
  });
  video.addEventListener('playing', startPainting);
}
