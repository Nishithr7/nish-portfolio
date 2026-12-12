import './project.css';
// fonts are bundled with the site (no Google Fonts request)
import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/600.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/space-mono/400.css';
import { findGalaxy, type CaseStudy, type Figure, type Video } from '../data/galaxies';

const params = new URLSearchParams(location.search);
const galaxy = findGalaxy(params.get('g'));
const index = galaxy?.bodies.findIndex((b) => b.slug === params.get('p')) ?? -1;
const body = galaxy && index >= 0 ? galaxy.bodies[index] : undefined;

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;

/** Small DOM helper: text is always set with textContent, never as markup. */
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};

const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;
const isExternal = (href: string) => /^https?:\/\//.test(href);

const figure = (f: Figure) => {
  const fig = el('figure', `study__figure${f.natural ? ' study__figure--natural' : ''}`);
  const img = el('img');
  img.src = asset(f.src);
  img.alt = f.alt;
  img.loading = 'lazy';
  img.decoding = 'async';
  fig.append(img);
  if (f.caption) fig.append(el('figcaption', '', f.caption));
  return fig;
};

const figureGroup = (figs: Figure[]) => {
  const group = el('div', `study__figures${figs.length > 1 ? ' study__figures--pair' : ''}`);
  figs.forEach((f) => group.append(figure(f)));
  return group;
};

