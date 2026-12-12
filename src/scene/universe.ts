import { ACESFilmicToneMapping, Clock, PerspectiveCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer, type Object3D } from 'three';
import { galaxies, type Galaxy } from '../data/galaxies';
import { createLabel, positionLabels, type Label } from '../ui/labels';
import { createCameraRig, type Shot } from './camera-rig';
import { createGalaxy, GALAXY_RADIUS, type GalaxyView, type OrbView } from './galaxy';
import { createNebula } from './nebula';
import { createPost } from './post';
import { createDistantGalaxies } from './distant-galaxies';
import { createDriftStars } from './drift-stars';
import { bandPlacer, createStars, mixPlacer, shellPlacer } from './starfield';

type Options = {
  canvas: HTMLCanvasElement;
  labelRoot: HTMLElement;
  lowPower: boolean;
  reducedMotion: boolean;
  onSelectGalaxy: (id: Galaxy['id']) => void;
  onSelectBody: (orb: OrbView) => void;
  onZoomOut: () => void;
  onHoverBody: (orb: OrbView | null) => void;
  /** screen px covered by the project index in galaxy view */
  reservedSpace: () => { side: number; bottom: number };
};

const FOV = 45;
const halfTan = Math.tan(((FOV / 2) * Math.PI) / 180);

