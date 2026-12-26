import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Beam, Box, COLORS, Glow, Mat } from './models';

// One small model per page, each standing on the same lit platform (deck height 0.15).
const DECK = 0.16;
const Deck = ({ children }) => <group position={[0, DECK, 0]}>{children}</group>;
const Cyl = ({ r = 0.1, r2 = r, h = 0.2, seg = 24, color, children, ...rest }) => <mesh castShadow {...rest}><cylinderGeometry args={[r, r2, h, seg]} />{children || <Mat color={color} />}</mesh>;
const Ball = ({ r = 0.1, color, children, ...rest }) => <mesh castShadow {...rest}><sphereGeometry args={[r, 24, 18]} />{children || <Mat color={color} />}</mesh>;
/** Runs fn(object, seconds) every frame. */
const useMotion = (fn) => {
  const ref = useRef();
  useFrame(({ clock }) => { if (ref.current) fn(ref.current, clock.elapsedTime); });
  return ref;
};
const useShape = (draw, options) => useMemo(() => {
  const shape = new THREE.Shape();
  draw(shape);
  const g = new THREE.ExtrudeGeometry(shape, { bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, ...options });
  g.computeBoundingBox();
  g.translate(0, 0, -(options.depth || 0) / 2);
  return g;
}, []); // eslint-disable-line
/** Rows of "text" on a sheet lying in the XY plane. */
const Lines = ({ x = 0, y = 0, z = 0.02, w = 0.5, n = 4, gap = 0.08, color = COLORS.grey }) => Array.from({ length: n }, (_, i) => (
  <mesh key={i} position={[x - (i === n - 1 ? w * 0.15 : 0), y - i * gap, z]}><planeGeometry args={[i === n - 1 ? w * 0.7 : w, 0.028]} /><meshBasicMaterial color={color} /></mesh>
));

