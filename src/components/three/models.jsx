import React, { Suspense, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const COLORS = {
  night: '#0b1233', white: '#f3f5ff', shell: '#c9d1f5', grey: '#8f9ac9', ink: '#2a3a8c', steel: '#b9c4f2',
  blue: '#2b3c96', bright: '#5b78ff', yellow: '#ffcd34', panel: '#1a2f9e', leaf: '#4c8f86',
};

export const Mat = ({ color = COLORS.white, ...rest }) => <meshStandardMaterial color={color} roughness={0.42} metalness={0.15} {...rest} />;
/** Brighter than white, so the bloom pass turns it into light. */
export const Glow = ({ color = COLORS.yellow, intensity = 1.6 }) => {
  const c = useMemo(() => new THREE.Color(color).multiplyScalar(intensity), [color, intensity]);
  return <meshBasicMaterial color={c} toneMapped={false} />;
};

export const Box = ({ size = [1, 1, 1], color, children, ...rest }) => (
  <mesh castShadow receiveShadow {...rest}><boxGeometry args={size} />{children || <Mat color={color} />}</mesh>
);

const UP = new THREE.Vector3(0, 1, 0);
/** A thin strut between two points. */
export const Beam = ({ from, to, r = 0.018, color = COLORS.ink }) => {
  const { position, quaternion, length } = useMemo(() => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    return { position: a.clone().add(b).multiplyScalar(0.5), length: dir.length(), quaternion: new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()) };
  }, [from, to]);
  return <mesh castShadow position={position} quaternion={quaternion}><cylinderGeometry args={[r, r, length, 6]} /><Mat color={color} /></mesh>;
};

