import { Mesh, PlaneGeometry, ShaderMaterial, Vector2 } from 'three';
import { noiseGLSL } from './glsl';

/**
 * Deep-space backdrop in linear HDR: near-black void, faint emission/reflection nebulae,
 * and a Milky Way band with a warm core and dark dust rifts.
 */
export const createNebula = () => {
  const material = new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uRes: { value: new Vector2(1, 1) },
      uOffset: { value: new Vector2() },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.9999, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uOffset;
      varying vec2 vUv;
      ${noiseGLSL}
      float ridge(vec2 p) {
        return 1.0 - abs(fbm(p) * 2.0 - 1.0);
      }
      void main() {
        float aspect = uRes.x / uRes.y;
        vec2 p = (vUv - 0.5) * vec2(aspect, 1.0) + uOffset;
        float drift = uTime * 0.004;

        vec3 col = vec3(0.0016, 0.0022, 0.0045);

        // galactic band: diffuse starlight, warm toward its core, cut by filamentary dust
        vec2 bandN = vec2(-0.45, 0.89);
        vec2 bandT = vec2(bandN.y, -bandN.x);
        float along = dot(p, bandT);
        float across = dot(p - vec2(0.0, -0.05), bandN);
        float warp = (fbm(p * 2.2 + drift) - 0.5) * 0.14;
        float bd = across + warp;
        float width = 0.16 + 0.07 * smoothstep(0.6, -0.4, along);
        float band = exp(-bd * bd / (width * width));
        float clumps = fbm(p * 7.0 + vec2(drift, 0.0));
        float glow = band * (0.35 + 0.9 * clumps * clumps);
        vec3 bandCol = mix(vec3(0.05, 0.06, 0.09), vec3(0.16, 0.12, 0.08), smoothstep(0.5, -0.6, along));
        col += bandCol * glow * 0.4;

        float lanes = ridge(p * 5.5 + vec2(3.1, drift));
        float rift = exp(-pow(bd - 0.01, 2.0) / 0.004) * smoothstep(0.55, 0.9, lanes);
        col *= 1.0 - rift * 0.8 * band;

        // faint nebulae: H-alpha red and O-III teal wisps, very low intensity
        float n1 = fbm(p * 1.6 + vec2(4.0, drift));
        float n2 = fbm(p * 3.4 - n1 * 1.4 + 9.0);
        float wisp = ridge(p * 2.6 + n1 + 2.0);
        float emis = smoothstep(0.55, 0.95, n2) * wisp;
        vec3 ha = vec3(0.09, 0.012, 0.02);
        vec3 oiii = vec3(0.008, 0.045, 0.06);
        col += mix(ha, oiii, smoothstep(0.35, 0.7, n1)) * emis * 0.6;
        col += vec3(0.01, 0.016, 0.035) * smoothstep(0.4, 0.9, n1) * 0.5;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new Mesh(new PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, uniforms: material.uniforms };
};
