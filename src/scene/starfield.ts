import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Points, ShaderMaterial } from 'three';

type Vec3 = [number, number, number];

type StarOptions = {
  count: number;
  /** writes xyz into out */
  place: (out: Vec3) => void;
  size: [number, number];
  pixelRatio: number;
  /** override colour per star (e.g. by galactic radius) */
  color?: (p: Vec3) => Color;
};

// blackbody colours by spectral class: O/B blue, A white, F/G yellow-white, K orange, M red
const palette = ['#9BB0FF', '#CAD7FF', '#F8F7FF', '#FFF4EA', '#FFD2A1', '#FFB56C'].map((c) => new Color(c));
const weights = [0.08, 0.17, 0.3, 0.25, 0.14, 0.06];

export const pickStarColor = () => {
  let r = Math.random();
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r <= 0) return palette[i];
  }
  return palette[0];
};

export const createStars = ({ count, place, size, pixelRatio, color = pickStarColor }: StarOptions) => {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const sz = new Float32Array(count);
  const seed = new Float32Array(count);
  const p: Vec3 = [0, 0, 0];

  for (let i = 0; i < count; i++) {
    place(p);
    pos.set(p, i * 3);
    const c = color(p);
    col.set([c.r, c.g, c.b], i * 3);
    const t = Math.random();
    sz[i] = size[0] + (size[1] - size[0]) * t * t * t;
    seed[i] = Math.random();
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setAttribute('color', new BufferAttribute(col, 3));
  geo.setAttribute('aSize', new BufferAttribute(sz, 1));
  geo.setAttribute('aSeed', new BufferAttribute(seed, 1));

  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexColors: true,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aSeed;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTw;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        // magnitude: most stars dim, a few bright enough to bloom
        float bright = 0.35 + 3.2 * pow(aSeed, 9.0);
        vTw = bright * (0.92 + 0.08 * sin(uTime * (0.6 + aSeed * 2.0) + aSeed * 50.0));
        gl_PointSize = clamp(aSize * uPixelRatio * (220.0 / -mv.z) * (0.8 + 0.4 * aSeed), 1.5, 8.0 * uPixelRatio);
        vColor = color;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vTw;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float psf = exp(-d * d * 9.0) + 0.15 * exp(-d * d * 2.5);
        gl_FragColor = vec4(vColor * vTw * psf * uOpacity, 1.0);
      }
    `,
  });

  const points = new Points(geo, material);
  points.frustumCulled = false;
  return { points, uniforms: material.uniforms };
};

export const shellPlacer = (inner: number, outer: number) => (out: [number, number, number]) => {
  const u = Math.random() * 2 - 1;
  const th = Math.random() * Math.PI * 2;
  const r = inner + (outer - inner) * Math.random();
  const s = Math.sqrt(1 - u * u);
  out[0] = r * s * Math.cos(th);
  out[1] = r * u;
  out[2] = r * s * Math.sin(th);
};

export const gaussian = () => {
  const u = 1 - Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
};

/**
 * Stars crowded around a great circle, like the Milky Way seen from inside the disc.
 * The circle is tilted so it crosses the landing view diagonally.
 */
export const bandPlacer = (inner: number, outer: number, spread = 0.11) => {
  const d = [0.87, 0.42, -0.27];
  const v = [0, -0.54, -0.84];
  const n = [0.5, -0.73, 0.47];
  return (out: Vec3) => {
    // most stars on the arc the camera actually sees (a ≈ 90° is straight ahead)
    const a = Math.random() < 0.75 ? Math.PI / 2 + gaussian() * 0.55 : Math.random() * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    // band swells toward one side, like looking toward a galactic centre
    const lat = gaussian() * spread * (1 + 0.8 * Math.max(0, ca));
    const x = ca * d[0] + sa * v[0] + lat * n[0];
    const y = ca * d[1] + sa * v[1] + lat * n[1];
    const z = ca * d[2] + sa * v[2] + lat * n[2];
    const r = (inner + (outer - inner) * Math.random()) / Math.hypot(x, y, z);
    out[0] = x * r;
    out[1] = y * r;
    out[2] = z * r;
  };
};

export const mixPlacer =
  (parts: [number, (out: Vec3) => void][]) =>
  (out: Vec3) => {
    let r = Math.random();
    for (const [w, place] of parts) {
      r -= w;
      if (r <= 0) return place(out);
    }
    parts[parts.length - 1][1](out);
  };
