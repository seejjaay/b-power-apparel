// The standard: its four promises stitch and fade in (and replay when you scroll back), when the band scrolls into view.
import { replayOnView } from '../lib/inview.js';

export function init() {
  const section = document.querySelector('.standard');
  if (!section) return;
  replayOnView(section, 0.2);
}
