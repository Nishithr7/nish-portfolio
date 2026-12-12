import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Points, ShaderMaterial } from 'three';
import { shellPlacer } from './starfield';

const tints = ['#FFF4EA', '#CAD7FF', '#FFD2A1', '#E8E4FF'].map((c) => new Color(c));

/** Faint far-off galaxies: tiny tilted smudges with a bright nucleus. */
export const createDistantGalaxies = (count: number, pixelRatio: number) => {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const shape = new Float32Array(count * 3); // rotation, flattening, size
  const place = shellPlacer(420, 560);
  const p: [number, number, number] = [0, 0, 0];

  for (let i = 0; i < count; i++) {
    // keep them in the hemisphere the camera faces (view dir ≈ (0, -0.54, -0.84))
    do place(p);
    while ((p[1] * -0.54 + p[2] * -0.84) / Math.hypot(...p) < 0.55);
    pos.set(p, i * 3);
    const c = tints[Math.floor(Math.random() * tints.length)];
    col.set([c.r, c.g, c.b], i * 3);
    shape.set([Math.random() * Math.PI, 0.25 + Math.random() * 0.6, 10 + Math.random() ** 2 * 18], i * 3);
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setAttribute('color', new BufferAttribute(col, 3));
  geo.setAttribute('aShape', new BufferAttribute(shape, 3));

  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexColors: true,
    uniforms: { uPixelRatio: { value: pixelRatio } },
    vertexShader: /* glsl */ `
      attribute vec3 aShape;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying vec2 vShape;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aShape.z * uPixelRatio * (480.0 / -mv.z);
        vColor = color;
        vShape = aShape.xy;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying vec2 vShape;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float c = cos(vShape.x);
        float s = sin(vShape.x);
        p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
        p.y /= vShape.y;
        float d = length(p) * 2.0;
        float disc = exp(-d * d * 4.0) * 0.12;
        float core = exp(-d * d * 40.0) * 0.5;
        float a = (disc + core) * step(d, 1.0);
        gl_FragColor = vec4(vColor, a);
      }
    `,
  });

  const points = new Points(geo, material);
  points.frustumCulled = false;
  return points;
};
