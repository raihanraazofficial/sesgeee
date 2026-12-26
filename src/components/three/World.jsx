import * as THREE from 'three';
import React, { Component, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { useReducedMotion } from 'motion/react';
import GridScene from './GridScene';
import ModelScene from './ModelScene';
import { COLORS, Keeper } from './models';

const phone = () => window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;

class Guard extends Component {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch() { this.props.onFail?.(); }
  render() { return this.state.broken ? null : this.props.children; }
}

/** Moves the picture so the model sits beside the heading (wide) or below it (narrow). */
function Offset({ x, y }) {
  useFrame(({ camera, size }) => {
    const wide = size.width >= 1024;
    camera.setViewOffset(size.width, size.height, wide ? -size.width * x : 0, wide ? 0 : -size.height * y, size.width, size.height);
  });
  return null;
}

/** Prepares the shaders off the main thread, then lets the first frame through. */
function Warmup({ onReady }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    // Shaders depend on where they draw. Because of the glow effect that is an off-screen buffer, not the canvas.
    const buffer = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    const samples = [...scene.getObjectByName('keeper').children];
    const materials = [];
    // Own check instead of compileAsync, which never finishes if the page changes while it waits.
    const deadline = performance.now() + 2500;
    const timer = setInterval(() => {
      const sample = samples.shift(); // one at a time: all together would freeze a phone for a fifth of a second
      if (sample) {
        gl.setRenderTarget(buffer);
        materials.push(...gl.compile(sample, camera, scene));
        gl.setRenderTarget(null);
        return;
      }
      if (performance.now() < deadline && materials.some((m) => gl.properties.get(m).currentProgram?.isReady() === false)) return;
      clearInterval(timer);
      onReady();
    }, 24);
    return () => { clearInterval(timer); buffer.dispose(); };
  }, []); // eslint-disable-line
  return null;
}

/** Draws about 60 pictures a second however fast the screen is, 30 while the page scrolls and none off screen. Kept out of React's state, because drawing the canvas component again takes long enough to feel while scrolling. */
function Pace({ visible }) {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    let frame, drawn = 0, scrolled = -1000;
    const onScroll = () => { scrolled = performance.now(); };
    const tick = (now) => {
      frame = requestAnimationFrame(tick);
      if (!visible.current || now - drawn < (now - scrolled < 200 ? 29 : 14)) return;
      drawn = now;
      invalidate();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll); };
  }, [invalidate, visible]);
  return null;
}

/** The site's one canvas, with the shared night lighting. Nothing is drawn while it is off screen. */
export default function World({ view, paused, onFail, className }) {
  const box = useRef(null);
  const visible = useRef(true);
  // Starting everything at once would freeze a phone for a moment, so it happens in steps with a pause between:
  // 0 canvas, 1 surroundings and shaders, 2 the model, 3 effects, 4 visible and moving.
  const [step, setStep] = useState(0);
  const ready = step >= 4;
  useEffect(() => {
    if (step === 1 || step > 3) return undefined; // the shaders say themselves when they are done
    const timer = setTimeout(() => setStep(step + 1), step ? 90 : 40);
    return () => clearTimeout(timer);
  }, [step]);
  const still = useReducedMotion();
  const [run, setRun] = useState(0); // new key = new canvas, after the graphics card drops this one
  // Phones draw at twice the basic resolution but without shadows. Chosen once: switching effects on and off
  // later would make the picture blink.
  const [mobile] = useState(phone);
  const [slow, setSlow] = useState(false); // only lowers the resolution
  const settled = useRef(false);
  useEffect(() => {
    if (!ready) return undefined;
    const timer = setTimeout(() => { settled.current = true; }, 5000); // ignore the busy first seconds
    return () => clearTimeout(timer);
  }, [ready]);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => { visible.current = entry.isIntersecting; }, { rootMargin: '80px' });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  const grid = view.kind === 'grid';
  const running = ready && !paused;
  return (
    <div ref={box} className={`${className} transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`}>
      <Guard onFail={onFail}>
        <Canvas
          key={run} flat shadows={!mobile} dpr={mobile ? [1, slow ? 1.5 : 2] : slow ? 1 : [1, 1.5]} camera={{ fov: 34, near: 2, far: 80 }}
          frameloop={running ? 'demand' : 'never'}
          resize={{ scroll: false }} // otherwise the canvas measures and redraws itself on every scroll step
          gl={{ antialias: false, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => { gl.debug.checkShaderErrors = import.meta.env.DEV; gl.domElement.addEventListener('webglcontextlost', () => setTimeout(() => { if (box.current) { setStep(0); setRun((n) => n + 1); } }, 400), { once: true }); }}
          style={{ touchAction: 'pan-y' }}
        >
          <color attach="background" args={[COLORS.night]} />
          <hemisphereLight args={['#aebcff', '#101a4d', 0.9]} />
          <directionalLight
            position={[5, 9, 6]} intensity={1.7} color="#f4f6ff" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006}
            shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8}
          />
          <directionalLight position={[-7, 4, -6]} intensity={1.6} color="#5f7dff" />
          {step >= 1 && <Environment resolution={64}>
            <Lightformer intensity={1.6} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} color="#8fa2ff" />
            <Lightformer intensity={2.2} position={[6, 2, 4]} rotation-y={-Math.PI / 3} scale={[3, 6, 1]} />
          </Environment>}
          {!slow && <PerformanceMonitor bounds={() => [22, 1000]} onDecline={() => { if (settled.current && visible.current) setSlow(true); }} />}
          <Keeper />
          {running && !still && <Pace visible={visible} />}
          {step >= 2 && (grid ? <GridScene areas={view.areas} onOpen={view.onOpen} /> : <ModelScene model={view.model} />)}
          <Offset x={grid ? 0.19 : 0.24} y={0.2} />
          {step >= 1 && <Warmup key={run} onReady={() => setStep(2)} />}
          {step >= 3 && <EffectComposer multisampling={4}>
            <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.95} luminanceSmoothing={0.15} radius={0.7} />
          </EffectComposer>}
        </Canvas>
      </Guard>
    </div>
  );
}