const Figure = ({ color, phase, ...rest }) => {
  const ref = useMotion((o, t) => { o.position.y = Math.abs(Math.sin(t * 1.3 + phase)) * 0.05; o.rotation.y = Math.sin(t * 0.8 + phase) * 0.3; });
  return (
    <group {...rest}><group ref={ref}>
      <mesh castShadow position={[0, 0.34, 0]}><capsuleGeometry args={[0.15, 0.32, 6, 18]} /><Mat color={color} /></mesh>
      <Ball r={0.135} position={[0, 0.8, 0]} color="#f0c9a4" />
      <mesh position={[0, 0.83, -0.02]} scale={[1.06, 0.95, 1.06]}><sphereGeometry args={[0.135, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><Mat color={COLORS.night} /></mesh>
    </group></group>
  );
};
const People = () => (
  <Deck>
    <Cyl r={0.42} h={0.05} position={[0, 0.36, 0]} color={COLORS.white} /><Cyl r={0.05} r2={0.12} h={0.36} position={[0, 0.18, 0]} color={COLORS.steel} />
    <group position={[0, 0.52, 0]} rotation={[-0.35, 0, 0]}><Box size={[0.3, 0.2, 0.02]} color={COLORS.ink} /><mesh position={[0, 0, 0.012]}><planeGeometry args={[0.26, 0.16]} /><Glow color={COLORS.bright} /></mesh></group>
    {[COLORS.yellow, COLORS.white, COLORS.bright, COLORS.steel, COLORS.yellow].map((c, i) => { const a = (i * Math.PI * 2) / 5 + 0.3; return <Figure key={i} color={c} phase={i * 1.3} position={[Math.cos(a) * 0.88, 0, Math.sin(a) * 0.88]} />; })}
  </Deck>
);

const Research = () => {
  const atom = useMotion((o, t) => { o.rotation.y = t * 0.9; o.position.y = 1.5 + Math.sin(t * 1.2) * 0.06; });
  const bubbles = useRef([]);
  useFrame(({ clock }) => bubbles.current.forEach((b, i) => { if (!b) return; const t = (clock.elapsedTime * 0.45 + i / 5) % 1; b.position.y = 0.2 + t * 0.75; b.scale.setScalar(Math.sin(t * Math.PI) + 0.01); }));
  const flask = useMemo(() => [[0, 0], [0.42, 0], [0.45, 0.06], [0.14, 0.62], [0.14, 0.92], [0.18, 0.95]].map(([x, y]) => new THREE.Vector2(x, y)), []);
  const liquid = useMemo(() => [[0, 0.02], [0.4, 0.02], [0.42, 0.07], [0.25, 0.4], [0, 0.4]].map(([x, y]) => new THREE.Vector2(x, y)), []);
  return (
    <Deck>
      <group position={[-0.2, 0, 0.1]}>
        <mesh><latheGeometry args={[liquid, 32]} /><Glow color={COLORS.bright} intensity={1.1} /></mesh>
        <mesh><latheGeometry args={[flask, 32]} /><meshPhysicalMaterial color="#dfe6ff" transparent opacity={0.32} roughness={0.05} clearcoat={1} side={THREE.DoubleSide} depthWrite={false} /></mesh>
        {[0, 1, 2, 3, 4].map((i) => <mesh key={i} ref={(m) => { bubbles.current[i] = m; }} position={[Math.sin(i * 2.4) * 0.07, 0, Math.cos(i * 2.4) * 0.07]}><sphereGeometry args={[0.04, 12, 12]} /><Glow /></mesh>)}
      </group>
      {[0, 1, 2].map((i) => <group key={i} position={[0.5 + i * 0.2, 0, -0.35]}><Cyl r={0.055} h={0.55} position={[0, 0.36, 0]} color={[COLORS.yellow, COLORS.white, COLORS.bright][i]} /></group>)}
      <Box size={[0.66, 0.05, 0.2]} position={[0.7, 0.28, -0.35]} color={COLORS.steel} /><Box size={[0.66, 0.04, 0.24]} position={[0.7, 0.03, -0.35]} color={COLORS.steel} />
      <group ref={atom} position={[0.35, 1.5, 0]}><Ball r={0.1}><Glow /></Ball>
        {[0, 1, 2].map((i) => <group key={i} rotation={[Math.PI / 2, (i * Math.PI) / 3, 0]}><mesh><torusGeometry args={[0.42, 0.014, 8, 56]} /><Glow color={COLORS.bright} /></mesh><Ball r={0.045} position={[0.42, 0, 0]}><Glow color="#ffffff" intensity={1.2} /></Ball></group>)}
      </group>
    </Deck>
  );
};

const Page = ({ index }) => {
  const ref = useMotion((o, t) => { const k = (t * 0.28 + index / 3) % 1; o.rotation.z = Math.PI * k; o.visible = k > 0.02 && k < 0.98; });
  return <group ref={ref} position={[0, 0.03, 0]}><mesh castShadow position={[0.42, 0, 0]}><boxGeometry args={[0.8, 0.008, 1.06]} /><meshStandardMaterial color="#ffffff" side={THREE.DoubleSide} /></mesh></group>;
};
const Publications = () => {
  const book = useMotion((o, t) => { o.position.y = 0.62 + Math.sin(t * 1.1) * 0.05; });
  return (
    <Deck>
      {[[COLORS.yellow, 0], [COLORS.white, 0.13], [COLORS.bright, 0.26]].map(([c, y], i) => <group key={i} position={[0, y, 0]} rotation={[0, i * 0.22 - 0.2, 0]}><Box size={[1.15, 0.11, 0.8]} position={[0, 0.06, 0]} color={c} /><Box size={[1.08, 0.075, 0.76]} position={[0.05, 0.06, 0.03]} color="#ffffff" /></group>)}
      <group ref={book} rotation={[0.42, 0, 0]}>
        {[-1, 1].map((s) => <group key={s} rotation={[0, 0, s * 0.1]}><Box size={[0.88, 0.03, 1.14]} position={[s * 0.45, -0.045, 0]} color={COLORS.yellow} /><Box size={[0.82, 0.06, 1.06]} position={[s * 0.43, 0, 0]} color="#ffffff" />
          <group position={[s * 0.43, 0.032, -0.32]} rotation={[-Math.PI / 2, 0, 0]}><Lines w={0.58} n={7} gap={0.1} z={0.002} color="#8f9ac9" /></group></group>)}
        {[0, 1, 2].map((i) => <Page key={i} index={i} />)}
      </group>
    </Deck>
  );
};

const Gear = ({ r, teeth, color, speed, offset = 0, ...rest }) => {
  const ref = useMotion((o, t) => { o.rotation.z = t * speed + offset; });
  const geometry = useShape((s) => {
    const n = teeth * 4;
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, R = i % 4 < 2 ? r : r * 0.82; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); }
    const hole = new THREE.Path(); hole.absarc(0, 0, r * 0.32, 0, Math.PI * 2); s.holes.push(hole);
  }, { depth: 0.12 });
  return <group {...rest}><mesh ref={ref} geometry={geometry} castShadow><Mat color={color} /></mesh></group>;
};
const Projects = () => {
  const bars = useRef([]);
  useFrame(({ clock }) => bars.current.forEach((b, i) => { if (b) b.scale.x = 0.25 + 0.75 * (Math.sin(clock.elapsedTime * 0.7 + i * 1.1) * 0.5 + 0.5); }));
  return (
    <Deck>
      <group position={[-0.32, 0, -0.3]} rotation={[0, 0.25, 0]}>
        {[-0.5, 0.5].map((x) => <Cyl key={x} r={0.025} h={1.35} position={[x, 0.67, 0]} color={COLORS.steel} />)}
        <Box size={[1.25, 0.86, 0.06]} position={[0, 0.98, 0]} color={COLORS.white} />
        {[0, 1, 2, 3].map((i) => <group key={i} position={[-0.5, 1.26 - i * 0.18, 0.04]}><group ref={(g) => { bars.current[i] = g; }}><mesh position={[0.5, 0, 0]}><boxGeometry args={[1, 0.09, 0.02]} /><Glow color={i % 2 ? COLORS.yellow : COLORS.bright} intensity={1.15} /></mesh></group></group>)}
      </group>
      <Gear r={0.44} teeth={12} color={COLORS.yellow} speed={0.6} position={[0.5, 0.48, 0.42]} />
      <Gear r={0.28} teeth={8} color={COLORS.steel} speed={-0.9} offset={0.2} position={[1.08, 0.72, 0.42]} />
      <Box size={[1, 0.07, 0.3]} position={[0.7, 0.035, 0.42]} color={COLORS.ink} />
    </Deck>
  );
};

