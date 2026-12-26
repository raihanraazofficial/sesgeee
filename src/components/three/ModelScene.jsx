import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Floor, MODELS, Platform } from './models';
import { PAGE_MODELS } from './pageModels';

function Turntable({ model, instant }) {
  const ref = useRef();
  const wide = useThree((s) => s.size.width >= 1024);
  const Model = PAGE_MODELS[model] || MODELS[model] || MODELS.hub;
  const grow = useRef(instant ? 1 : 0);
  useFrame(({ clock, pointer }, dt) => {
    if (!ref.current) return;
    grow.current = THREE.MathUtils.damp(grow.current, 1, 5, Math.min(dt, 0.05));
    ref.current.scale.setScalar(0.55 + 0.45 * grow.current);
    ref.current.rotation.y = (PAGE_MODELS[model] ? Math.sin(clock.elapsedTime * 0.4) * 0.45 - 0.1 : clock.elapsedTime * 0.25) + pointer.x * 0.3;
    ref.current.position.y = Math.sin(clock.elapsedTime * 0.9) * 0.05;
  });
  return (
    <group position={[0, -0.7, 0]} scale={wide ? 1 : 0.8}>
      <group ref={ref}>{model !== 'hub' && <Platform active />}<Model /></group>
      <Floor size={26} />
    </group>
  );
}

/** One platform from the home page model, slowly turning. Used in page headers. */
export default function ModelScene({ model = 'hub', instant }) {
  useFrame(({ camera }) => {
    camera.fov = 32;
    camera.position.set(0, 3, 6.6);
    camera.lookAt(0, 0, 0);
  });
  return <Turntable key={model} model={model} instant={instant} />;
}