const hexagon = (r) => {
  const shape = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3; // flat side faces the viewer
    shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  return shape;
};
export const HexSlab = ({ r, h, bevel = 0.05, children, ...rest }) => {
  const geometry = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(hexagon(r - bevel), { depth: h - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, bevel, 0);
    return g;
  }, [r, h, bevel]);
  return <mesh geometry={geometry} castShadow receiveShadow {...rest}>{children}</mesh>;
};
const HexRing = ({ r, width = 0.035, ...rest }) => {
  const geometry = useMemo(() => {
    const shape = hexagon(r);
    shape.holes.push(hexagon(r - width));
    const g = new THREE.ShapeGeometry(shape);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [r, width]);
  return <mesh geometry={geometry} {...rest}>{rest.children}</mesh>;
};

const FONT = new URL('/fonts/archivo-700.ttf', globalThis.location.origin).href; // in full: the letters are measured in yet another thread, which has no address of its own

/** Name lying on the deck. Suspends on its own, so a slow font never holds back the model. */
const DeckLabel = ({ children, active, position }) => (
  <Suspense fallback={null}>
    <Text font={FONT} fontSize={Math.min(0.25, 2.4 / children.length)} position={position} rotation={[-Math.PI / 2 + 0.22, 0, 0]} anchorX="center" anchorY="middle">
      {children}<meshBasicMaterial color={active ? COLORS.yellow : '#ffffff'} toneMapped={false} />
    </Text>
  </Suspense>
);

export const PLATFORM = 1.62;
/** Platform with a lit edge and its name set into the front of the deck. */
export const Platform = ({ active, label }) => (
  <group>
    <HexSlab r={PLATFORM} h={0.3} position={[0, -0.15, 0]}><meshPhysicalMaterial color="#1c2a78" roughness={0.35} metalness={0.35} clearcoat={0.6} clearcoatRoughness={0.3} /></HexSlab>
    <HexRing r={PLATFORM - 0.1} position={[0, 0.17, 0]}><Glow color={active ? COLORS.yellow : COLORS.bright} intensity={active ? 1.8 : 1.35} /></HexRing>
    <HexSlab r={PLATFORM * 1.025} h={0.05} bevel={0.015} position={[0, -0.2, 0]}><Glow color={active ? COLORS.yellow : COLORS.bright} intensity={active ? 1.7 : 1.1} /></HexSlab>
    {label && <DeckLabel active={active} position={[0, 0.2, 0.98]}>{label}</DeckLabel>}
  </group>
);

const Tree = ({ s = 1, ...rest }) => (
  <group scale={s} {...rest}>
    <mesh castShadow position={[0, 0.24, 0]}><coneGeometry args={[0.13, 0.34, 7]} /><Mat color={COLORS.leaf} /></mesh>
    <mesh position={[0, 0.04, 0]}><cylinderGeometry args={[0.025, 0.025, 0.1, 5]} /><Mat color={COLORS.ink} /></mesh>
  </group>
);

const Turbine = ({ speed = 1.6, height = 1.5, ...rest }) => {
  const rotor = useRef();
  useFrame((_, dt) => { if (rotor.current) rotor.current.rotation.z -= Math.min(dt, 0.1) * speed; });
  return (
    <group {...rest}>
      <mesh castShadow position={[0, height / 2, 0]}><cylinderGeometry args={[0.028, 0.055, height, 10]} /><Mat /></mesh>
      <Box size={[0.1, 0.1, 0.24]} position={[0, height, 0.02]} />
      <group ref={rotor} position={[0, height, 0.17]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.055, 0.055, 0.07, 10]} /><Mat color={COLORS.yellow} /></mesh>
        {[0, 1, 2].map((i) => (
          <group key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]}>
            <mesh castShadow position={[0, 0.37, 0]} scale={[1, 1, 0.3]}><coneGeometry args={[0.055, 0.7, 6]} /><Mat /></mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

/** Solar panel that slowly follows the sun. */
const Solar = ({ w = 0.62, d = 0.4, ...rest }) => {
  const tilt = useRef();
  useFrame(({ clock }) => { if (tilt.current) tilt.current.rotation.x = 0.5 + Math.sin(clock.elapsedTime * 0.5) * 0.14; });
  return (
    <group {...rest}>
      <mesh position={[0, 0.11, 0]}><cylinderGeometry args={[0.02, 0.02, 0.22, 6]} /><Mat color={COLORS.grey} /></mesh>
      <group ref={tilt} position={[0, 0.23, 0]}>
        <Box size={[w, 0.03, d]} color={COLORS.grey} />
        {[-1, 0, 1].map((x) => [-0.5, 0.5].map((z) => (
          <mesh key={`${x}${z}`} position={[(x * w) / 3.1, 0.018, z * d * 0.48]}>
            <boxGeometry args={[w / 3.5, 0.012, d * 0.42]} />
            <meshPhysicalMaterial color={COLORS.panel} emissive={COLORS.bright} emissiveIntensity={0.12} roughness={0.12} metalness={0.5} clearcoat={1} />
          </mesh>
        )))}
      </group>
    </group>
  );
};

const Renewables = () => (
  <>
    <Turbine position={[-0.42, 0.15, -0.35]} height={1.35} />
    <Turbine position={[0.45, 0.15, -0.5]} height={1.05} speed={2.2} />
    <Solar position={[-0.35, 0.15, 0.45]} />
    <Solar position={[0.42, 0.15, 0.3]} />
  </>
);

const House = ({ solar, ...rest }) => (
  <group {...rest}>
    <Box size={[0.42, 0.32, 0.42]} position={[0, 0.16, 0]} />
    <mesh castShadow position={[0, 0.43, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[0.38, 0.24, 4]} /><Mat color={solar ? COLORS.panel : COLORS.grey} /></mesh>
    <mesh position={[0, 0.15, 0.212]}><planeGeometry args={[0.13, 0.13]} /><Glow /></mesh>
  </group>
);

const Microgrid = () => (
  <>
    <House solar position={[-0.5, 0.15, -0.15]} rotation={[0, 0.3, 0]} />
    <House position={[0.45, 0.15, -0.35]} rotation={[0, -0.4, 0]} />
    <House solar position={[0.22, 0.15, 0.5]} rotation={[0, 0.1, 0]} />
    <Turbine position={[-0.1, 0.15, -0.65]} height={1.1} speed={2.6} />
    <Tree position={[-0.4, 0.15, 0.55]} /><Tree position={[-0.68, 0.15, 0.4]} s={0.8} /><Tree position={[0.85, 0.15, 0.1]} s={0.9} />
  </>
);

const Pylon = ({ h = 1.7, ...rest }) => {
  const parts = useMemo(() => {
    const b = 0.24, t = 0.06, list = [];
    const at = (k) => b + (t - b) * k;
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    corners.forEach(([x, z]) => list.push([[x * b, 0, z * b], [x * t, h, z * t]]));
    [0, 0.28, 0.52, 0.74].forEach((k, i, all) => {
      const n = all[i + 1] ?? 1;
      corners.forEach(([x, z], c) => {
        const [x2, z2] = corners[(c + 1) % 4];
        list.push([[x * at(k), k * h, z * at(k)], [x2 * at(n), n * h, z2 * at(n)]]);
      });
    });
    [0.66, 0.82, 0.96].forEach((k, i) => { const w = [0.5, 0.42, 0.3][i]; list.push([[-w, k * h, 0], [w, k * h, 0]]); });
    return list;
  }, [h]);
  const geometry = useMemo(() => mergeGeometries(parts.map(([a, b], i) => {
    const from = new THREE.Vector3(...a), dir = new THREE.Vector3(...b).sub(from), r = i < 4 ? 0.022 : 0.013;
    const g = new THREE.CylinderGeometry(r, r, dir.length(), 5, 1, true);
    const middle = from.clone().addScaledVector(dir, 0.5);
    return g.applyMatrix4(new THREE.Matrix4().compose(middle, new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize()), new THREE.Vector3(1, 1, 1)));
  })), [parts]);
  return <mesh castShadow geometry={geometry} {...rest}><Mat color={COLORS.steel} /></mesh>;
};

/** Dot of current moving along a curve. */
export const Pulse = ({ curve, offset = 0, speed = 0.25, size = 0.06, color = COLORS.yellow }) => {
  const ref = useRef();
  const point = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = (((clock.elapsedTime * speed + offset) % 1) + 1) % 1;
    ref.current.position.copy(curve.getPoint(t, point));
    ref.current.scale.setScalar(Math.max(0.001, Math.sin(t * Math.PI)));
  });
  return <mesh ref={ref}><sphereGeometry args={[size, 12, 12]} /><Glow color={color} intensity={2.2} /></mesh>;
};

const Transmission = () => {
  const wires = useMemo(() => [-0.42, 0, 0.42].map((z) => new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.55, 1.45, z), new THREE.Vector3(0, 1.05, z), new THREE.Vector3(0.55, 1.25, z),
  )), []);
  return (
    <>
      <Pylon position={[-0.55, 0.15, 0]} rotation={[0, Math.PI / 2, 0]} h={1.6} />
      <Pylon position={[0.55, 0.15, 0]} rotation={[0, Math.PI / 2, 0]} h={1.35} />
      {wires.map((curve, i) => (
        <group key={i}>
          <mesh><tubeGeometry args={[curve, 16, 0.01, 5]} /><Mat color={COLORS.steel} /></mesh>
          <Pulse curve={curve} offset={i / 3} speed={0.5} size={0.045} />
        </group>
      ))}
      <Box size={[0.4, 0.26, 0.3]} position={[0, 0.28, 0.55]} color={COLORS.white} />
    </>
  );
};

