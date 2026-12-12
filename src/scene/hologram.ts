import { Color, Mesh, PlaneGeometry, ShaderMaterial, type Texture } from 'three';

const geometry = new PlaneGeometry(1, 1);

/**
 * Camera-facing projected cover: a tinted, scanlined screen floating above a planet,
 * with a faint beam narrowing down to it. Laid out in view space around the planet centre,
 * so it always reads upright.
 */
export const createHologram = (hue: string, lift: number) => {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uMap: { value: null as Texture | null },
      uHasMap: { value: 0 },
      uHue: { value: new Color(hue) },
      uW: { value: 4.4 },
      uH: { value: 2.75 },
      uLift: { value: lift },
      uScale: { value: 1 },
      uOpacity: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uW;
      uniform float uH;
      uniform float uLift;
      uniform float uScale;
      varying vec2 vLocal;
      void main() {
        vec2 local = vec2((uv.x - 0.5) * uW * uScale, uv.y * (uLift + uH * uScale));
        vLocal = local;
        vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        mv.xy += local;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform vec3 uHue;
      uniform float uW;
      uniform float uH;
      uniform float uLift;
      uniform float uScale;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vLocal;
      void main() {
        float w = uW * uScale;
        float h = uH * uScale;
        vec3 col;
        float a;

        if (vLocal.y >= uLift) {
          vec2 puv = vec2(vLocal.x / w + 0.5, (vLocal.y - uLift) / h);
          vec3 tex = uHasMap > 0.5 ? texture2D(uMap, puv).rgb : mix(uHue * 0.25, uHue * 0.6, puv.y);
          float lum = dot(tex, vec3(0.299, 0.587, 0.114));
          col = mix(tex * 1.15, uHue * (0.4 + lum * 1.4), 0.22);

          float scan = 0.82 + 0.18 * sin(puv.y * 140.0 - uTime * 5.0);
          float flicker = 0.96 + 0.04 * sin(uTime * 23.0 + puv.y * 3.0);
          col *= scan * flicker;

          vec2 edge = min(puv, 1.0 - puv) * vec2(w, h);
          float frame = 1.0 - smoothstep(0.0, 0.06, min(edge.x, edge.y));
          vec2 corner = step(min(puv, 1.0 - puv), vec2(0.14));
          float bracket = (1.0 - smoothstep(0.06, 0.12, min(edge.x, edge.y))) * corner.x * corner.y;
          col = mix(col, uHue * 1.2, clamp(frame * 0.6 + bracket, 0.0, 1.0));

          a = 0.82 + 0.18 * max(frame, bracket);
        } else {
          float t = vLocal.y / uLift;
          float half_ = mix(0.06, w * 0.42, t);
          float inside = smoothstep(half_, half_ * 0.5, abs(vLocal.x));
          col = uHue;
          a = inside * 0.16 * t * t;
        }

        gl_FragColor = vec4(col, a * uOpacity);
      }
    `,
  });

  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;

  return {
    mesh,
    setMap(tex: Texture) {
      material.uniforms.uMap.value = tex;
      material.uniforms.uHasMap.value = 1;
    },
    update(time: number, opacity: number, hover: number) {
      material.uniforms.uTime.value = time;
      material.uniforms.uScale.value = 1 + hover * 0.6;
      material.uniforms.uOpacity.value = opacity * (0.78 + hover * 0.22);
      mesh.visible = opacity > 0.01;
    },
  };
};
