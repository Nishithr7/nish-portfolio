import { PerspectiveCamera, Vector3 } from 'three';

export type Shot = {
  target: Vector3;
  radius: number;
  /** polar angle from +Y, radians */
  phi: number;
  /** azimuth around Y, radians */
  theta: number;
};

export type Limits = { radius: [number, number]; phi: [number, number] };

const cloneShot = (s: Shot): Shot => ({ ...s, target: s.target.clone() });
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v: number, [a, b]: [number, number]) => Math.min(b, Math.max(a, v));
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export const createCameraRig = (camera: PerspectiveCamera, initial: Shot) => {
  const current = cloneShot(initial);
  const goal = cloneShot(initial);
  let limits: Limits = { radius: [initial.radius, initial.radius], phi: [initial.phi, initial.phi] };
  let tween: { from: Shot; to: Shot; t: number; duration: number; done?: () => void } | null = null;

  const apply = () => {
    const { target, radius, phi, theta } = current;
    camera.position.set(
      target.x + radius * Math.sin(phi) * Math.sin(theta),
      target.y + radius * Math.cos(phi),
      target.z + radius * Math.sin(phi) * Math.cos(theta),
    );
    camera.lookAt(target);
  };
  apply();

  return {
    get busy() {
      return tween !== null;
    },
    setLimits(l: Limits) {
      limits = l;
    },
    flyTo(to: Shot, duration: number, done?: () => void) {
      const dest = cloneShot(to);
      dest.theta = current.theta + wrapAngle(dest.theta - current.theta);
      Object.assign(goal, cloneShot(dest));
      if (duration <= 0) {
        Object.assign(current, cloneShot(dest));
        tween = null;
        apply();
        done?.();
        return;
      }
      tween = { from: cloneShot(current), to: dest, t: 0, duration, done };
    },
    /** returns true when the zoom-out request was blocked by the max radius */
    nudge(dTheta: number, dPhi: number, dRadiusScale = 1) {
      if (tween) return false;
      goal.theta += dTheta;
      goal.phi = clamp(goal.phi + dPhi, limits.phi);
      const wanted = goal.radius * dRadiusScale;
      goal.radius = clamp(wanted, limits.radius);
      return dRadiusScale > 1 && wanted > limits.radius[1];
    },
    update(dt: number) {
      if (tween) {
        tween.t = Math.min(1, tween.t + dt / tween.duration);
        const e = ease(tween.t);
        const { from, to } = tween;
        current.target.lerpVectors(from.target, to.target, e);
        current.theta = from.theta + (to.theta - from.theta) * e;
        current.phi = from.phi + (to.phi - from.phi) * e;
        // swoop: pull back mid-flight for a sense of travel
        const arc = Math.sin(Math.PI * e) * Math.min(from.radius, to.radius) * 0.35;
        current.radius = from.radius + (to.radius - from.radius) * e + arc;
        if (tween.t >= 1) {
          const done = tween.done;
          tween = null;
          done?.();
        }
      } else {
        const k = 1 - Math.exp(-dt * 6);
        current.target.lerp(goal.target, k);
        current.theta += (goal.theta - current.theta) * k;
        current.phi += (goal.phi - current.phi) * k;
        current.radius += (goal.radius - current.radius) * k;
      }
      apply();
    },
  };
};

export type CameraRig = ReturnType<typeof createCameraRig>;