/** Battery racks charge up, and a car sits at the charger. */
const Storage = () => {
  const bars = useRef([]);
  useFrame(({ clock }) => {
    const level = (Math.sin(clock.elapsedTime * 0.8) * 0.5 + 0.5) * 5;
    bars.current.forEach((bar, i) => bar && (bar.emissiveIntensity = i % 4 < level ? 2.6 : 0.1));
  });
  return (
    <>
      {[-0.55, 0.05].map((x, r) => (
        <group key={x} position={[x, 0.15, -0.4]}>
          <Box size={[0.48, 0.95, 0.42]} position={[0, 0.475, 0]} />
          <Box size={[0.2, 0.06, 0.2]} position={[0, 0.98, 0]} color={COLORS.ink} />
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[0, 0.2 + i * 0.19, 0.215]}>
              <boxGeometry args={[0.32, 0.12, 0.02]} />
              <meshStandardMaterial ref={(m) => { bars.current[r * 4 + i] = m; }} color={COLORS.bright} emissive={COLORS.bright} emissiveIntensity={1} />
            </mesh>
          ))}
        </group>
      ))}
      <Box size={[0.16, 0.5, 0.13]} position={[0.72, 0.4, 0.02]} color={COLORS.blue} />
      <mesh position={[0.72, 0.52, 0.09]}><planeGeometry args={[0.09, 0.1]} /><Glow /></mesh>
      <group position={[0.08, 0.15, 0.5]}>
        <Box size={[0.82, 0.16, 0.36]} position={[0, 0.16, 0]} color={COLORS.yellow} />
        <Box size={[0.44, 0.15, 0.31]} position={[-0.03, 0.31, 0]} color={COLORS.ink} />
        {[-0.25, 0.25].map((x) => [-0.17, 0.17].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.08, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.08, 0.08, 0.06, 14]} /><Mat color={COLORS.ink} /></mesh>
        )))}
      </group>
    </>
  );
};

