import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { host } from './host';
import { Current, Floor, Hub, MODELS, Platform, Wireless } from './models';

// The SESG logo as a working model: a hub with seven platforms around it.
// Each opens its research area; communication belongs to Smart Grid Technologies.
const RADIUS = 4.75;
const STEP = (Math.PI * 2) / 7;
const NODES = [
  { model: 'communication', area: '1', label: 'Communication', delay: 0 },
  { model: 'storage', area: '5', label: 'Storage' },
  { model: 'security', area: '7', label: 'Cyber & AI' },
  { model: 'microgrid', area: '2', label: 'Microgrids' },
  { model: 'automation', area: '6', label: 'Automation' },
  { model: 'transmission', area: '4', label: 'Stability' },
  { model: 'renewables', area: '3', label: 'Renewables' },
].map((node, i) => {
  const angle = i * STEP + Math.PI / 2;
  return { ...node, i, angle, position: [Math.cos(angle) * RADIUS, 0, Math.sin(angle) * RADIUS] };
});
const MAST = [NODES[0].position[0] - 0.28, 2.05, NODES[0].position[2] - 0.36];
const RECEIVERS = NODES.slice(1).map(({ position: [x, , z] }) => [x, 0.75, z]);

const easeOut = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; // slight overshoot
/**
 * Seconds this scene has been moving. Counted frame by frame, because the shared clock
 * restarts from zero whenever drawing pauses (scrolled away) and resumes.
 */
const useAge = () => {
  const age = useRef(0);
  const last = useRef(null);
  return (clock) => {
    const now = clock.elapsedTime;
    if (last.current !== null && now > last.current) age.current += Math.min(now - last.current, 0.1);
    last.current = now;
    return age.current;
  };
};

function Piece({ position, delay, onOpen, children }) {
  const ref = useRef();
  const lift = useRef(0);
  const age = useAge();
  const { still } = host;
  const [hover, setHover] = useState(false);
  useEffect(() => { if (!hover) return undefined; host.cursor(true); return () => host.cursor(false); }, [hover]);
  useFrame(({ clock }, dt) => {
    if (!ref.current) return;
    const t = still ? 1 : THREE.MathUtils.clamp((age(clock) - delay) / 1.1, 0, 1);
    const k = easeOut(t);
    lift.current = THREE.MathUtils.damp(lift.current, hover ? 0.4 : 0, 7, Math.min(dt, 0.1));
    ref.current.position.y = (1 - k) * -3.2 + lift.current + Math.sin(clock.elapsedTime * 0.8 + delay * 9) * 0.05 * t;
    ref.current.scale.setScalar(Math.max(0.001, k));
    ref.current.visible = t > 0;
  });
  return (
    <group position={position}>
      <group
        ref={ref}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); }}
        onPointerOut={() => setHover(false)}
        onClick={(e) => { e.stopPropagation(); if (e.delta < 8) onOpen(); }}
      >{children(hover)}</group>
    </group>
  );
}

function Cables() {
  const curves = useMemo(() => {
    const at = (a, r, y = -0.35) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    return [
      ...NODES.map(({ angle }) => new THREE.LineCurve3(at(angle, 1.2), at(angle, RADIUS - 1.3))),
      ...NODES.map(({ angle }) => new THREE.QuadraticBezierCurve3(at(angle + 0.3, RADIUS), at(angle + STEP / 2, RADIUS * 1.12), at(angle + STEP - 0.3, RADIUS))),
    ];
  }, []);
  const ref = useRef();
  const age = useAge();
  useFrame(({ clock }) => { if (ref.current) ref.current.visible = age(clock) > 1.1; });
  return <group ref={ref}>{curves.map((curve, i) => <Current key={i} curve={curve} offset={i * 0.29} speed={i < NODES.length ? 0.45 : 0.32} radius={i < NODES.length ? 0.045 : 0.03} />)}
    {RECEIVERS.map((to, i) => <Wireless key={`w${i}`} from={MAST} to={to} delay={i * 0.23} />)}</group>;
}

function Rig({ children }) {
  const group = useRef();
  const { size } = useThree();
  const { still } = host;
  const age = useAge();
  const look = useRef({ x: 0, y: 0 });
  useFrame(({ clock, pointer, camera }, dt) => {
    if (!group.current) return;
    const d = Math.min(dt, 0.1);
    const wide = size.width >= 1024;
    const settle = still ? 1 : 1 - Math.exp(-age(clock) * 1.1);
    look.current.x = THREE.MathUtils.damp(look.current.x, still ? 0 : pointer.x, 2.5, d);
    look.current.y = THREE.MathUtils.damp(look.current.y, still ? 0 : pointer.y, 2.5, d);
    group.current.rotation.y = (still ? 0 : Math.sin(clock.elapsedTime * 0.2) * 0.2) + look.current.x * 0.16 - (1 - settle) * 1.1;
    // Fit the whole model: by height beside the heading, by width below it.
    camera.fov = 34;
    const distance = (wide ? Math.max(19, 31.5 / (size.width / size.height)) : 20.4 / Math.min(size.width / size.height, 1.0)) * (1 + (1 - settle) * 0.25);
    const tilt = 0.72 - look.current.y * 0.05;
    camera.position.set(0, Math.sin(tilt) * distance, Math.cos(tilt) * distance);
    camera.lookAt(0, 0.2, 0);
  });
  return <group ref={group}>{children}</group>;
}

export default function GridScene({ areas, onOpen }) {
  const known = new Set(areas.map((a) => a.id));
  // The pieces arrive one after another, so they are also built one after another. Building all of them at once would freeze a phone for half a second.
  const [built, setBuilt] = useState(0);
  useEffect(() => {
    if (built > NODES.length) return undefined;
    const timer = setTimeout(() => setBuilt(built + 1), 100);
    return () => clearTimeout(timer);
  }, [built]);
  return (
      <Rig>
        <Piece position={[0, 0, 0]} delay={0.1} onOpen={() => onOpen('1')}>{(hover) => <Hub active={hover} label="Smart Grid" />}</Piece>
        {NODES.slice(0, built).filter((n) => known.has(n.area)).map((node) => {
          const Model = MODELS[node.model];
          return (
            <Piece key={node.model} position={node.position} delay={0.3 + node.i * 0.06} onOpen={() => onOpen(node.area)}>
              {(hover) => (<><Platform active={hover} label={node.label} /><group position={[0, 0, -0.26]}><Model /></group></>)}
            </Piece>
          );
        })}
        {built > NODES.length && <Cables />}
        <Floor />
      </Rig>
  );
}