const star = (s, R = 0.15, r = 0.065) => { for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } };
const Achievements = () => {
  const cup = useMemo(() => [[0, 0], [0.3, 0], [0.3, 0.05], [0.09, 0.12], [0.06, 0.34], [0.12, 0.42], [0.34, 0.6], [0.42, 1.02], [0.38, 1.02], [0.3, 0.64], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), []);
  const trophy = useMotion((o, t) => { o.rotation.y = t * 0.6; });
  const badge = useShape(star, { depth: 0.05 });
  const stars = useRef([]);
  useFrame(({ clock }) => stars.current.forEach((s, i) => { if (!s) return; const a = clock.elapsedTime * 0.7 + (i * Math.PI * 2) / 3; s.position.set(Math.cos(a) * 0.95, 1.05 + Math.sin(a * 2) * 0.12, Math.sin(a) * 0.95); s.rotation.y = -a; }));
  const gold = <meshStandardMaterial color={COLORS.yellow} emissive="#a86b00" emissiveIntensity={0.35} metalness={0.65} roughness={0.22} side={THREE.DoubleSide} />;
  return (
    <Deck>
      <Box size={[0.74, 0.3, 0.74]} position={[0, 0.15, 0]} color={COLORS.white} />
      <group ref={trophy} position={[0, 0.3, 0]}>
        <mesh castShadow><latheGeometry args={[cup, 40]} />{gold}</mesh>
        {[-1, 1].map((s) => <mesh key={s} castShadow position={[s * 0.4, 0.78, 0]}><torusGeometry args={[0.17, 0.035, 10, 28]} />{gold}</mesh>)}
        <mesh geometry={badge} position={[0, 0.8, 0.4]}><Glow color="#ffffff" intensity={1.1} /></mesh>
      </group>
      {[-0.85, 0.85].map((x, i) => <group key={x} position={[x, 0, 0.2]}><Box size={[0.44, i ? 0.2 : 0.3, 0.44]} position={[0, i ? 0.1 : 0.15, 0]} color={COLORS.steel} /><Cyl r={0.15} h={0.05} position={[0, i ? 0.42 : 0.52, 0]} rotation={[Math.PI / 2, 0, 0]}>{gold}</Cyl></group>)}
      {[0, 1, 2].map((i) => <mesh key={i} ref={(m) => { stars.current[i] = m; }} geometry={badge}><Glow /></mesh>)}
    </Deck>
  );
};