/** Robot arm working a conveyor, next to a control cabinet. */
const Automation = () => {
  const arm = useRef();
  const elbow = useRef();
  const boxes = useRef([]);
  const lamps = useRef([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (arm.current) arm.current.rotation.y = Math.sin(t * 0.8) * 0.9;
    if (elbow.current) elbow.current.rotation.z = Math.sin(t * 1.6) * 0.16;
    boxes.current.forEach((box, i) => { if (box) box.position.x = (((t * 0.22 + i / 3) % 1) - 0.5) * 1.5; });
    lamps.current.forEach((lamp, i) => { if (lamp) lamp.scale.setScalar(0.75 + Math.sin(t * 2 + i * 2) * 0.35); });
  });
  return (
    <group position={[0, 0.15, 0]}>
      <Box size={[1.75, 0.16, 0.36]} position={[0, 0.12, 0.52]} color={COLORS.steel} />
      <Box size={[1.7, 0.03, 0.28]} position={[0, 0.215, 0.52]} color={COLORS.ink} />
      {[0, 1, 2].map((i) => <group key={i} ref={(g) => { boxes.current[i] = g; }}><Box size={[0.2, 0.18, 0.2]} position={[0, 0.32, 0.52]} color={COLORS.white} /></group>)}
      <group ref={arm} position={[0.25, 0, -0.15]}>
        <mesh castShadow position={[0, 0.1, 0]}><cylinderGeometry args={[0.22, 0.26, 0.2, 20]} /><Mat color={COLORS.steel} /></mesh>
        <Beam from={[0, 0.15, 0]} to={[0.16, 0.82, 0]} r={0.07} color={COLORS.yellow} />
        <mesh position={[0.16, 0.82, 0]}><sphereGeometry args={[0.1, 14, 14]} /><Mat color={COLORS.ink} /></mesh>
        <group ref={elbow} position={[0.16, 0.82, 0]}>
          <Beam from={[0, 0, 0]} to={[-0.6, 0.2, 0]} r={0.055} color={COLORS.yellow} />
          <Beam from={[-0.6, 0.2, 0]} to={[-0.66, -0.12, 0]} r={0.035} color={COLORS.steel} />
        </group>
      </group>
      <Box size={[0.42, 0.85, 0.32]} position={[-0.68, 0.43, -0.35]} />
      <mesh position={[-0.68, 0.6, -0.185]}><planeGeometry args={[0.3, 0.22]} /><Glow color={COLORS.bright} intensity={1.3} /></mesh>
      {[0, 1, 2].map((i) => <mesh key={i} ref={(m) => { lamps.current[i] = m; }} position={[-0.78 + i * 0.1, 0.38, -0.18]}><circleGeometry args={[0.03, 12]} /><Glow /></mesh>)}
    </group>
  );
};

