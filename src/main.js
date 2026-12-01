import '@fontsource/yeseva-one/400.css';
import '@fontsource-variable/josefin-sans';

import './styles/base.css';
import './styles/header.css';
import './styles/hero.css';
import './styles/rack.css';
import './styles/sections.css';
import './styles/standard.css';
import './styles/details.css';
import './styles/reveal.css';
import './styles/gallery.css';
import './styles/gallery-shapes.css';
import './styles/marquee.css';

import * as header from './sections/header.js';
import * as hero from './sections/hero.js';
import * as rack from './sections/rack.js';
import * as film from './sections/film.js';
import * as standard from './sections/standard.js';
import * as gallery from './sections/gallery.js';
import * as details from './sections/details.js';
import * as reveal from './sections/reveal.js';
import * as contact from './sections/contact.js';

header.init();
hero.init();
rack.init();
film.init();
standard.init();
gallery.init();
details.init();
reveal.init();
contact.init();

// The process stitch line sews itself in once, when the steps come into view.
const steps = document.querySelector('.steps');
if (steps) {
  const io = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) {
        steps.classList.add('is-in');
        io.disconnect();
      }
    },
    { threshold: 0.35 },
  );
  io.observe(steps);
}

document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = String(new Date().getFullYear())));
