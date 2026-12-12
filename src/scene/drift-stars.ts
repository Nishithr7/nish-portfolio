import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial, Vector2 } from 'three';
import { pickStarColor } from './starfield';

type Star = {
  x: number;
  y: number;
  bx: number;
  by: number;
  z: number;
  size: number;
  opacity: number;
  speed: number;
};

type Shock = { x: number; y: number; start: number; duration: number };

const MAX_STARS = 280;

/** Elastic ease-out, used for the click shockwave. */
const elastic = (t: number) => Math.pow(2, -10 * t) * Math.sin(((t - 0.1) * (2 * Math.PI)) / 0.4) + 1;

/**
 * Screen-space star layer: stars drift outward from a vanishing point that leans toward the cursor,
 * get pushed aside by the pointer with a springy return, and ripple out from clicks.
 */
export const createDriftStars = ({
  pixelRatio,
  lowPower,
  reducedMotion,
}: {
  pixelRatio: number;
  lowPower: boolean;
  reducedMotion: boolean;
}) => {
  const cap = lowPower ? 160 : MAX_STARS;
  const stars: Star[] = [];
  const shocks: Shock[] = [];

  const positions = new Float32Array(cap * 3);
  const sizes = new Float32Array(cap);
  const alphas = new Float32Array(cap);
  const colors = new Float32Array(cap * 3);
  for (let i = 0; i < cap; i++) {
    const c = pickStarColor();
    colors.set([c.r, c.g, c.b], i * 3);
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(positions, 3));
  geo.setAttribute('aSize', new BufferAttribute(sizes, 1));
  geo.setAttribute('aAlpha', new BufferAttribute(alphas, 1));
  geo.setAttribute('color', new BufferAttribute(colors, 3));

  const material = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexColors: true,
    uniforms: {
      uRes: { value: new Vector2(1, 1) },
      uPixelRatio: { value: pixelRatio },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aAlpha;
      uniform vec2 uRes;
      uniform float uPixelRatio;
      varying float vAlpha;
      varying vec3 vColor;
      void main() {
        vec2 ndc = position.xy / uRes * 2.0 - 1.0;
        gl_Position = vec4(ndc.x, -ndc.y, 0.0, 1.0);
        gl_PointSize = aSize * 2.0 * uPixelRatio + 1.0;
        vAlpha = aAlpha;
        vColor = color;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float psf = exp(-d * d * 7.0);
        gl_FragColor = vec4(vColor * psf * vAlpha * 1.6, 1.0);
      }
    `,
  });

  const points = new Points(geo, material);
  points.frustumCulled = false;
  points.renderOrder = -5;

  let w = 1;
  let h = 1;
  const mouse = { x: 0.5, y: 0.5 };
  const vpTarget = { x: 0.5, y: 0.5 };
  const vp = { x: 0.5, y: 0.5 };
  let frame = 0;

  const respawn = (s: Star, x: number, y: number) => {
    s.z = Math.random();
    s.bx = x;
    s.by = y;
    s.x = x;
    s.y = y;
    s.size = 0.5 + s.z * 1.5;
    s.opacity = 0.15 + s.z * 0.5;
    s.speed = 0.2 + s.z * 0.8;
  };

  const resize = (width: number, height: number) => {
    w = width;
    h = height;
    material.uniforms.uRes.value.set(w, h);
    const count = Math.min(cap, Math.floor((w * h) / 6000));
    stars.length = 0;
    for (let i = 0; i < count; i++) {
      const s = {} as Star;
      respawn(s, Math.random() * w, Math.random() * h);
      stars.push(s);
    }
    geo.setDrawRange(0, count);
  };

  const pointer = (x: number, y: number) => {
    mouse.x = x / w;
    mouse.y = y / h;
    vpTarget.x = 0.5 + (mouse.x - 0.5) * 0.15;
    vpTarget.y = 0.5 + (mouse.y - 0.5) * 0.15;
  };

  const leave = () => {
    vpTarget.x = 0.5;
    vpTarget.y = 0.5;
  };

  const shock = (x: number, y: number) => {
    shocks.push({ x, y, start: performance.now(), duration: reducedMotion ? 600 : 1000 });
    if (shocks.length > 8) shocks.shift();
  };

  const shockOffset = (x: number, y: number, z: number, now: number) => {
    let dx = 0;
    let dy = 0;
    for (const s of shocks) {
      const t = (now - s.start) / s.duration;
      if (t >= 1 || t < 0) continue;
      const ex = x - s.x;
      const ey = y - s.y;
      const d = Math.hypot(ex, ey);
      const reach = (reducedMotion ? 150 : 250) * (1 - Math.pow(t - 0.5, 2) * 2);
      if (d > reach || d === 0) continue;
      const fall = d / reach;
      const push = reducedMotion
        ? Math.sin(t * Math.PI) * 0.3
        : (t < 0.25 ? -1 : 1) * (1 - elastic(t)) * (1 - fall);
      const amt = push * (reducedMotion ? 20 : 60) * (0.5 + z * 0.5);
      dx += (ex / d) * amt;
      dy += (ey / d) * amt;
    }
    return { dx, dy };
  };

  const update = (dt: number) => {
    // tuned per 60fps frame in the original; scale by real elapsed frames
    const f = Math.min(dt * 60, 3);
    const motion = reducedMotion ? 0.2 : 1;
    frame += motion * f;
    const now = performance.now();
    while (shocks.length && now - shocks[0].start > shocks[0].duration) shocks.shift();

    const follow = 1 - Math.pow(1 - (reducedMotion ? 0.005 : 0.02), f);
    vp.x += (vpTarget.x - vp.x) * follow;
    vp.y += (vpTarget.y - vp.y) * follow;
    const cx = vp.x * w;
    const cy = vp.y * h;
    const mx = mouse.x * w;
    const my = mouse.y * h;

    const repelR = reducedMotion ? 60 : 220;
    const repelStrength = reducedMotion ? 15 : 80;
    const spring = 1 - Math.pow(1 - (reducedMotion ? 0.03 : 0.08), f);
    const damp = Math.pow(reducedMotion ? 0.95 : 0.92, f);
    const margin = 50;

    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const ox = s.bx - cx;
      const oy = s.by - cy;
      const dist = Math.hypot(ox, oy);
      const step = s.speed * 0.08 * motion * f;
      if (dist > 0) {
        s.bx += (ox / dist) * step;
        s.by += (oy / dist) * step;
      }
      if (s.bx < -margin || s.bx > w + margin || s.by < -margin || s.by > h + margin) {
        const a = Math.random() * Math.PI * 2;
        const r = 20 + Math.random() * 60;
        respawn(s, cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }

      let tx = s.bx;
      let ty = s.by;
      const px = s.bx - mx;
      const py = s.by - my;
      const pd = Math.hypot(px, py);
      if (pd < repelR && pd > 0) {
        const force = Math.pow(1 - pd / repelR, 2.5) * repelStrength * (0.4 + s.z * 0.6);
        let fx = (px / pd) * force;
        let fy = (py / pd) * force;
        const len = Math.hypot(fx, fy);
        if (len > 50) {
          fx *= 50 / len;
          fy *= 50 / len;
        }
        tx += fx;
        ty += fy;
      }
      const sh = shockOffset(s.bx, s.by, s.z, now);
      tx += sh.dx;
      ty += sh.dy;

      const vx = (tx - s.x) * spring;
      const vy = (ty - s.y) * spring;
      s.x = s.bx + (s.x + vx - s.bx) * damp + vx;
      s.y = s.by + (s.y + vy - s.by) * damp + vy;

      // fade in as stars leave the vanishing point, plus a gentle twinkle
      const fade = Math.min(1, dist / 120);
      const twinkle = Math.sin(frame * 0.015 + i * 0.5) * 0.12 + 0.88;
      positions[i * 3] = s.x;
      positions[i * 3 + 1] = s.y;
      sizes[i] = s.size * fade;
      alphas[i] = s.opacity * twinkle * fade;
    }

    geo.attributes.position.needsUpdate = true;
    geo.attributes.aSize.needsUpdate = true;
    geo.attributes.aAlpha.needsUpdate = true;
  };

  return { points, resize, pointer, leave, shock, update };
};