/** 5G tower and satellite dish. */
const Communication = () => {
  const waves = useRef([]);
  const dish = useRef();
  useFrame(({ clock }) => {
    waves.current.forEach((wave, i) => {
      if (!wave) return;
      const t = (clock.elapsedTime * 0.4 + i / 4) % 1;
      wave.scale.setScalar(0.12 + t * 1.15);
      wave.material.opacity = (1 - t) ** 1.5;
    });
    if (dish.current) dish.current.rotation.y = Math.sin(clock.elapsedTime * 0.35) * 0.7 + 0.4;
  });
  return (
    <group position={[0, 0.15, 0]}>
      <group position={[-0.28, 0, -0.1]}>
        <Pylon h={1.55} />
        <mesh position={[0, 1.68, 0]}><cylinderGeometry args={[0.02, 0.03, 0.4, 8]} /><Mat /></mesh>
        {[0, 1, 2].map((i) => <group key={i} rotation={[0, (i * Math.PI * 2) / 3, 0]}><Box size={[0.13, 0.42, 0.06]} position={[0, 1.42, 0.2]} /></group>)}
        <mesh position={[0, 1.92, 0]}><sphereGeometry args={[0.07, 16, 16]} /><Glow intensity={2} /></mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} ref={(m) => { waves.current[i] = m; }} position={[0, 1.92, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.85, 0.016, 6, 56]} /><meshBasicMaterial color="#9db0ff" transparent depthWrite={false} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <group position={[0.62, 0, 0.2]}>
        <mesh castShadow position={[0, 0.2, 0]}><cylinderGeometry args={[0.05, 0.12, 0.4, 12]} /><Mat color={COLORS.steel} /></mesh>
        <group ref={dish} position={[0, 0.48, 0]}>
          <group rotation={[0.85, 0, 0]}>
            <mesh castShadow scale={[1, 0.42, 1]} rotation={[Math.PI, 0, 0]} position={[0, 0.16, 0]}><sphereGeometry args={[0.4, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={COLORS.white} side={THREE.DoubleSide} roughness={0.4} /></mesh>
            <Beam from={[0, 0, 0]} to={[0, 0.42, 0]} r={0.014} />
            <mesh position={[0, 0.44, 0]}><sphereGeometry args={[0.045, 12, 12]} /><Glow /></mesh>
          </group>
        </group>
      </group>
      <Box size={[0.34, 0.3, 0.26]} position={[-0.75, 0.15, 0.42]} />
    </group>
  );
};

/** Wireless link: a faint dotted arc with a packet of data travelling along it. */
export const Wireless = ({ from, to, delay = 0 }) => {
  const curve = useMemo(() => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const middle = a.clone().add(b).multiplyScalar(0.5);
    middle.y = Math.max(a.y, b.y) + a.distanceTo(b) * 0.36;
    return new THREE.QuadraticBezierCurve3(a, middle, b);
  }, [from, to]);
  const material = useRef();
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  useFrame(({ clock }) => { if (material.current) material.current.uniforms.uTime.value = clock.elapsedTime * 0.3 + delay; });
  return (
    <mesh>
      <tubeGeometry args={[curve, 60, 0.022, 6]} />
      <shaderMaterial
        ref={material} uniforms={uniforms} transparent depthWrite={false} toneMapped={false}
        vertexShader="varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }"
        fragmentShader="uniform float uTime; varying vec2 vUv;
          void main(){ float dash = step(0.5, fract(vUv.x * 26.0)); float t = fract(uTime - vUv.x);
          float ends = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.72, vUv.x); float head = pow(1.0 - t, 7.0) * smoothstep(0.0, 0.08, t) * ends; vec3 c = mix(vec3(0.62, 0.7, 1.0), vec3(1.0, 0.85, 0.35) * 2.4, head);
          gl_FragColor = vec4(c, dash * (0.26 * smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.85, vUv.x) + head)); }"
      />
    </mesh>
  );
};

