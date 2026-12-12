import {
  Color,
  DoubleSide,
  Group,
  Mesh,
  PlaneGeometry,
  RingGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';

type PlanetStyle = {
  a: string;
  b: string;
  /** atmosphere scattering colour; omit for airless bodies */
  atm?: string;
  /** 0 gas giant, 1 soft-banded, 2 terrestrial, 3 cratered rock, 4 ice giant */
  pattern: number;
  radius: number;
  ring?: boolean;
  moon?: boolean;
};

export const planetStyles: PlanetStyle[] = [
  { a: '#D8B48A', b: '#8A5A3C', atm: '#E8C9A0', pattern: 0, radius: 1.3 },
  { a: '#E6D3A6', b: '#B3935F', atm: '#F2E2B8', pattern: 1, radius: 1.0, ring: true },
  { a: '#0E2A55', b: '#4E6B3A', atm: '#6FA8FF', pattern: 2, radius: 1.1 },
  { a: '#8D8883', b: '#55514D', pattern: 3, radius: 0.85 },
  { a: '#3C6FD6', b: '#8DBBF2', atm: '#7FD3FF', pattern: 4, radius: 1.0, moon: true },
];

const sphere = new SphereGeometry(1, 48, 32);
const billboard = new PlaneGeometry(2, 2);

const noise3GLSL = /* glsl */ `
float h3(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float n3(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm3(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * n3(p);
    p = p * 2.02 + 7.3;
    a *= 0.5;
  }
  return v;
}
`;

const createSurface = (style: Pick<PlanetStyle, 'a' | 'b' | 'atm' | 'pattern'>, seed: number, sun: Vector3) =>
  new ShaderMaterial({
    transparent: true,
    uniforms: {
      uA: { value: new Color(style.a) },
      uB: { value: new Color(style.b) },
      uAtm: { value: new Color(style.atm ?? '#000000') },
      uHasAtm: { value: style.atm ? 1 : 0 },
      uPattern: { value: style.pattern },
      uSeed: { value: seed },
      uSun: { value: sun },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vN;
      varying vec3 vWorld;
      varying vec3 vObj;
      void main() {
        vObj = position;
        vN = normalize(mat3(modelMatrix) * normal);
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uA;
      uniform vec3 uB;
      uniform vec3 uAtm;
      uniform float uHasAtm;
      uniform float uPattern;
      uniform float uSeed;
      uniform vec3 uSun;
      uniform float uOpacity;
      varying vec3 vN;
      varying vec3 vWorld;
      varying vec3 vObj;
      ${noise3GLSL}
      void main() {
        vec3 n = normalize(vN);
        vec3 l = normalize(uSun - vWorld);
        vec3 v = normalize(cameraPosition - vWorld);
        vec3 p = normalize(vObj);
        vec3 sp = p + uSeed * 11.0;

        vec3 albedo;
        float spec = 0.0;
        if (uPattern < 0.5) {
          // gas giant: turbulent latitude bands + a storm oval
          float warp = fbm3(sp * vec3(2.0, 6.0, 2.0)) - 0.5;
          float bands = 0.5 + 0.5 * sin(p.y * 22.0 + warp * 4.0);
          float fine = fbm3(sp * vec3(3.0, 24.0, 3.0));
          albedo = mix(uB, uA, bands);
          albedo = mix(albedo, vec3(0.92, 0.86, 0.76), smoothstep(0.55, 0.8, fine) * 0.35);
          vec2 sc = vec2(atan(p.z, p.x) - 1.0, (p.y + 0.32) * 3.2);
          float storm = smoothstep(0.35, 0.2, length(sc));
          albedo = mix(albedo, vec3(0.75, 0.32, 0.18), storm * 0.8);
        } else if (uPattern < 1.5) {
          float bands = 0.5 + 0.5 * sin(p.y * 14.0 + (fbm3(sp * vec3(2.0, 8.0, 2.0)) - 0.5) * 2.0);
          albedo = mix(uB, uA, 0.35 + 0.65 * bands);
        } else if (uPattern < 2.5) {
          // terrestrial: ocean, continents, ice caps, clouds
          float h = fbm3(sp * 2.2);
          float land = smoothstep(0.52, 0.55, h);
          vec3 ground = mix(uB, vec3(0.42, 0.34, 0.22), smoothstep(0.6, 0.72, h));
          albedo = mix(uA, ground, land);
          float ice = smoothstep(0.8, 0.86, abs(p.y) + (fbm3(sp * 4.0) - 0.5) * 0.15);
          albedo = mix(albedo, vec3(0.9), ice);
          spec = (1.0 - land) * (1.0 - ice);
          float clouds = smoothstep(0.5, 0.72, fbm3(sp * vec3(3.0, 5.0, 3.0) + 20.0));
          albedo = mix(albedo, vec3(0.95), clouds * 0.85);
          spec *= 1.0 - clouds;
        } else if (uPattern < 3.5) {
          // airless rock: albedo variation + rimmed craters
          albedo = mix(uB, uA, fbm3(sp * 3.0));
          vec3 c = sp * 3.5;
          vec3 id = floor(c);
          vec3 f = fract(c) - 0.5 - (vec3(h3(id + 3.1), h3(id + 7.7), h3(id + 1.9)) - 0.5) * 0.5;
          float r = 0.12 + h3(id) * 0.22;
          float d = length(f) / r;
          float has = step(0.4, h3(id + 5.3));
          albedo *= 1.0 - has * smoothstep(1.0, 0.6, d) * 0.35;
          albedo += has * smoothstep(0.75, 0.95, d) * smoothstep(1.1, 0.95, d) * 0.12;
        } else {
          float bands = sin(p.y * 9.0 + (fbm3(sp * 2.0) - 0.5) * 1.5) * 0.5 + 0.5;
          albedo = mix(uA, uB, bands * 0.35);
        }

        float ndl = dot(n, l);
        float diffuse = smoothstep(-0.08, 0.35, ndl) * max(ndl + 0.15, 0.0);
        vec3 col = albedo * (diffuse * 2.4 + 0.025);

        vec3 hv = normalize(l + v);
        col += vec3(1.0, 0.95, 0.85) * pow(max(dot(n, hv), 0.0), 70.0) * spec * 1.4 * step(0.0, ndl);

        if (uHasAtm > 0.5) {
          float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
          float dayside = smoothstep(-0.25, 0.4, ndl);
          col += uAtm * fres * dayside * 1.4;
          col = mix(col, uAtm * diffuse, fres * 0.25);
        }

        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });

const createRing = (style: PlanetStyle, sun: Vector3) =>
  new ShaderMaterial({
    transparent: true,
    side: DoubleSide,
    depthWrite: false,
    uniforms: {
      uA: { value: new Color(style.a) },
      uB: { value: new Color(style.b) },
      uInner: { value: style.radius * 1.35 },
      uOuter: { value: style.radius * 2.3 },
      uSun: { value: sun },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      varying vec3 vWorld;
      void main() {
        vPos = position;
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uA;
      uniform vec3 uB;
      uniform float uInner;
      uniform float uOuter;
      uniform vec3 uSun;
      uniform float uOpacity;
      varying vec3 vPos;
      varying vec3 vWorld;
      float h1(float x) { return fract(sin(x * 127.1) * 43758.5453); }
      float n1(float x) { float i = floor(x); float f = fract(x); return mix(h1(i), h1(i + 1.0), f * f * (3.0 - 2.0 * f)); }
      void main() {
        float t = (length(vPos.xy) - uInner) / (uOuter - uInner);
        float density = 0.35 + 0.45 * n1(t * 40.0) + 0.2 * n1(t * 140.0);
        density *= 1.0 - smoothstep(0.58, 0.6, t) * smoothstep(0.66, 0.64, t);
        density *= smoothstep(0.0, 0.05, t) * smoothstep(1.0, 0.9, t);
        vec3 col = mix(uB, uA, n1(t * 12.0)) * 1.6;
        gl_FragColor = vec4(col * density, density * 0.85 * uOpacity);
      }
    `,
  });
/** Thin camera-facing selection circle (Mass Effect style target ring). */
const createTargetRing = (radius: number, hue: string) =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uSize: { value: radius * 1.9 },
      uColor: { value: new Color(hue) },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uSize;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        mv.xy += position.xy * uSize;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float d = length(p);
        float ring = smoothstep(0.035, 0.0, abs(d - 0.85));
        float ang = atan(p.y, p.x);
        float gaps = step(0.25, abs(fract(ang / 1.5708 + 0.5) - 0.5));
        gl_FragColor = vec4(uColor, ring * gaps * uOpacity);
      }
    `,
  });

export const createPlanet = (style: PlanetStyle, seed: number, sun: Vector3, hue: string) => {
  const group = new Group();
  const body = new Group();
  body.scale.setScalar(style.radius);
  group.add(body);

  const surface = createSurface(style, seed, sun);
  const ball = new Mesh(sphere, surface);
  ball.rotation.z = 0.3 * (seed - 0.5);
  body.add(ball);

  const materials: ShaderMaterial[] = [surface];

  if (style.ring) {
    const ringMat = createRing(style, sun);
    const ring = new Mesh(new RingGeometry(style.radius * 1.35, style.radius * 2.3, 96), ringMat);
    ring.rotation.x = -Math.PI / 2;
    const tilt = new Group();
    tilt.rotation.z = 0.45;
    tilt.add(ring);
    group.add(tilt);
    materials.push(ringMat);
  }

  let moon: Mesh | null = null;
  if (style.moon) {
    const moonMat = createSurface({ a: '#A8A39C', b: '#6A6660', pattern: 3 }, seed + 0.5, sun);
    moon = new Mesh(sphere, moonMat);
    moon.scale.setScalar(style.radius * 0.28);
    group.add(moon);
    materials.push(moonMat);
  }

  const targetMat = createTargetRing(style.radius, hue);
  const target = new Mesh(billboard, targetMat);
  target.frustumCulled = false;
  group.add(target);

  return {
    group,
    radius: style.radius,
    update(time: number, opacity: number, hover: number) {
      ball.rotation.y = time * 0.15 + seed * 10;
      if (moon) {
        const a = time * 0.5 + seed * 6;
        moon.position.set(Math.cos(a) * style.radius * 2, Math.sin(a) * style.radius * 0.4, Math.sin(a) * style.radius * 2);
      }
      for (const m of materials) m.uniforms.uOpacity.value = opacity;
      targetMat.uniforms.uOpacity.value = hover * opacity;
      body.scale.setScalar(style.radius * (1 + hover * 0.12));
    },
  };
};