const News = () => {
  const waves = useRef([]);
  useFrame(({ clock }) => waves.current.forEach((w, i) => { if (!w) return; const t = (clock.elapsedTime * 0.6 + i / 3) % 1; w.position.x = 0.42 + t * 0.7; w.scale.setScalar(0.5 + t); w.material.opacity = 1 - t; }));
  const paper = useMotion((o, t) => { o.position.y = 0.72 + Math.sin(t * 1.2) * 0.04; });
  const horn = useMotion((o, t) => { o.rotation.z = 0.25 + Math.sin(t * 2.2) * 0.07; });
  return (
    <Deck>
      <group ref={paper} position={[-0.38, 0.72, -0.15]} rotation={[-0.12, 0.3, 0]}>
        <Box size={[1.06, 1.3, 0.04]} position={[0.06, -0.04, -0.04]} color={COLORS.steel} /><Box size={[1.06, 1.3, 0.04]} color="#ffffff" />
        <mesh position={[0, 0.5, 0.025]}><planeGeometry args={[0.9, 0.15]} /><meshBasicMaterial color={COLORS.blue} /></mesh>
        <mesh position={[-0.22, 0.17, 0.025]}><planeGeometry args={[0.46, 0.38]} /><Glow intensity={1.02} /></mesh>
        <Lines x={0.25} y={0.33} w={0.4} n={5} z={0.026} /><Lines x={-0.22} y={-0.14} w={0.46} n={6} z={0.026} /><Lines x={0.25} y={-0.14} w={0.4} n={6} z={0.026} />
      </group>
      <group position={[0.55, 0.62, 0.5]} rotation={[0, -0.35, 0]}><group ref={horn}>
        <mesh castShadow rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.1, 0.32, 0.55, 28, 1, true]} /><meshStandardMaterial color={COLORS.yellow} side={THREE.DoubleSide} roughness={0.4} /></mesh>
        <Cyl r={0.11} h={0.24} position={[-0.38, 0, 0]} rotation={[0, 0, Math.PI / 2]} color={COLORS.white} /><Box size={[0.08, 0.3, 0.08]} position={[-0.26, -0.22, 0]} color={COLORS.ink} />
        {[0, 1, 2].map((i) => <mesh key={i} ref={(m) => { waves.current[i] = m; }} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.24, 0.014, 6, 32]} /><meshBasicMaterial color="#9db0ff" transparent depthWrite={false} /></mesh>)}
      </group></group>
    </Deck>
  );
};

const Contact = () => {
  const plane = useMotion((o, t) => { const a = t * 0.75; o.position.set(Math.cos(a) * 1.15, 1.3 + Math.sin(a * 2) * 0.18, Math.sin(a) * 1.15); o.rotation.set(0, -a, Math.sin(a * 2) * 0.25); });
  const mail = useMotion((o, t) => { o.position.y = 0.72 + Math.sin(t * 1.3) * 0.06; });
  const flap = useMotion((o, t) => { o.rotation.x = -0.35 - (Math.sin(t * 0.9) * 0.5 + 0.5) * 1.6; });
  const triangle = useShape((s) => { s.moveTo(-0.65, 0); s.lineTo(0.65, 0); s.lineTo(0, -0.48); s.closePath(); }, { depth: 0.015 });
  const dart = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.34, -0.22, 0, -0.2, 0, 0, -0.13, 0, 0, 0.34, 0, 0, -0.13, 0.22, 0, -0.2, 0, 0, 0.34, 0, -0.12, -0.17, 0, 0, -0.13], 3)); g.computeVertexNormals(); return g; }, []);
  return (
    <Deck>
      <group ref={mail} rotation={[-0.15, 0.2, 0]}>
        <Box size={[1.36, 0.9, 0.1]} color={COLORS.white} /><mesh geometry={triangle} position={[0, -0.44, 0.06]} rotation={[0, 0, Math.PI]}><Mat color={COLORS.steel} /></mesh>
        <Box size={[1.1, 0.7, 0.02]} position={[0, 0.2, 0.02]} color={COLORS.yellow} />
        <group ref={flap} position={[0, 0.44, 0.06]}><mesh geometry={triangle} castShadow><Mat color={COLORS.shell} /></mesh></group>
        <Ball r={0.085} position={[0, -0.02, 0.09]}><Glow /></Ball>
      </group>
      <group ref={plane} scale={1.15}><mesh geometry={dart} castShadow><meshStandardMaterial color="#ffffff" side={THREE.DoubleSide} emissive="#8fa2ff" emissiveIntensity={0.35} /></mesh></group>
    </Deck>
  );
};

