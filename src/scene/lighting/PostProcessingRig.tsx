import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

declare global {
  interface Window {
    __BLOOM_COMPOSER_STATS__?: {
      calls: number;
      triangles: number;
    };
  }
}

/**
 * Selective HDR Bloom post-processing using an explicit HalfFloatType MSAA render target.
 * Threshold >= 1.08 ensures only HDR emissives (lanterns, bulbs, candle flames, sparkles) bloom.
 */
export function PostProcessingRig() {
  const { gl, scene, camera, size } = useThree();

  const pipeline = useMemo(() => {
    const dpr = gl.getPixelRatio();
    const target = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(size.width * dpr)),
      Math.max(1, Math.floor(size.height * dpr)),
      {
        type: THREE.HalfFloatType,
        samples: gl.capabilities.isWebGL2 ? 4 : 0,
      },
    );

    const composer = new EffectComposer(gl, target);
    composer.setPixelRatio(dpr);
    composer.setSize(size.width, size.height);

    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(size.width, size.height),
      0.28,
      0.24,
      1.08,
    );
    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    return { target, composer, renderPass, bloomPass, outputPass };
    // Recreate only if renderer/scene/camera identity changes; resize handled in effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera]);

  useEffect(() => {
    const dpr = gl.getPixelRatio();
    pipeline.composer.setPixelRatio(dpr);
    pipeline.composer.setSize(size.width, size.height);
    pipeline.bloomPass.resolution.set(size.width, size.height);
  }, [gl, pipeline, size.width, size.height]);

  useEffect(() => {
    gl.info.autoReset = false;
    return () => {
      gl.info.autoReset = true;
      window.__BLOOM_COMPOSER_STATS__ = undefined;
      pipeline.bloomPass.dispose();
      pipeline.outputPass.dispose();
      pipeline.composer.dispose();
      pipeline.target.dispose();
    };
  }, [gl, pipeline]);

  useFrame((_, delta) => {
    gl.info.reset();
    pipeline.composer.render(delta);
    window.__BLOOM_COMPOSER_STATS__ = {
      calls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
    };
  }, 1);

  return null;
}