/** AI chip under a turning security ring. */
const Security = () => {
  const ring = useRef();
  const core = useRef();
  useFrame(({ clock }) => {
    if (ring.current) { ring.current.rotation.y = clock.elapsedTime * 0.6; ring.current.rotation.x = Math.sin(clock.elapsedTime * 0.5) * 0.25; }
    if (core.current) core.current.emissiveIntensity = 1.3 + Math.sin(clock.elapsedTime * 2.4) * 0.8;
  });
  return (
    <group position={[0, 0.15, 0]}>
      <Box size={[1.15, 0.12, 1.15]} position={[0, 0.16, 0]} color={COLORS.ink} />
      <Box size={[0.68, 0.14, 0.68]} position={[0, 0.28, 0]} color={COLORS.blue} />
      <mesh position={[0, 0.37, 0]}><boxGeometry args={[0.34, 0.06, 0.34]} /><meshStandardMaterial ref={core} color={COLORS.yellow} emissive={COLORS.yellow} /></mesh>
      {[-0.4, -0.2, 0, 0.2, 0.4].map((p) => [0, 1, 2, 3].map((side) => (
        <group key={`${p}${side}`} rotation={[0, (side * Math.PI) / 2, 0]}><Box size={[0.06, 0.04, 0.2]} position={[p, 0.13, 0.64]} color={COLORS.grey} /></group>
      )))}
      <group ref={ring} position={[0, 0.8, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.62, 0.02, 8, 64]} /><Glow color={COLORS.bright} intensity={1.5} /></mesh>
        {[0, 1, 2].map((i) => {
          const a = (i * Math.PI * 2) / 3;
          return <mesh key={i} position={[Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62]}><octahedronGeometry args={[0.1]} /><Glow /></mesh>;
        })}
      </group>
    </group>
  );
};

const bolt = new THREE.Shape([[0.14, 0.62], [-0.28, -0.06], [-0.03, -0.06], [-0.16, -0.62], [0.3, 0.12], [0.04, 0.12], [0.3, 0.62]].map(([x, y]) => new THREE.Vector2(x, y)));

/** Smart grid hub: the lightning hexagon from the SESG logo. */
export const Hub = ({ active, label }) => {
  const mark = useRef();
  const rings = useRef([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (mark.current) { mark.current.rotation.y = Math.sin(t * 0.6) * 0.55; mark.current.position.y = 1.42 + Math.sin(t * 1.3) * 0.07; }
    rings.current.forEach((ring, i) => {
      if (!ring) return;
      ring.rotation.y = t * (i ? -0.35 : 0.25);
      ring.position.y = 0.78 + i * 0.16 + Math.sin(t * 1.3 + i) * 0.04;
    });
  });
  return (
    <group>
      <HexSlab r={1.62} h={0.34} position={[0, -0.15, 0]}><meshPhysicalMaterial color="#22339a" roughness={0.3} metalness={0.4} clearcoat={0.8} /></HexSlab>
      <HexSlab r={1.12} h={0.36} position={[0, 0.17, -0.12]}><meshPhysicalMaterial color="#3048c8" roughness={0.25} metalness={0.4} clearcoat={1} /></HexSlab>
      <HexRing r={1.52} position={[0, 0.215, 0]}><Glow color={active ? '#ffffff' : COLORS.yellow} intensity={1.5} /></HexRing>
      <group position={[0, 0, -0.12]}>
        {[1.0, 0.72].map((r, i) => <group key={r} ref={(g) => { rings.current[i] = g; }}><HexRing r={r} width={0.045}><Glow color={COLORS.bright} intensity={1.7} /></HexRing></group>)}
        <group ref={mark} position={[0, 1.42, 0]}>
          <mesh castShadow position={[0, 0, -0.09]} scale={0.92}>
            <extrudeGeometry args={[bolt, { depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4 }]} />
            <meshStandardMaterial color={COLORS.yellow} emissive="#ffb800" emissiveIntensity={0.75} roughness={0.3} metalness={0.2} />
          </mesh>
        </group>
      </group>
      {label && <DeckLabel active={active} position={[0, 0.24, 1.1]}>{label}</DeckLabel>}
    </group>
  );
};