const Gallery = () => {
  const iris = useMotion((o, t) => { o.scale.setScalar(0.8 + Math.sin(t * 1.2) * 0.2); });
  const prints = useRef([]);
  useFrame(({ clock }) => prints.current.forEach((p, i) => { if (p) { p.position.y = 0.95 + Math.sin(clock.elapsedTime + i * 2) * 0.07; p.rotation.y = [0.5, -0.5][i] + Math.sin(clock.elapsedTime * 0.7 + i) * 0.15; } }));
  return (
    <Deck>
      <group position={[0, 0.5, 0.32]}>
        <Box size={[1.15, 0.72, 0.4]} color={COLORS.white} /><Box size={[1.17, 0.28, 0.42]} position={[0, -0.05, 0]} color={COLORS.ink} /><Box size={[0.4, 0.16, 0.3]} position={[0, 0.43, 0]} color={COLORS.steel} />
        <Cyl r={0.31} h={0.3} position={[0, -0.02, 0.3]} rotation={[Math.PI / 2, 0, 0]} color={COLORS.steel} /><Cyl r={0.25} h={0.06} position={[0, -0.02, 0.45]} rotation={[Math.PI / 2, 0, 0]} color={COLORS.night} />
        <group ref={iris} position={[0, -0.02, 0.485]}><mesh><circleGeometry args={[0.15, 28]} /><Glow color={COLORS.bright} intensity={1.3} /></mesh></group>
        <mesh position={[0.06, 0.05, 0.49]}><circleGeometry args={[0.035, 16]} /><meshBasicMaterial color="#ffffff" /></mesh>
        <Cyl r={0.07} h={0.06} position={[0.4, 0.39, 0]}><Glow /></Cyl>
      </group>
      {[[-0.75, COLORS.bright], [0.75, COLORS.yellow]].map(([x, c], i) => <group key={x} ref={(g) => { prints.current[i] = g; }} position={[x, 0.95, -0.45]}><Box size={[0.68, 0.78, 0.03]} color="#ffffff" /><mesh position={[0, 0.07, 0.018]}><planeGeometry args={[0.56, 0.52]} /><meshBasicMaterial color={c} /></mesh><mesh position={[0, -0.09, 0.02]}><circleGeometry args={[0.2, 3, Math.PI / 6]} /><meshBasicMaterial color={COLORS.blue} /></mesh></group>)}
    </Deck>
  );
};