const video = (v: Video) => {
  const fig = el('figure', 'study__demo study__video');
  const frame = el('iframe', 'study__frame study__frame--video');
  frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.youtube)}?rel=0`;
  frame.title = v.title;
  frame.loading = 'lazy';
  frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  fig.append(frame);
  if (v.caption) fig.append(el('figcaption', '', v.caption));
  return fig;
};

function renderCaseStudy(study: CaseStudy) {
  const root = $('.page__study');

  if (study.summary) {
    const dl = el('dl', 'study__summary');
    const rows: [string, string][] = [
      ['The question', study.summary.question],
      ['What I built', study.summary.built],
    ];
    for (const [label, value] of rows) {
      const row = el('div', 'study__summary-row');
      row.append(el('dt', '', label), el('dd', '', value));
      dl.append(row);
    }
    root.append(dl);
  }

  if (study.meta?.length) {
    const dl = el('dl', 'study__meta');
    for (const m of study.meta) {
      const item = el('div', 'study__meta-item');
      item.append(el('dt', '', m.label), el('dd', '', m.value));
      dl.append(item);
    }
    root.append(dl);
  }

  if (study.tags?.length) {
    const ul = el('ul', 'study__tags');
    study.tags.forEach((t) => ul.append(el('li', '', t)));
    root.append(ul);
  }

  if (study.links?.length) {
    const nav = el('div', 'study__links');
    for (const l of study.links) {
      const a = el('a', 'study__link', `${l.label} ↗`);
      a.href = isExternal(l.href) ? l.href : asset(l.href);
      if (isExternal(l.href)) {
        a.target = '_blank';
        a.rel = 'noopener';
      }
      nav.append(a);
    }
    root.append(nav);
  }

  if (study.video) root.append(video(study.video));

  if (study.hero) {
    const hero = figureGroup([study.hero]);
    hero.classList.add('study__figures--hero');
    root.append(hero);
  }

  if (study.demo) {
    const fig = el('figure', 'study__demo');
    const frame = el('iframe', 'study__frame');
    frame.src = asset(study.demo.src);
    frame.title = study.demo.title;
    frame.loading = 'lazy';
    frame.allow = 'clipboard-write';
    fig.append(frame);
    if (study.demo.caption) fig.append(el('figcaption', '', study.demo.caption));
    root.append(fig);

    // the embedded page reports its height so the frame never scrolls
    addEventListener('message', (e) => {
      if (e.source !== frame.contentWindow) return;
      const h = (e.data as { type?: string; height?: number }) ?? {};
      if (h.type === 'embed-height' && typeof h.height === 'number') frame.style.height = `${Math.ceil(h.height) + 2}px`; // + 1px border top and bottom
    });
  }

  for (const s of study.sections ?? []) {
    const sec = el('section', 'study__section');
    sec.append(el('h2', 'study__heading', s.heading));
    s.paragraphs.forEach((p) => sec.append(el('p', '', p)));
    if (s.code) {
      const pre = el('pre', 'study__code');
      pre.append(el('code', '', s.code));
      sec.append(pre);
    }
    root.append(sec);
    if (s.figures?.length) root.append(figureGroup(s.figures));
    s.videos?.forEach((v) => root.append(video(v)));
  }

  if (study.related?.length) {
    const sec = el('section', 'study__section');
    sec.append(el('h2', 'study__heading', 'Related work'));
    const ul = el('ul', 'study__list');
    for (const r of study.related) {
      const li = el('li');
      const title = el(r.href ? 'a' : 'cite', 'study__list-title', r.title);
      if (r.href && title instanceof HTMLAnchorElement) {
        title.href = r.href;
        title.target = '_blank';
        title.rel = 'noopener';
      }
      li.append(title, el('span', 'study__list-by', ` ${r.by}${r.year ? `, ${r.year}` : ''}`), el('p', '', r.note));
      ul.append(li);
    }
    sec.append(ul);
    root.append(sec);
  }

  if (study.credits?.length) {
    const sec = el('section', 'study__section');
    sec.append(el('h2', 'study__heading', 'Credits'));
    const dl = el('dl', 'study__credits');
    for (const c of study.credits) {
      const row = el('div', 'study__credits-row');
      row.append(el('dt', '', c.name), el('dd', '', c.role));
      dl.append(row);
    }
    sec.append(dl);
    root.append(sec);
  }

  if (study.tech?.length) {
    const sec = el('section', 'study__section');
    sec.append(el('h2', 'study__heading', 'Built with'));
    const ul = el('ul', 'study__tags');
    study.tech.forEach((t) => ul.append(el('li', '', t)));
    sec.append(ul);
    root.append(sec);
  }
}

if (galaxy && body) {
  document.title = `${body.title} — Nish`;
  document.body.style.setProperty('--hue', galaxy.hue);
  $('.page__back').setAttribute('href', `./?g=${galaxy.id}`);
  $('.page__back').innerHTML = `&larr; Back to ${galaxy.name}`;
  $('.page__kicker').textContent = `${galaxy.name} / 0${index + 1}`;
  $('.page__title').textContent = body.title;
  $('.page__blurb').textContent = body.blurb;
  if (body.caseStudy) {
    document.body.classList.add('page--study');
    renderCaseStudy(body.caseStudy);
  }

  const pager = $('.page__pager');
  const prev = galaxy.bodies[(index + galaxy.bodies.length - 1) % galaxy.bodies.length];
  const next = galaxy.bodies[(index + 1) % galaxy.bodies.length];
  pager.innerHTML = `
    <a href="?g=${galaxy.id}&p=${prev.slug}">&larr; ${prev.title}</a>
    <a href="?g=${galaxy.id}&p=${next.slug}">${next.title} &rarr;</a>`;
} else {
  $('.page__kicker').textContent = 'Signal lost';
  $('.page__title').textContent = 'Lost in space';
  $('.page__blurb').textContent = "This planet doesn't exist (yet).";
}

// painted speckle sky, drawn once
const canvas = $<HTMLCanvasElement>('.page__sky');
const draw = () => {
  const dpr = Math.min(devicePixelRatio, 1.5);
  const w = innerWidth;
  const h = innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(dpr, dpr);
  const n = Math.round((w * h) / 2500);
  for (let i = 0; i < n; i++) {
    const r = Math.random() ** 4 * 1.4 + 0.35;
    ctx.globalAlpha = 0.15 + Math.random() ** 3 * 0.85;
    ctx.fillStyle = ['#F8F7FF', '#FFF4EA', '#CAD7FF', '#FFD2A1'][Math.floor(Math.random() * 4)];
    ctx.beginPath();
    ctx.arc(Math.random() * w, Math.random() * h, r, 0, Math.PI * 2);
    ctx.fill();
  }
};
draw();
addEventListener('resize', draw);
