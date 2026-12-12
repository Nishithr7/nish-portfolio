import {
  AdditiveBlending,
  BufferGeometry,
  CircleGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  LineDashedMaterial,
  LineLoop,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import type { Body, Galaxy } from '../data/galaxies';
import { createGlint, type SunShape } from './glint';
import { coverTexture } from './covers';
import { createHologram } from './hologram';
import { createPlanet, planetStyles } from './planet';
import { noiseGLSL } from './glsl';
import { createStars, gaussian, pickStarColor } from './starfield';

export const GALAXY_RADIUS = 20;

export type OrbView = {
  body: Body;
  galaxy: GalaxyView;
  hit: Mesh;
  setHover: (on: boolean) => void;
  worldPosition: (out: Vector3) => Vector3;
};

export type GalaxyView = {
  data: Galaxy;
  group: Group;
  hit: Mesh;
  orbs: OrbView[];
  setFocus: (target: number, instant?: boolean) => void;
  setHover: (on: boolean) => void;
  /** glide to a world position and scale (home spot, or a small "nearby" slot) */
  setPlacement: (pos: Vector3, scale: number, tilt: number, instant?: boolean) => void;
  update: (time: number, dt: number, animate: boolean) => void;
};

const hitMaterial = new MeshBasicMaterial({ visible: false });

// blue-white (Work), yellow G-type (Play), orange K-type (About)
const sunTints = ['#BFD2FF', '#FFE9C2', '#FFC48A'];

const createDust = (hue: Color, seed: number) => {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uColor: { value: hue },
      uSeed: { value: seed },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    // two-armed logarithmic spiral in linear HDR: warm bulge, blue young-star arms,
    // dark dust lanes on the arms' inner edge, pink H-II knots, resolved star grain
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uSeed;
      uniform float uOpacity;
      varying vec2 vUv;
      ${noiseGLSL}
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        // the whole group rotates in JS, so the pattern stays locked to the arm stars
        float ang = atan(p.y, p.x);
        vec2 q = p;

        float lr = log(r + 0.04);
        float phase = 2.0 * (ang - lr * 3.1) + uSeed * 6.2831;
        float arm = pow(0.5 + 0.5 * cos(phase), 2.2);

        float n = fbm(q * 5.0 + uSeed * 10.0);
        float n2 = fbm(q * 13.0 + uSeed * 3.0);
        float disk = exp(-r * 2.6) * smoothstep(1.0, 0.7, r);

        float armLight = arm * (0.35 + 1.0 * n) * disk;
        float lane = pow(0.5 + 0.5 * cos(phase - 0.6), 10.0)
          * smoothstep(0.06, 0.25, r) * smoothstep(0.95, 0.4, r) * (0.4 + 0.9 * n2);
        float knots = smoothstep(0.72, 0.82, n2) * arm * smoothstep(0.15, 0.35, r) * smoothstep(0.95, 0.5, r);
        float bulge = exp(-r * r * 90.0) * 1.5 + exp(-r * r * 14.0) * 0.28;
        float grain = pow(vnoise(q * 95.0 + uSeed * 50.0), 14.0) * arm * disk;

        vec3 armCol = mix(vec3(0.45, 0.6, 1.0), uColor, 0.5);
        vec3 coreCol = vec3(1.0, 0.78, 0.5);
        vec3 col = coreCol * bulge
                 + armCol * (armLight * 1.5 + disk * 0.12)
                 + vec3(1.0, 0.3, 0.45) * knots * 0.4
                 + armCol * grain * 4.0;
        col *= 1.0 - clamp(lane, 0.0, 1.0) * 0.85;
        gl_FragColor = vec4(col * uOpacity, 1.0);
      }
    `,
  });
  const mesh = new Mesh(new PlaneGeometry(GALAXY_RADIUS * 2, GALAXY_RADIUS * 2), material);
  mesh.rotation.x = -Math.PI / 2;
  return { mesh, uniforms: material.uniforms };
};

const ellipse = (rx: number, rz: number, segments = 160) => {
  const pts: number[] = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(Math.cos(a) * rx, 0, Math.sin(a) * rz);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pts, 3));
  return geo;
};

export const createGalaxy = (data: Galaxy, index: number, pixelRatio: number, lowPower: boolean): GalaxyView => {
  const group = new Group();
  const hue = new Color(data.hue);
  const seed = index * 0.37 + 0.11;

  const dust = createDust(hue, seed);
  group.add(dust.mesh);

  // stars: puffy warm bulge, blue-white young stars along the spiral arms, sparse disc between.
  // Arm angle matches the dust shader: phase = 2(ang - 3.1·ln(r + 0.04)) + 2π·seed = 0.
  // Shader angle is atan(p.y, p.x) with world z = -p.y, hence z = -sin(a).
  const bulgeColors = ['#FFD2A1', '#FFF4EA', '#FFB56C'].map((c) => new Color(c));
  const armColors = ['#9BB0FF', '#CAD7FF', '#F8F7FF'].map((c) => new Color(c));
  const pick = (list: Color[]) => list[Math.floor(Math.random() * list.length)];
  const stars = createStars({
    count: lowPower ? 220 : 520,
    size: [0.5, 2.2],
    pixelRatio,
    place: (out) => {
      const roll = Math.random();
      let a = Math.random() * Math.PI * 2;
      let r: number;
      let y: number;
      if (roll < 0.25) {
        r = Math.abs(gaussian()) * 2.2;
        y = gaussian() * 1.0 * Math.exp(-r / 4);
      } else if (roll < 0.85) {
        const rn = 0.12 + 0.8 * Math.random() ** 0.8;
        a = 3.1 * Math.log(rn + 0.04) - seed * Math.PI + (Math.random() < 0.5 ? 0 : Math.PI) + gaussian() * 0.22;
        r = rn * GALAXY_RADIUS;
        y = gaussian() * 0.25;
      } else {
        r = GALAXY_RADIUS * Math.sqrt(Math.random()) * 0.9;
        y = gaussian() * 0.4;
      }
      out[0] = Math.cos(a) * r;
      out[1] = y;
      out[2] = -Math.sin(a) * r;
    },
    color: (p) => {
      const r = Math.hypot(p[0], p[2]);
      if (r < 3) return pick(bulgeColors);
      return Math.random() < 0.7 ? pick(armColors) : pickStarColor();
    },
  });
  group.add(stars.points);

  const core = createGlint({ size: 7, shape: (index % 3) as SunShape, tint: sunTints[index % 3] });
  group.add(core.mesh);

  const hit = new Mesh(new CircleGeometry(GALAXY_RADIUS, 32), hitMaterial);
  hit.rotation.x = -Math.PI / 2;
  group.add(hit);

  const orbitMaterial = new LineDashedMaterial({
    color: data.hue,
    dashSize: 0.6,
    gapSize: 0.5,
    transparent: true,
    depthWrite: false,
  });
  const dropMaterial = new LineBasicMaterial({ color: data.hue, transparent: true, depthWrite: false });
  const hitSphere = new SphereGeometry(2.4, 8, 8);
  const startAngle = Math.random() * Math.PI * 2;

  type Internal = {
    orbitGroup: Group;
    planet: ReturnType<typeof createPlanet>;
    rx: number;
    rz: number;
    angle: number;
    speed: number;
    hover: number;
    hoverTarget: number;
    drop: Line;
    hologram: ReturnType<typeof createHologram>;
  };
  const internals: Internal[] = [];
  let focus = 0;
  let focusTarget = 0;
  let hover = 0;
  let hoverTarget = 0;
  const placeTarget = new Vector3();
  let scaleTarget = 1;
  let tiltTarget = 0;
  let placeInstant = false;
  let coversLoaded = false;
  const tmp = new Vector3();

  const view: GalaxyView = {
    data,
    group,
    hit,
    orbs: [],
    setFocus: (t, instant = false) => {
      focusTarget = t;
      if (instant) focus = t;
      if (t > 0 && !coversLoaded) {
        coversLoaded = true;
        internals.forEach((it, i) => it.hologram.setMap(coverTexture(data, data.bodies[i], i)));
      }
    },
    setHover: (on) => {
      hoverTarget = on ? 1 : 0;
    },
    setPlacement: (pos, scale, tilt, instant = false) => {
      placeTarget.copy(pos);
      scaleTarget = scale;
      tiltTarget = tilt;
      if (instant) placeInstant = true;
    },
    update: (time, dt, animate) => update(time, dt, animate),
  };

  data.bodies.forEach((body, i) => {
    const orbitGroup = new Group();
    orbitGroup.rotation.set((Math.random() - 0.5) * 0.2, 0, (Math.random() - 0.5) * 0.2);
    group.add(orbitGroup);

    const rx = 8 + i * 2.6;
    const rz = rx * 0.92;
    const orbit = new LineLoop(ellipse(rx, rz), orbitMaterial);
    orbit.computeLineDistances();
    orbitGroup.add(orbit);

    const style = planetStyles[(i + index * 2) % planetStyles.length];
    const planet = createPlanet(style, Math.random(), group.position, data.hue);
    orbitGroup.add(planet.group);

    const hitMesh = new Mesh(hitSphere, hitMaterial);
    planet.group.add(hitMesh);

    const hologram = createHologram(data.hue, style.radius + 1.6);
    planet.group.add(hologram.mesh);

    const dropGeo = new BufferGeometry();
    dropGeo.setAttribute('position', new Float32BufferAttribute(new Float32Array(6), 3));
    const drop = new Line(dropGeo, dropMaterial);
    drop.frustumCulled = false;
    group.add(drop);

    const it: Internal = {
      orbitGroup,
      planet,
      rx,
      rz,
      // spread neighbouring rings apart (144° steps for five planets); with an even count,
      // two steps per turn would line planets up on the same ray, so use one step instead
      angle: startAngle + (i * (data.bodies.length % 2 ? 4 : 2) * Math.PI) / data.bodies.length,
      speed: 0.04,
      hover: 0,
      hoverTarget: 0,
      drop,
      hologram,
    };
    internals.push(it);

    view.orbs.push({
      body,
      galaxy: view,
      hit: hitMesh,
      setHover: (on) => {
        it.hoverTarget = on ? 1 : 0;
      },
      worldPosition: (out) => planet.group.getWorldPosition(out),
    });
  });

  const update = (time: number, dt: number, animate: boolean) => {
    const k = 1 - Math.exp(-dt * 4);
    focus += (focusTarget - focus) * k;
    hover += (hoverTarget - hover) * k;
    // glide between home position and a small "nearby" slot
    const pk = placeInstant ? 1 : 1 - Math.exp(-dt * 2.2);
    placeInstant = false;
    group.position.lerp(placeTarget, pk);
    const s = group.scale.x + (scaleTarget - group.scale.x) * pk;
    group.scale.setScalar(s);
    group.rotation.x += (tiltTarget - group.rotation.x) * pk;

    dust.uniforms.uOpacity.value = 0.85 + 0.25 * hover;
    stars.uniforms.uTime.value = time;
    core.uniforms.uTime.value = time;
    core.uniforms.uIntensity.value = 1 + hover * 0.6;
    if (animate) group.rotation.y += dt * 0.01;

    orbitMaterial.opacity = 0.45 * focus;
    const systemVisible = focus > 0.01;
    dropMaterial.opacity = 0.4 * focus;

    for (const it of internals) {
      if (animate) it.angle += dt * it.speed;
      it.hover += (it.hoverTarget - it.hover) * k;
      it.planet.group.position.set(Math.cos(it.angle) * it.rx, 0, Math.sin(it.angle) * it.rz);
      it.orbitGroup.visible = systemVisible;
      it.drop.visible = systemVisible;
      it.planet.update(animate ? time : 0, focus, it.hover);
      it.hologram.update(animate ? time : 0, focus, it.hover);

      tmp.copy(it.planet.group.position).applyEuler(it.orbitGroup.rotation);
      const attr = it.drop.geometry.getAttribute('position') as Float32BufferAttribute;
      attr.setXYZ(0, tmp.x, tmp.y - it.planet.radius, tmp.z);
      attr.setXYZ(1, tmp.x, -1.2, tmp.z);
      attr.needsUpdate = true;
    }
  };

  return view;
};