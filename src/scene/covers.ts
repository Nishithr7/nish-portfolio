import { CanvasTexture, SRGBColorSpace, TextureLoader, type Texture } from 'three';
import type { Body, Galaxy } from '../data/galaxies';

const W = 320;
const H = 200;
const canvases = new Map<string, HTMLCanvasElement>();
const textures = new Map<string, Texture>();
const loader = new TextureLoader();

const key = (g: Galaxy, b: Body) => `${g.id}/${b.slug}`;

/** Gouache-ish placeholder cover in the galaxy's hue with the project number. */
const paintPlaceholder = (g: Galaxy, index: number) => {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0B0C10');
  bg.addColorStop(1, '#1A1C22');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // soft pigment blobs
  for (let i = 0; i < 14; i++) {
    const x = Math.random() * W;
    const y = Math.random() * H;
    const r = 30 + Math.random() * 90;
    const blob = ctx.createRadialGradient(x, y, 0, x, y, r);
    blob.addColorStop(0, i % 3 === 0 ? '#EDEBE6' : g.hue);
    blob.addColorStop(1, 'transparent');
    ctx.globalAlpha = 0.25 + Math.random() * 0.35;
    ctx.fillStyle = blob;
    ctx.fillRect(0, 0, W, H);
  }

  // speckle
  ctx.fillStyle = '#EDEBE6';
  for (let i = 0; i < 260; i++) {
    ctx.globalAlpha = Math.random() * 0.7;
    ctx.fillRect(Math.random() * W, Math.random() * H, 1.2, 1.2);
  }

  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#EDEBE6';
  ctx.font = '600 110px "Space Grotesk", sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText(`0${index + 1}`, W - 14, H - 4);
  ctx.globalAlpha = 1;
  return c;
};

const placeholder = (g: Galaxy, b: Body, index: number) => {
  const k = key(g, b);
  let c = canvases.get(k);
  if (!c) {
    c = paintPlaceholder(g, index);
    canvases.set(k, c);
  }
  return c;
};

/** Image URL for HTML previews. */
export const coverURL = (g: Galaxy, b: Body, index: number) =>
  b.cover ? `${import.meta.env.BASE_URL}${b.cover}` : placeholder(g, b, index).toDataURL('image/webp', 0.8);

/** Cached texture for in-scene previews; created on first request. */
export const coverTexture = (g: Galaxy, b: Body, index: number) => {
  const k = key(g, b);
  let tex = textures.get(k);
  if (!tex) {
    tex = b.cover ? loader.load(`${import.meta.env.BASE_URL}${b.cover}`) : new CanvasTexture(placeholder(g, b, index));
    tex.colorSpace = SRGBColorSpace;
    textures.set(k, tex);
  }
  return tex;
};
