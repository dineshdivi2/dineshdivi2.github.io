// Loads the drone scan and converts its materials to UNLIT photo materials.
//
// The scan's textures are baked photographs: light and shadow are already in the pixels. Shading
// them again with scene lights would darken or blow them out, and tone mapping would shift their
// colours. So every scan material becomes a MeshBasicMaterial with toneMapped = false, which shows
// the texture exactly as photographed. A small shader patch adds three controls shared by all scan
// materials:
//   uTint      - linear multiplier per mode (1 = daylight photo, ~0.1 = moonlit night)
//   uLamp*     - warm falloff around the restoration's lamp lights, so festival lamps visibly
//                light the old stone even though the scan itself is unlit (a cheap approximation)
//   uLens*     - evidence-lens tint toward the "scanned" confidence colour
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const MAX_LAMPS = 6;

export function createScanUniforms() {
  return {
    uTint: { value: new THREE.Color(1, 1, 1) },
    // 1 = fully shown; lower values dissolve the scan with a screen-door dither (no blending,
    // so nothing has to be depth-sorted) as the rebuilt platform takes its place.
    uAlpha: { value: 1 },
    uLensColor: { value: new THREE.Color(1, 1, 1) },
    uLensAmount: { value: 0 },
    uLampPos: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector3()) },
    uLampColor: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Color(0, 0, 0)) },
    uLampCount: { value: 0 },
    uLampRange: { value: 7 },
  };
}

export function patchScanMaterial(material, uniforms) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vScanWorld;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n  vScanWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vScanWorld;
        uniform vec3 uTint;
        uniform float uAlpha;
        uniform vec3 uLensColor;
        uniform float uLensAmount;
        uniform vec3 uLampPos[${MAX_LAMPS}];
        uniform vec3 uLampColor[${MAX_LAMPS}];
        uniform int uLampCount;
        uniform float uLampRange;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        if (uAlpha < 0.999) {
          float scanDither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          if (scanDither >= uAlpha) discard;
        }
        vec3 scanLight = uTint;
        for (int i = 0; i < ${MAX_LAMPS}; i++) {
          if (i >= uLampCount) break;
          float d = length(vScanWorld - uLampPos[i]) / uLampRange;
          float f = clamp(1.0 - d, 0.0, 1.0);
          scanLight += uLampColor[i] * f * f;
        }
        diffuseColor.rgb *= scanLight;
        float scanLum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        diffuseColor.rgb = mix(diffuseColor.rgb, uLensColor * (0.25 + 1.6 * scanLum), uLensAmount);`,
      );
  };
  material.customProgramCacheKey = () => 'hampi-scan-unlit-v2';
}

export function loadScan(url, onProgress, uniforms = createScanUniforms()) {
  const loader = new GLTFLoader();

  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        const root = gltf.scene;
        root.name = 'scan';
        const meshes = [];
        const maps = [];
        root.traverse((obj) => {
          if (!obj.isMesh) return;
          const src = obj.material;
          const basic = new THREE.MeshBasicMaterial({
            map: src.map || null,
            color: src.color ? src.color.clone() : new THREE.Color(1, 1, 1),
            side: src.side,
            transparent: src.transparent,
            alphaTest: src.alphaTest,
            opacity: src.opacity,
          });
          basic.name = src.name;
          basic.toneMapped = false; // keep the photo colours exactly
          patchScanMaterial(basic, uniforms);
          src.dispose();
          obj.material = basic;
          obj.userData.elementId = 'scan';
          meshes.push(obj);
          if (basic.map) maps.push(basic.map);
        });
        resolve({ root, meshes, maps, uniforms });
      },
      (event) => onProgress?.(event),
      (err) => reject(err),
    );
  });
}

// Upload textures to the GPU before the loader screen goes, a few per frame, so the first
// interaction does not stall. Reports 0..1.
export async function warmTextures(renderer, maps, onStep) {
  for (let i = 0; i < maps.length; i++) {
    renderer.initTexture(maps[i]);
    onStep?.((i + 1) / maps.length);
    if (i % 3 === 2) await new Promise((r) => requestAnimationFrame(r));
  }
}

// Average colour of the scan textures, used to colour the ground disc so the scan edge blends.
export function averageTextureColor(maps) {
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 8;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    let r = 0, g = 0, b = 0, n = 0;
    for (const m of maps) {
      const img = m.image;
      if (!img || !img.width) continue;
      ctx.clearRect(0, 0, 8, 8);
      ctx.drawImage(img, 0, 0, 8, 8);
      const d = ctx.getImageData(0, 0, 8, 8).data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 200) continue;
        r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
      }
    }
    if (!n) return null;
    // Canvas values are sRGB. Darken slightly so the disc reads as ground, not stone.
    return new THREE.Color().setRGB((r / n / 255) * 0.92, (g / n / 255) * 0.92, (b / n / 255) * 0.9, THREE.SRGBColorSpace);
  } catch {
    return null;
  }
}