/** Cable with light running through it. */
export const Current = ({ curve, speed = 0.4, offset = 0, radius = 0.04 }) => {
  const material = useRef();
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uBase: { value: new THREE.Color(COLORS.bright) }, uHot: { value: new THREE.Color(COLORS.yellow) } }), []);
  useFrame(({ clock }) => { if (material.current) material.current.uniforms.uTime.value = clock.elapsedTime * speed + offset; });
  return (
    <mesh>
      <tubeGeometry args={[curve, 40, radius, 8]} />
      <shaderMaterial
        ref={material} uniforms={uniforms} toneMapped={false}
        vertexShader="varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }"
        fragmentShader="uniform float uTime; uniform vec3 uBase, uHot; varying vec2 vUv;
          void main(){ float t = fract(uTime - vUv.x * 1.0); float ends = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x); float head = pow(1.0 - t, 6.0) * smoothstep(0.0, 0.06, t) * ends;
          gl_FragColor = vec4(uBase * 0.55 + uHot * head * 3.0, 1.0); }"
      />
    </mesh>
  );
};

/** Dark floor with a survey grid. A ring of light leaves the hub every few seconds. */
export const Floor = ({ size = 34 }) => {
  const material = useRef();
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  useFrame(({ clock }) => { if (material.current) material.current.uniforms.uTime.value = clock.elapsedTime; });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.75, 0]}>
      <planeGeometry args={[size, size]} />
      <shaderMaterial
        ref={material} uniforms={uniforms} transparent depthWrite={false} toneMapped={false}
        vertexShader="varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }"
        fragmentShader="uniform float uTime; varying vec2 p;
          void main(){ float d = length(p);
          vec2 g = abs(fract(p * 0.9 - 0.5) - 0.5) / fwidth(p * 0.9); vec2 w2 = fwidth(p * 0.9); float line = (1.0 - min(min(g.x, g.y), 1.0)) * (1.0 - smoothstep(0.08, 0.45, max(w2.x, w2.y)));
          float w = fract(uTime * 0.16) * 13.0; float ring = exp(-pow((d - w) * 1.6, 2.0)) * (1.0 - w / 13.0);
          float fade = smoothstep(12.0, 2.0, d);
          vec3 c = vec3(0.17, 0.27, 0.85) * (line * 0.38 + 0.26) + vec3(0.35, 0.47, 1.0) * ring * (0.35 + line);
          gl_FragColor = vec4(c, fade * (line * 0.5 + 0.38 + ring * 0.6)); }"
      />
    </mesh>
  );
};

export const MODELS = { hub: Hub, microgrid: Microgrid, renewables: Renewables, transmission: Transmission, storage: Storage, automation: Automation, communication: Communication, security: Security };

/** Never drawn. Holds one of each kind of material, so its shader stays ready while scenes come and go. */
export const Keeper = () => {
  const curve = useMemo(() => new THREE.LineCurve3(new THREE.Vector3(), new THREE.Vector3(1, 0, 0)), []);
  const box = <boxGeometry />;
  return (
    <group name="keeper" visible={false}>
      <mesh>{box}<Mat /></mesh><mesh>{box}<meshStandardMaterial side={THREE.DoubleSide} /></mesh><mesh>{box}<Glow /></mesh>
      <mesh>{box}<meshBasicMaterial transparent toneMapped={false} /></mesh><mesh>{box}<meshPhysicalMaterial clearcoat={1} /></mesh>
      <mesh>{box}<meshPhysicalMaterial clearcoat={1} transparent /></mesh><mesh>{box}<meshPhysicalMaterial clearcoat={1} transparent side={THREE.DoubleSide} /></mesh>
      <Current curve={curve} /><Wireless from={[0, 0, 0]} to={[1, 0, 0]} /><Floor size={1} />
    </group>
  );
};
