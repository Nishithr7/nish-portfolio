import { AdditiveBlending, Color, Mesh, PlaneGeometry, ShaderMaterial } from 'three';

/** Diffraction pattern: 0 four spikes (Hubble-style), 1 six + two (JWST-style), 2 eight fine spikes */
export type SunShape = 0 | 1 | 2;

type GlintOptions = {
  size: number;
  shape: SunShape;
  tint: string;
};

const geometry = new PlaneGeometry(2, 2);

/** Camera-facing star in linear HDR: white-hot core, coloured corona, telescope diffraction spikes. */
export const createGlint = ({ size, shape, tint }: GlintOptions) => {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uSize: { value: size },
      uShape: { value: shape },
      uTint: { value: new Color(tint) },
      uIntensity: { value: 1 },
      uOpacity: { value: 1 },
      uTime: { value: 0 },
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
      uniform float uShape;
      uniform vec3 uTint;
      uniform float uIntensity;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;

      float spike(vec2 p, float a, float len, float width) {
        vec2 dir = vec2(cos(a), sin(a));
        float along = abs(dot(p, dir));
        float perp = abs(dot(p, vec2(-dir.y, dir.x)));
        return exp(-perp * perp / (width * width * (1.0 + along * 6.0))) * exp(-along / len);
      }

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float d = length(p);

        float core = exp(-d * d * 900.0) * 14.0 + exp(-d * d * 140.0) * 2.2;
        float corona = exp(-d * 9.0) * 0.9 + exp(-d * d * 18.0) * 0.35;

        float s = 0.0;
        if (uShape < 0.5) {
          s += spike(p, 0.0, 0.32, 0.012) + spike(p, 1.5708, 0.32, 0.012);
        } else if (uShape < 1.5) {
          for (int i = 0; i < 3; i++) s += spike(p, 1.5708 + float(i) * 1.0472, 0.3, 0.011);
          s += 0.55 * spike(p, 0.0, 0.16, 0.009);
        } else {
          for (int i = 0; i < 4; i++) s += spike(p, float(i) * 0.7854 + 0.3927, 0.22, 0.008);
        }
        float shimmer = 0.94 + 0.06 * sin(uTime * 1.7);

        vec3 col = vec3(1.0) * core
                 + uTint * (corona * uIntensity + s * 1.6 * shimmer);
        col *= smoothstep(1.0, 0.8, d);
        gl_FragColor = vec4(col * uOpacity, 1.0);
      }
    `,
  });

  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return { mesh, uniforms: material.uniforms };
};