const Verify = () => {
  const glass = useMotion((o, t) => { o.position.set(Math.sin(t * 0.9) * 0.36, 0.86 + Math.cos(t * 1.3) * 0.24, 0.38); });
  const scan = useMotion((o, t) => { o.position.y = Math.sin(t * 1.4) * 0.5; });
  const badge = useMotion((o, t) => { o.rotation.y = Math.sin(t * 1.1) * 0.5; });
  const tick = useShape((s) => [[-0.13, 0.01], [-0.075, 0.065], [-0.03, 0.015], [0.09, 0.14], [0.145, 0.085], [-0.03, -0.095]].forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)), { depth: 0.03, bevelEnabled: false });
  return (
    <Deck>
      <group position={[-0.08, 0.76, -0.12]} rotation={[-0.14, 0.12, 0]}>
        <Box size={[1.5, 1.14, 0.05]} color={COLORS.yellow} /><Box size={[1.4, 1.04, 0.06]} color="#ffffff" />
        <mesh position={[0, 0.34, 0.034]}><planeGeometry args={[0.8, 0.09]} /><meshBasicMaterial color={COLORS.blue} /></mesh><Lines y={0.14} w={0.95} n={3} gap={0.12} z={0.034} />
        <group ref={scan}><mesh position={[0, 0, 0.05]}><planeGeometry args={[1.42, 0.022]} /><Glow color={COLORS.bright} intensity={2} /></mesh></group>
        <group ref={badge} position={[0.46, -0.3, 0.09]}><Cyl r={0.2} h={0.05} seg={6} rotation={[Math.PI / 2, 0, 0]} color={COLORS.blue} /><mesh geometry={tick} position={[0, -0.02, 0.05]}><Glow /></mesh></group>
      </group>
      <group ref={glass}><mesh castShadow><torusGeometry args={[0.26, 0.036, 12, 40]} /><Mat color={COLORS.yellow} /></mesh>
        <mesh><circleGeometry args={[0.25, 32]} /><meshPhysicalMaterial color="#cfd9ff" transparent opacity={0.28} roughness={0} clearcoat={1} depthWrite={false} /></mesh><Beam from={[0.19, -0.19, 0]} to={[0.46, -0.46, 0.06]} r={0.045} color={COLORS.ink} /></group>
    </Deck>
  );
};

const Notes = () => {
  const pencil = useMotion((o, t) => { o.position.set(-0.28 + ((t * 0.35) % 1) * 0.6, 0.42 + Math.abs(Math.sin(t * 9)) * 0.012, 0.12 + (Math.floor(t * 0.35) % 4) * 0.13 - 0.2); });
  const bulb = useMotion((o, t) => { o.position.y = 1.15 + Math.sin(t * 1.4) * 0.07; });
  return (
    <Deck>
      <Box size={[1.35, 0.1, 1.05]} position={[0.03, 0.05, 0]} rotation={[0, 0.15, 0]} color={COLORS.bright} /><Box size={[1.28, 0.1, 1]} position={[0, 0.16, 0]} rotation={[0, -0.08, 0]} color={COLORS.yellow} />
      <group position={[0, 0.24, 0]}><Box size={[1.2, 0.07, 0.95]} color="#ffffff" /><group position={[0.05, 0.037, -0.3]} rotation={[-Math.PI / 2, 0, 0]}><Lines w={0.85} n={5} gap={0.14} z={0.002} /></group>
        {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[-0.58, 0.03, -0.38 + i * 0.127]}><torusGeometry args={[0.05, 0.012, 8, 16]} /><Mat color={COLORS.ink} /></mesh>)}</group>
      <group ref={pencil}><group rotation={[0.35, 0, -0.5]}><Cyl r={0.04} h={0.62} seg={6} position={[0, 0.4, 0]} color={COLORS.yellow} /><Cyl r={0.04} r2={0.004} h={0.11} seg={6} position={[0, 0.035, 0]} color="#f0c9a4" /><Cyl r={0.042} h={0.07} position={[0, 0.74, 0]} color={COLORS.white} /></group></group>
      <group ref={bulb} position={[0.75, 1.15, -0.45]}><Ball r={0.2}><Glow intensity={1.5} /></Ball><Cyl r={0.09} h={0.15} position={[0, -0.24, 0]} color={COLORS.steel} /></group>
    </Deck>
  );
};

