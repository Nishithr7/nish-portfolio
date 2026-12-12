import './styles.css';
// fonts are bundled with the site (no Google Fonts request)
import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/600.css';
import '@fontsource/space-grotesk/700.css';

import { findGalaxy, type Galaxy } from './data/galaxies';
import type { OrbView } from './scene/galaxy';
import { createUniverse } from './scene/universe';
import { createSystemIndex, indexReservedSpace } from './ui/system-index';

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;

const body = document.body;
const hud = $('.hud');
const hudName = $('.hud__name');
const hudTag = $('.hud__tag');
const fade = $('.fade');
const navLinks = [...document.querySelectorAll<HTMLButtonElement>('.topnav__link')];

const lowPower = matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

let current: Galaxy['id'] | null = null;

const showGalaxyUI = (id: string | null) => {
  const g = findGalaxy(id);
  current = g?.id ?? null;
  body.classList.toggle('in-galaxy', !!g);
  hud.hidden = !g;
  body.style.setProperty('--hue', g?.hue ?? '#EDEBE6');
  if (g) {
    hudName.textContent = g.name;
    hudTag.textContent = g.tagline;
    const view = universe.view(g.id);
    if (view) index.show(view);
  } else index.hide();
  for (const link of navLinks) {
    if ((link.dataset.g || null) === current) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
};

const openGalaxy = (id: Galaxy['id'], push = true) => {
  if (id === current) return;
  if (push) history.pushState({ g: id }, '', `?g=${id}`);
  inHero = false;
  body.classList.remove('in-hero');
  showGalaxyUI(id);
  universe.enterGalaxy(id);
  lockStage();
};

const selectBody = (orb: OrbView) => {
  body.classList.add('is-leaving');
  universe.diveTo(orb, () => {
    fade.classList.add('is-on');
    setTimeout(
      () => {
        location.href = `project.html?g=${orb.galaxy.data.id}&p=${orb.body.slug}`;
      },
      reducedMotion ? 0 : 450,
    );
  });
};

let inHero = false;
let stageLock = 0;

const lockStage = () => {
  stageLock = performance.now() + (reducedMotion ? 300 : 1400);
};

const showHero = (instant = false, push = true) => {
  if (inHero) return;
  if (push && current !== null) history.pushState({}, '', location.pathname);
  inHero = true;
  body.classList.add('in-hero');
  showGalaxyUI(null);
  universe.showHero(instant);
  lockStage();
};

const index = createSystemIndex($('.system-index'), {
  onHover: (orb) => universe.highlightBody(orb),
  onSelect: selectBody,
});

const universe = createUniverse({
  canvas: $('#scene'),
  labelRoot: $('.labels'),
  lowPower,
  reducedMotion,
  onSelectGalaxy: openGalaxy,
  onZoomOut: () => showHero(),
  onSelectBody: selectBody,
  onHoverBody: (orb) => index.setActive(orb),
  reservedSpace: indexReservedSpace,
});

for (const link of navLinks) {
  link.addEventListener('click', () => {
    const g = findGalaxy(link.dataset.g ?? null);
    if (g) openGalaxy(g.id);
    else showHero();
  });
}

$('.hud__back').addEventListener('click', () => showHero());
$('.logo').addEventListener('click', (e) => {
  e.preventDefault();
  showHero();
});
$('.hero__cta').addEventListener('click', () => openGalaxy('work'));
$('.hero__scroll').addEventListener('click', () => openGalaxy('work'));

// hero -> Work by scroll/swipe/key; back up to the hero from any galaxy (galaxy view zooms with its own wheel)
const step = (dir: 1 | -1) => {
  if (performance.now() < stageLock) return;
  if (dir > 0 && inHero) openGalaxy('work');
  else if (dir < 0 && !inHero) showHero();
};
let wheelAcc = 0;
window.addEventListener(
  'wheel',
  (e) => {
    if (current !== null) return;
    wheelAcc = Math.sign(e.deltaY) === Math.sign(wheelAcc) ? wheelAcc + e.deltaY : e.deltaY;
    if (Math.abs(wheelAcc) > 40) {
      step(wheelAcc > 0 ? 1 : -1);
      wheelAcc = 0;
    }
  },
  { passive: true },
);
let touchY: number | null = null;
window.addEventListener('touchstart', (e) => (touchY = e.touches[0].clientY), { passive: true });
window.addEventListener('touchend', (e) => {
  // only the hero listens to swipes; inside a galaxy, drags orbit the camera
  if (touchY === null || !inHero) return;
  const dy = e.changedTouches[0].clientY - touchY;
  touchY = null;
  if (Math.abs(dy) > 50) step(dy < 0 ? 1 : -1);
});
window.addEventListener('keydown', (e) => {
  const onButton = (e.target as HTMLElement).tagName === 'BUTTON';
  if (e.key === 'Escape') showHero();
  else if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !onButton)) step(1);
  else if (e.key === 'ArrowUp' || e.key === 'PageUp') step(-1);
});

// rotating greeting, as on nishdesign.space
const greetings = [
  'Hey!', 'Hola!', 'Bonjour!', 'Ciao!', 'Hallo!', 'Olá!', 'Привет!', 'こんにちは!', '안녕!',
  '你好!', 'नमस्ते!', 'ہیلو!', 'Merhaba!', 'Sawubona!', 'Hej!', 'Ahoj!', 'Xin chào!', 'สวัสดี!',
];
const hi = $('.hero__hi');
let greet = 0;
setInterval(() => {
  hi.classList.add('is-out');
  setTimeout(() => {
    greet = (greet + 1) % greetings.length;
    hi.textContent = greetings[greet];
    hi.classList.remove('is-out');
    hi.classList.add('is-in');
    void hi.offsetWidth;
    hi.classList.remove('is-in');
  }, 400);
}, 3000);

window.addEventListener('popstate', () => {
  const g = findGalaxy(new URLSearchParams(location.search).get('g'));
  if (g) openGalaxy(g.id, false);
  else showHero(false, false);
});

// restore state on back-navigation from a project page (bfcache)
window.addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  body.classList.remove('is-leaving');
  fade.classList.remove('is-on');
  const g = findGalaxy(new URLSearchParams(location.search).get('g'));
  if (g) universe.enterGalaxy(g.id, true);
});

const initial = findGalaxy(new URLSearchParams(location.search).get('g'));
showGalaxyUI(initial?.id ?? null);
if (initial) universe.enterGalaxy(initial.id, true);
else showHero(true);

requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add('is-ready')));
