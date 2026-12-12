import { PerspectiveCamera, Vector3 } from 'three';

export type Label = {
  el: HTMLButtonElement;
  anchor: (out: Vector3) => Vector3;
  visible: boolean;
};

const v = new Vector3();

export const createLabel = (
  root: HTMLElement,
  className: string,
  html: string,
  anchor: Label['anchor'],
  onClick: () => void,
  onHover: (on: boolean) => void,
): Label => {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `label ${className}`;
  el.innerHTML = html;
  el.addEventListener('click', onClick);
  el.addEventListener('pointerenter', () => onHover(true));
  el.addEventListener('pointerleave', () => onHover(false));
  el.addEventListener('focus', () => onHover(true));
  el.addEventListener('blur', () => onHover(false));
  root.appendChild(el);
  return { el, anchor, visible: false };
};

export const positionLabels = (labels: Label[], camera: PerspectiveCamera, w: number, h: number) => {
  for (const l of labels) {
    l.anchor(v).project(camera);
    const onScreen = l.visible && v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2;
    l.el.classList.toggle('is-visible', onScreen);
    l.el.tabIndex = onScreen ? 0 : -1;
    if (!onScreen) continue;
    const x = (v.x * 0.5 + 0.5) * w;
    const y = (-v.y * 0.5 + 0.5) * h;
    l.el.classList.toggle('is-flipped', x > w * 0.62);
    l.el.style.setProperty('--x', `${x.toFixed(1)}px`);
    l.el.style.setProperty('--y', `${y.toFixed(1)}px`);
  }
};