const Join = () => {
  const lid = useMotion((o, t) => { o.rotation.x = -(Math.sin(t * 0.8) * 0.5 + 0.5) * 0.7; });
  const plus = useMotion((o, t) => { o.position.y = 1.4 + Math.sin(t * 1.5) * 0.08; o.rotation.y = t * 0.8; });
  return (
    <Deck>
      <group position={[-0.38, 0, 0.12]}>
        <Box size={[1.05, 0.42, 0.42]} position={[0, 0.23, 0]} color={COLORS.yellow} /><group ref={lid} position={[0, 0.45, -0.21]}><Box size={[1.05, 0.16, 0.42]} position={[0, 0.08, 0.21]} color={COLORS.yellow} /><mesh position={[0, 0.2, 0.21]}><torusGeometry args={[0.15, 0.03, 8, 20, Math.PI]} /><Mat color={COLORS.ink} /></mesh></group>
        <Box size={[0.8, 0.3, 0.02]} position={[0, 0.42, 0]} color="#ffffff" /><Box size={[0.14, 0.12, 0.03]} position={[0, 0.38, 0.22]} color={COLORS.ink} />
      </group>
      <Figure color={COLORS.white} phase={0} position={[0.52, 0, 0.35]} /><Figure color={COLORS.bright} phase={2} position={[0.95, 0, -0.15]} />
      <group ref={plus} position={[0.72, 1.4, 0.1]}><mesh><boxGeometry args={[0.34, 0.1, 0.1]} /><Glow /></mesh><mesh><boxGeometry args={[0.1, 0.34, 0.1]} /><Glow /></mesh></group>
    </Deck>
  );
};

/** Shield with a padlock that opens and closes, circled by a key. */
const Login = () => {
  const shackle = useMotion((o, t) => { o.position.y = 0.17 + THREE.MathUtils.smoothstep(Math.sin(t * 0.9), 0.1, 0.8) * 0.13; });
  const shield = useMotion((o, t) => { o.position.y = 1.08 + Math.sin(t * 1.1) * 0.06; });
  const key = useMotion((o, t) => { const a = t * 0.7; o.position.set(Math.cos(a) * 1.2, 0.95 + Math.sin(a * 2) * 0.15, Math.sin(a) * 1.2); o.rotation.y = -a; });
  const outline = (k) => (s) => { s.moveTo(0, 0.86 * k); s.quadraticCurveTo(0.38 * k, 0.7 * k, 0.72 * k, 0.66 * k); s.quadraticCurveTo(0.76 * k, -0.35 * k, 0, -0.9 * k); s.quadraticCurveTo(-0.76 * k, -0.35 * k, -0.72 * k, 0.66 * k); s.quadraticCurveTo(-0.38 * k, 0.7 * k, 0, 0.86 * k); };
  const outer = useShape(outline(1), { depth: 0.12 }), inner = useShape(outline(0.84), { depth: 0.17 });
  return (
    <Deck>
      <Cyl r={0.5} r2={0.62} h={0.12} seg={6} position={[0, 0.06, 0]} color={COLORS.steel} />
      <group ref={shield}>
        <mesh geometry={outer} castShadow><Mat color={COLORS.yellow} /></mesh><mesh geometry={inner} castShadow><meshPhysicalMaterial color="#3048c8" roughness={0.25} metalness={0.4} clearcoat={1} /></mesh>
        <group position={[0, -0.02, 0.17]}>
          <group ref={shackle}><mesh castShadow position={[0, 0.04, 0]}><torusGeometry args={[0.15, 0.036, 10, 26, Math.PI]} /><Mat color={COLORS.steel} /></mesh>{[-0.15, 0.15].map((x) => <Cyl key={x} r={0.036} h={0.12} position={[x, -0.01, 0]} color={COLORS.steel} />)}</group>
          <Box size={[0.46, 0.36, 0.13]} position={[0, -0.05, 0]} color={COLORS.white} /><mesh position={[0, -0.03, 0.07]}><circleGeometry args={[0.05, 20]} /><Glow /></mesh><mesh position={[0, -0.1, 0.07]}><planeGeometry args={[0.032, 0.12]} /><Glow /></mesh>
        </group>
      </group>
      <group ref={key}><mesh castShadow><torusGeometry args={[0.11, 0.032, 10, 24]} /><Mat color={COLORS.yellow} /></mesh><Box size={[0.34, 0.05, 0.05]} position={[0.28, 0, 0]} color={COLORS.yellow} /><Box size={[0.045, 0.1, 0.05]} position={[0.4, -0.06, 0]} color={COLORS.yellow} /><Box size={[0.045, 0.08, 0.05]} position={[0.31, -0.05, 0]} color={COLORS.yellow} /></group>
    </Deck>
  );
};

export const PAGE_MODELS = { login: Login, people: People, research: Research, publications: Publications, projects: Projects, achievements: Achievements, news: News, contact: Contact, gallery: Gallery, verify: Verify, notes: Notes, join: Join };
