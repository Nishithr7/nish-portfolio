import { HalfFloatType, Vector2, type PerspectiveCamera, type Scene, type WebGLRenderer } from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

/** Runs in linear HDR before tone mapping: lens fringing, vignette, film grain. */
const lensShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uAberration: { value: 0.0007 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uAberration;
    varying vec2 vUv;
    float rand(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
    }
    void main() {
      vec2 d = vUv - 0.5;
      float r2 = dot(d, d);
      vec2 shift = d * r2 * uAberration * 40.0;
      vec3 col;
      col.r = texture2D(tDiffuse, vUv + shift).r;
      col.g = texture2D(tDiffuse, vUv).g;
      col.b = texture2D(tDiffuse, vUv - shift).b;

      col *= mix(1.0, 0.45, smoothstep(0.12, 0.62, r2 * 1.6));

      float grain = rand(vUv * 1000.0 + fract(uTime) * 37.0) - 0.5;
      col += grain * 0.012;
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `,
};

export const createPost = (
  renderer: WebGLRenderer,
  scene: Scene,
  camera: PerspectiveCamera,
  lowPower: boolean,
) => {
  const composer = new EffectComposer(renderer);
  composer.renderTarget1.texture.type = HalfFloatType;
  composer.renderTarget2.texture.type = HalfFloatType;
  composer.addPass(new RenderPass(scene, camera));

  const bloom = new UnrealBloomPass(new Vector2(1, 1), lowPower ? 0.55 : 0.7, 0.45, 0.9);
  composer.addPass(bloom);

  const lens = new ShaderPass(lensShader);
  if (lowPower) lens.uniforms.uAberration.value = 0;
  composer.addPass(lens);
  composer.addPass(new OutputPass());

  return {
    setSize(w: number, h: number) {
      composer.setSize(w, h);
      // bloom at reduced resolution is visually identical and much cheaper
      bloom.resolution.set(w * (lowPower ? 0.35 : 0.5), h * (lowPower ? 0.35 : 0.5));
    },
    render(time: number) {
      lens.uniforms.uTime.value = time;
      composer.render();
    },
  };
};
