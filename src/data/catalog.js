// Everything the hero, rack and video read. Swap placeholder paths for real assets here.
// Hero images: a blank and the printed version of the same photo, same size and framing, transparent
// background, so the reveal lines up exactly. Real garments come from scripts/garment_blank.py
// (studio photos) and scripts/jersey_*.py; `ratio` is the image's width / height.

const P = '/placeholders';

// Each card colour is picked so both the plain blank and the print stand out against it. `ink` is text on that card, `accent` is buttons.
export const heroSlides = [
  {
    id: 'tee',
    name: 'Sublimation tees',
    blurb: 'Wear the whole design. Edge-to-edge sublimation that won’t crack, peel or fade, wash after wash, for team runs, events and everyday fits.',
    features: ['Edge-to-edge print', 'Contrast sleeves', 'Names and numbers'],
    plain: '/hero/tee-blank.webp',
    print: '/hero/tee-print.webp',
    ratio: 518 / 605,
    bg: '#DCD3C6', // bone: a red blank and a black print both read on it
    ink: '#14110B',
    accent: '#14110B',
    accentInk: '#F7D774',
  },
  {
    id: 'jersey',
    name: 'Basketball jerseys',
    blurb: 'Hit the court looking like a pro squad. Fully sublimated jerseys in any colorway, with every player’s name and number printed right in.',
    features: ['Full sublimation', 'Names and numbers', 'Breathable mesh'],
    plain: '/hero/jersey-blank.webp',
    print: '/hero/jersey-print.webp',
    ratio: 623 / 996,
    bg: '#6C7782', // steel: cool against the gold blank, keeps the black panels visible
    ink: '#F7F3EA',
    accent: '#F2B705',
    accentInk: '#0E0C08',
  },
  {
    id: 'polo',
    name: 'Sublimated polos',
    blurb: 'Your school, department or org, worn with pride. All-over prints with the collar, buttons and tipping matched to your colors.',
    features: ['All-over print', 'Contrast collar tipping', 'Department and org shirts'],
    plain: '/hero/polo-blank.webp',
    print: '/hero/polo-print.webp',
    ratio: 878 / 1000,
    bg: '#B7C3D9', // pale blue: navy blank and cream print both stand out
    ink: '#14182B',
    accent: '#14182B',
    accentInk: '#F2CF6A',
  },
  {
    id: 'longsleeve',
    name: 'Long sleeves',
    blurb: 'Long race days, bright sun, steady wind. Covered and still looking sharp, with cuff-to-cuff prints on light fabric.',
    features: ['Cuff-to-cuff print', 'Full arm coverage', 'Lightweight fabric'],
    plain: '/hero/longsleeve-blank.webp',
    print: '/hero/longsleeve-print.webp',
    ratio: 756 / 1000,
    bg: '#C8A87C', // tan: dark green blank and white print both stand out
    ink: '#1E1A10',
    accent: '#24402E',
    accentInk: '#E8F3E4',
  },
];

// Real garments from past orders, cut out by scripts/rack_cutout.py (480x520, top-aligned).
export const rackItems = [
  { id: 'pickle', name: 'Pickle High tee', kind: 'Pickleball club', img: '/rack/pickle.webp' },
  { id: 'stem', name: 'STEM zip polo', kind: 'School organisation', img: '/rack/stem.webp' },
  { id: 'vibes', name: 'Good Vibes singlet', kind: 'Fun-run singlet', img: '/rack/vibes.webp' },
  { id: 'dragon', name: 'Unity dragon tee', kind: 'Team tee', img: '/rack/dragon.webp' },
  { id: 'phoenix', name: 'Phoenix polo', kind: 'School polo', img: '/rack/phoenix.webp' },
  { id: 'mariano', name: 'Grade rep polo', kind: 'High school polo', img: '/rack/mariano.webp' },
  { id: 'hope', name: 'Run for Hope singlet', kind: 'Charity run', img: '/rack/hope.webp' },
  { id: 'alc', name: 'Endurance team singlet', kind: 'Triathlon team', img: '/rack/alc.webp' },
  { id: 'flores', name: 'Team Flores tee', kind: 'Multisports team', img: '/rack/flores.webp' },
  { id: 'kargado', name: 'Kargado long sleeve', kind: 'Company shirt', img: '/rack/kargado.webp' },
  { id: 'rusi', name: 'Rusi Ballers jersey', kind: 'Ball club', img: '/rack/rusi.webp' },
  { id: 'pandi', name: 'Pandi Patubig singlet', kind: 'Running club', img: '/rack/pandi.webp' },
  { id: 'grind', name: 'Daily Grind hoodie', kind: 'Hooded long sleeve', img: '/rack/grind.webp' },
];

// The process film. Drop an mp4 in /public/media and set `src`; until then the section shows
// an animated stand-in. Keep it short, muted and under ~8 MB (it loops in the background).
// The source film is portrait, so this is a 16:9 crop of its middle band (crop=720:405:0:437 in ffmpeg),
// upscaled to 1280x720, audio removed. Re-run that crop if the film changes.
export const processVideo = {
  src: '/media/process.mp4',
  poster: '/media/process-poster.jpg',
};
