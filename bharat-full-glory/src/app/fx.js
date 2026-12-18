// Screen-space finishing for the restored views: ambient occlusion, the soft darkening where
// surfaces meet (under eaves, in corners, at the foot of walls and figures) that direct light
// alone does not give. Uses three's GTAOPass.
//
// It costs a second drawing of the scene each frame, so it is used only where there is room for
// it: on a fine pointer (a desktop or laptop), never in AR, and not in the Today view, where the
// scan's photographs already carry their own shading. ?fx=0 turns it off, ?fx=1 forces it on.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function createFx({ renderer, scene, camera }) {
  const param = new URLSearchParams(location.search).get('fx');
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const wanted = param === '1' || (param !== '0' && !coarse);
  if (!wanted) return { enabled: false, render: () => renderer.render(scene, camera) };

  let composer = null;
  let gtao = null;
  let failed = false;
  const size = new THREE.Vector2();
  const last = new THREE.Vector2(-1, -1);

  function build() {
    renderer.getSize(size);
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, target);
    composer.addPass(new RenderPass(scene, camera));
    gtao = new GTAOPass(scene, camera, size.x, size.y);
    gtao.blendIntensity = 0.82;
    // Roof shelter already attenuates broad sky light. Concentrate the
    // existing sample budget at feet, tread returns and carved reveals.
    // A shallow thickness reduces dark halos across pierced screens.
    gtao.updateGtaoMaterial({ radius: .62, distanceExponent: 1.8, thickness: .33, scale: 1.22, samples: 12 });
    composer.addPass(gtao);
    composer.addPass(new OutputPass());
  }

  // The stage changes resolution while the camera moves; follow it.
  function sync() {
    renderer.getDrawingBufferSize(size);
    if (size.equals(last)) return;
    last.copy(size);
    const pr = renderer.getPixelRatio();
    renderer.getSize(size);
    composer.setPixelRatio(pr);
    composer.setSize(size.x, size.y);
  }

  return {
    enabled: true,
    // plain = draw directly (Today view, AR, or after a failure).
    render(plain) {
      if (plain || failed) {
        renderer.render(scene, camera);
        return;
      }
      try {
        if (!composer) build();
        sync();
        composer.render();
      } catch (e) {
        failed = true;
        console.warn('ambient occlusion turned off', e);
        renderer.setRenderTarget(null);
        renderer.render(scene, camera);
      }
    },
  };
}
