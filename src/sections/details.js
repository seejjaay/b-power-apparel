// The order details fade up (and again when you scroll back), when the section scrolls into view.
import { replayOnView } from '../lib/inview.js';

export function init() {
  const section = document.querySelector('.details');
  if (!section) return;
  replayOnView(section, 0.12);
}