export const createUniverse = ({
  canvas,
  labelRoot,
  lowPower,
  reducedMotion,
  onSelectGalaxy,
  onSelectBody,
  onZoomOut,
  onHoverBody,
  reservedSpace,
}: Options) => {
  const pixelRatio = Math.min(window.devicePixelRatio, lowPower ? 1 : 1.5);
  const renderer = new WebGLRenderer({ canvas, antialias: !lowPower, powerPreference: 'high-performance' });
  renderer.setPixelRatio(pixelRatio);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 1200);
  const post = createPost(renderer, scene, camera, lowPower);

  const nebula = createNebula();
  scene.add(nebula.mesh);

  const stars = createStars({
    count: lowPower ? 800 : 1800,
    size: [0.6, 3.2],
    pixelRatio,
    place: mixPlacer([
      [0.75, shellPlacer(160, 520)],
      [0.25, bandPlacer(200, 520, 0.16)],
    ]),
  });
  scene.add(stars.points);

  // dense fine star dust of the home-galaxy band
  const band = createStars({
    count: lowPower ? 1000 : 2800,
    size: [0.9, 2.2],
    pixelRatio,
    place: bandPlacer(260, 540),
  });
  scene.add(band.points);

  scene.add(createDistantGalaxies(lowPower ? 14 : 28, pixelRatio));

  const drift = createDriftStars({ pixelRatio, lowPower, reducedMotion });
  scene.add(drift.points);
  window.addEventListener('pointermove', (e) => drift.pointer(e.clientX, e.clientY));
  document.documentElement.addEventListener('pointerleave', drift.leave);

  const views = galaxies.map((g, i) => createGalaxy(g, i, pixelRatio, lowPower));
  views.forEach((v) => scene.add(v.group));

  const rig = createCameraRig(camera, { target: new Vector3(), radius: 120, phi: 1, theta: 0 });

  let mode: 'hero' | 'galaxy' = 'hero';
  let active: GalaxyView | null = null;
  let width = 1;
  let height = 1;

  const landingShot = (): Shot => {
    const aspect = width / height;
    if (aspect >= 1) {
      const halfW = 46 + GALAXY_RADIUS + 12;
      const radius = Math.max(85, halfW / (halfTan * aspect));
      return { target: new Vector3(0, 0, -radius * 0.03), radius, phi: 1.0, theta: 0 };
    }
    const halfH = 46 + GALAXY_RADIUS + 4;
    const radius = Math.max(110, halfH / halfTan) * 1.32;
    return { target: new Vector3(0, 0, radius * 0.01), radius, phi: 0.55, theta: 0 };
  };

  // open sky above the galaxies: camera raised and looking near the horizon, galaxies below frame
  const heroShot = (): Shot => {
    const land = landingShot();
    const target = land.target.clone().add(new Vector3(0, land.radius * 0.9, -land.radius * 0.4));
    return { target, radius: land.radius, phi: 1.42, theta: 0 };
  };

  // keep the system centred in the space the project index leaves free
  const galaxyShot = (v: GalaxyView): Shot => {
    const aspect = width / height;
    const target = homes.get(v)!.clone();
    const { side, bottom } = reservedSpace();
    if (aspect < 1) {
      const radius = (GALAXY_RADIUS * 0.85) / (halfTan * aspect);
      const phi = 0.6;
      const visibleH = 2 * radius * halfTan;
      target.z += ((bottom / 2 / height) * visibleH) / Math.cos(phi);
      return { target, radius, phi, theta: 0 };
    }
    const usable = width - side;
    const radius = Math.max(44, ((GALAXY_RADIUS + 1) / (halfTan * Math.min(usable / height, 1.6))) * 1.05);
    const visibleW = 2 * radius * halfTan * aspect;
    target.x += (side / 2 / width) * visibleW;
    return { target, radius, phi: 0.95, theta: 0 };
  };

  // each galaxy's spot in the sky seen from the hero; the focused galaxy stays on its spot
  const homes = new Map(views.map((v) => [v, new Vector3()]));

  // the other galaxies hang small in the upper sky of a galaxy view, as clickable neighbours
  const slotCam = new PerspectiveCamera(FOV, 1, 0.1, 1200);
  const slotPoint = new Vector3();
  const neighbourSlots = (shot: Shot) => {
    const { target, radius, phi, theta } = shot;
    slotCam.aspect = width / height;
    slotCam.updateProjectionMatrix();
    slotCam.position.set(
      target.x + radius * Math.sin(phi) * Math.sin(theta),
      target.y + radius * Math.cos(phi),
      target.z + radius * Math.sin(phi) * Math.cos(theta),
    );
    slotCam.lookAt(target);
    slotCam.updateMatrixWorld();
    const ndcSlots: [number, number][] =
      width / height < 1
        ? [[-0.5, -0.4], [0.5, -0.4]]
        : [[-0.62, 0.6], [0.02, 0.72]];
    return ndcSlots.map(([x, y]) => {
      slotPoint.set(x, y, 0.5).unproject(slotCam).sub(slotCam.position).normalize();
      return slotCam.position.clone().addScaledVector(slotPoint, radius * 2.3);
    });
  };

  const NEIGHBOUR_SCALE = 0.42;
  const applyPlacements = (instant: boolean) => {
    if (mode === 'galaxy' && active) {
      const slots = neighbourSlots(galaxyShot(active));
      let n = 0;
      for (const v of views) {
        if (v === active) v.setPlacement(homes.get(v)!, 1, 0, instant);
        // tipped toward the camera so they read as spirals, not slivers
        else v.setPlacement(slots[n++], NEIGHBOUR_SCALE, 0.75, instant);
      }
    } else {
      for (const v of views) v.setPlacement(homes.get(v)!, 1, 0, instant);
    }
  };

  const layout = () => {
    const portrait = width / height < 1;
    views.forEach((v, i) => {
      const o = i - 1;
      if (portrait) homes.get(v)!.set(0, 0, o * 46);
      else homes.get(v)!.set(o * 46, 0, Math.abs(o) * 6);
    });
    applyPlacements(true);
  };

  // --- labels ---
  const galaxyLabels: Label[] = views.map((v) =>
    createLabel(
      labelRoot,
      'label--galaxy',
      `<span class="label__name">${v.data.name}</span><span class="label__tag">${v.data.tagline}</span>`,
      (out) => out.copy(v.group.position).add(new Vector3(0, -1, GALAXY_RADIUS * 0.85 * v.group.scale.x)),
      () => onSelectGalaxy(v.data.id),
      (on) => v.setHover(on),
    ),
  );
  // each galaxy label carries its own accent, so the home view isn't one colour
  galaxyLabels.forEach((l, i) => l.el.style.setProperty('--hue', views[i].data.hue));

  const orbLabels = new Map<GalaxyView, Label[]>();
  for (const v of views) {
    orbLabels.set(
      v,
      v.orbs.map((orb, i) =>
        createLabel(
          labelRoot,
          'label--orb',
          `<span class="label__index">0${i + 1}</span><span class="label__title">${orb.body.title}</span>`,
          (out) => orb.worldPosition(out),
          () => onSelectBody(orb),
          (on) => setHovered(on ? { kind: 'orb', orb } : null),
        ),
      ),
    );
  }
  const allLabels = [...galaxyLabels, ...[...orbLabels.values()].flat()];

  const syncLabelVisibility = () => {
    galaxyLabels.forEach((l, i) => (l.visible = mode === 'galaxy' && views[i] !== active));
    for (const [v, ls] of orbLabels) ls.forEach((l) => (l.visible = mode === 'galaxy' && v === active));
  };

  // --- picking ---
  const raycaster = new Raycaster();
  const ndc = new Vector2();
  let hovered: { off: () => void; key: object } | null = null;

  const pick = (clientX: number, clientY: number) => {
    ndc.set((clientX / width) * 2 - 1, -(clientY / height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    if (mode === 'hero' || !active) return null;
    const targets: Object3D[] = active.orbs.map((o) => o.hit);
    const hits = raycaster.intersectObjects(targets, false);
    const orb = hits.length ? active.orbs.find((o) => o.hit === hits[0].object) : undefined;
    if (orb) return { kind: 'orb' as const, orb };
    const others = views.filter((v) => v !== active);
    const gh = raycaster.intersectObjects(others.map((v) => v.hit), false);
    const v = gh.length ? others.find((g) => g.hit === gh[0].object) : undefined;
    return v ? { kind: 'galaxy' as const, view: v } : null;
  };

  const setHovered = (p: ReturnType<typeof pick>) => {
    const key = p ? (p.kind === 'galaxy' ? p.view : p.orb) : null;
    if (hovered?.key === key) return;
    hovered?.off();
    hovered = null;
    canvas.style.cursor = p ? 'pointer' : '';
    onHoverBody(p?.kind === 'orb' ? p.orb : null);
    if (!p) return;
    if (p.kind === 'galaxy') {
      p.view.setHover(true);
      hovered = { key: p.view, off: () => p.view.setHover(false) };
    } else {
      p.orb.setHover(true);
      hovered = { key: p.orb, off: () => p.orb.setHover(false) };
    }
  };

  let drag: { x: number; y: number; moved: number; id: number } | null = null;

  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (drag && drag.id === e.pointerId) {
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      drag.x = e.clientX;
      drag.y = e.clientY;
      if (mode === 'galaxy') rig.nudge(-dx * 0.005, -dy * 0.004);
      return;
    }
    if (e.pointerType === 'mouse' && !rig.busy) setHovered(pick(e.clientX, e.clientY));
  });
  canvas.addEventListener('pointerup', (e) => {
    const wasClick = drag && drag.moved < 8;
    drag = null;
    if (wasClick) drift.shock(e.clientX, e.clientY);
    if (!wasClick || rig.busy) return;
    const p = pick(e.clientX, e.clientY);
    if (p?.kind === 'galaxy') onSelectGalaxy(p.view.data.id);
    else if (p?.kind === 'orb') onSelectBody(p.orb);
  });
  canvas.addEventListener('pointercancel', () => (drag = null));
  let overscroll = 0;
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (mode !== 'galaxy') return;
      e.preventDefault();
      const delta = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
      const blocked = rig.nudge(0, 0, Math.exp(delta * 0.001));
      overscroll = blocked ? overscroll + delta : 0;
      if (overscroll > 350) {
        overscroll = 0;
        onZoomOut();
      }
    },
    { passive: false },
  );

  // --- sizing ---
  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    renderer.setSize(width, height, false);
    post.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    nebula.uniforms.uRes.value.set(width, height);
    drift.resize(width, height);
    layout();
    if (!rig.busy) {
      if (mode === 'hero') rig.flyTo(heroShot(), 0);
      else if (active) rig.flyTo(galaxyShot(active), 0);
    }
  };
  window.addEventListener('resize', resize);
  resize();

  // --- loop ---
  const clock = new Clock();
  const animate = !reducedMotion;
  const tick = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    rig.update(dt);
    nebula.uniforms.uTime.value = animate ? t : 0;
    nebula.uniforms.uOffset.value.set(
      Math.sin(camera.rotation.y) * 0.15 + camera.position.x * 0.0012,
      -camera.position.z * 0.0008,
    );
    stars.uniforms.uTime.value = t;
    band.uniforms.uTime.value = t;
    drift.update(dt);
    for (const v of views) v.update(t, dt, animate);
    post.render(t);
    positionLabels(allLabels, camera, width, height);
  };
  renderer.setAnimationLoop(tick);

  const dur = (s: number) => (reducedMotion ? 0 : s);

  return {
    enterGalaxy(id: Galaxy['id'], instant = false) {
      const v = views.find((g) => g.data.id === id);
      if (!v) return;
      mode = 'galaxy';
      active = v;
      overscroll = 0;
      setHovered(null);
      views.forEach((g) => g.setFocus(g === v ? 1 : 0, instant || reducedMotion));
      applyPlacements(instant || reducedMotion);
      syncLabelVisibility();
      const shot = galaxyShot(v);
      rig.setLimits({ radius: [shot.radius * 0.6, shot.radius * 1.4], phi: [0.35, 1.35] });
      rig.flyTo(shot, instant ? 0 : dur(2.2));
    },
    showHero(instant = false) {
      mode = 'hero';
      active = null;
      setHovered(null);
      views.forEach((g) => g.setFocus(0, instant || reducedMotion));
      applyPlacements(instant || reducedMotion);
      syncLabelVisibility();
      const shot = heroShot();
      rig.setLimits({ radius: [shot.radius, shot.radius], phi: [shot.phi, shot.phi] });
      rig.flyTo(shot, instant ? 0 : dur(1.8));
    },
    get busy() {
      return rig.busy;
    },
    view(id: Galaxy['id']) {
      return views.find((v) => v.data.id === id);
    },
    highlightBody(orb: OrbView | null) {
      if (mode === 'galaxy') setHovered(orb ? { kind: 'orb', orb } : null);
    },
    diveTo(orb: OrbView, done: () => void) {
      setHovered(null);
      galaxyLabels.concat(orbLabels.get(orb.galaxy) ?? []).forEach((l) => (l.visible = false));
      const target = orb.worldPosition(new Vector3());
      rig.flyTo({ target, radius: 6, phi: 1.1, theta: 0 }, dur(1.3), done);
    },
  };
};

export type Universe = ReturnType<typeof createUniverse>;
