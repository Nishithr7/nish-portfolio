import type { GalaxyView, OrbView } from '../scene/galaxy';
import { coverURL } from '../scene/covers';

const stripQuery = matchMedia('(max-width: 640px)');

/** Project list for the current system: side panel on desktop, swipe strip on phones. */
export const createSystemIndex = (
  root: HTMLElement,
  { onHover, onSelect }: { onHover: (orb: OrbView | null) => void; onSelect: (orb: OrbView) => void },
) => {
  const title = root.querySelector('.system-index__title') as HTMLElement;
  const list = root.querySelector('.system-index__list') as HTMLElement;
  let rows = new Map<OrbView, HTMLElement>();
  let frame = 0;

  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string) => {
    const n = document.createElement(tag);
    n.className = cls;
    if (text) n.textContent = text;
    return n;
  };

  // on the strip, the card nearest the centre drives the highlighted planet
  const syncToScroll = () => {
    frame = 0;
    if (!stripQuery.matches || root.hidden) return;
    const mid = list.getBoundingClientRect().left + list.clientWidth / 2;
    let best: OrbView | null = null;
    let bestDist = Infinity;
    for (const [orb, row] of rows) {
      const r = row.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - mid);
      if (d < bestDist) {
        bestDist = d;
        best = orb;
      }
    }
    onHover(best);
  };
  list.addEventListener('scroll', () => {
    if (!frame) frame = requestAnimationFrame(syncToScroll);
  });

  return {
    show(view: GalaxyView) {
      title.textContent = `${view.data.name} system`;
      list.replaceChildren();
      rows = new Map();
      view.orbs.forEach((orb, i) => {
        const li = el('li', 'system-index__item');
        const btn = el('button', 'system-index__row');
        btn.type = 'button';

        const img = el('img', 'system-index__thumb');
        img.src = coverURL(view.data, orb.body, i);
        img.alt = '';
        img.loading = 'lazy';

        const text = el('span', 'system-index__text');
        text.append(
          el('span', 'system-index__num', `0${i + 1}`),
          el('span', 'system-index__name', orb.body.title),
          el('span', 'system-index__tag', orb.body.tagline ?? orb.body.blurb),
        );
        btn.append(img, text);

        btn.addEventListener('click', () => onSelect(orb));
        btn.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && onHover(orb));
        btn.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && onHover(null));
        btn.addEventListener('focus', () => onHover(orb));
        btn.addEventListener('blur', () => onHover(null));

        li.append(btn);
        list.append(li);
        rows.set(orb, btn);
      });
      root.hidden = false;
      list.scrollLeft = 0;
      requestAnimationFrame(syncToScroll);
    },
    hide() {
      root.hidden = true;
    },
    setActive(orb: OrbView | null) {
      for (const [o, row] of rows) row.classList.toggle('is-active', o === orb);
    },
  };
};

/** Space the index occupies, so the camera can frame the system beside it. */
export const indexReservedSpace = () =>
  stripQuery.matches ? { side: 0, bottom: 150 } : { side: Math.min(340, window.innerWidth * 0.32), bottom: 0 };
