// The 3D scene in a thread of its own: building and drawing it never holds up the page, its scrolling or its buttons.
import './workerShim';
import * as THREE from 'three';
import React, { Suspense } from 'react';
import { createPointerEvents, createRoot, extend } from '@react-three/fiber';
import { host } from './host';
import Stage, { canvasSettings, Guard } from './Stage';

extend(THREE);
const say = (type, rest) => self.postMessage({ type, ...rest });
const fail = () => say('fail');
host.alone = true;
host.cursor = (on) => say('cursor', { on });

let root, canvas, store, props;
const draw = () => {
  store = root.render(
    <Guard onFail={fail}><Suspense fallback={null}>
      <Stage {...props} view={{ ...props.view, onOpen: (id) => say('open', { id }) }} onReady={() => say('ready')} />
    </Suspense></Guard>,
  );
};

const on = {
  start({ surface, width, height, ratio, still, ...rest }) {
    canvas = surface;
    canvas.style = {}; // the effects set a size on it
    host.still = still;
    self.devicePixelRatio = ratio;
    canvas.addEventListener('webglcontextlost', () => say('lost'));
    props = rest;
    root = createRoot(canvas);
    root.configure({ ...canvasSettings(rest.mobile), size: { width, height, top: 0, left: 0, updateStyle: false }, events: createPointerEvents, onCreated: ({ gl }) => { gl.debug.checkShaderErrors = import.meta.env.DEV; } });
    draw();
  },
  show(rest) { props = { ...props, ...rest }; draw(); },
  size({ width, height }) { store?.getState().setSize(width, height, false, 0, 0); store?.getState().invalidate(); },
  scroll() { host.scrolledAt = performance.now(); },
  visible({ yes }) { host.visible = yes; },
  // The canvas hears the page's pointer events as if they were its own
  pointer({ event }) { canvas.dispatchEvent(Object.assign(new Event(event.name), event)); },
};
self.onmessage = ({ data: { type, ...rest } }) => { try { on[type](rest); } catch (error) { console.error(error); fail(); } };
