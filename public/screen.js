// The canvas and what draws on it. Some computers refuse the smooth edges or the fast graphics card we ask for, so the second try asks for nothing.
// Throws when the browser gives no 3D at all; keep.why3d then has its reason, for the message in safe-start.js.
import * as THREE from 'three';

// light: Performance mode, without the smooth edges, which cost memory
export function screen(keep, make = (o) => new THREE.WebGLRenderer(o), light = false) {
  let fault = null; keep.why3d = '';
  for (const wish of [{ antialias: !light, powerPreference: 'high-performance' }, {}]) {
    const canvas = document.createElement('canvas');
    canvas.addEventListener('webglcontextcreationerror', (e) => { keep.why3d = e.statusMessage || keep.why3d; });
    try { return make({ canvas, ...wish }); } catch (e) { fault = e; if (canvas.getContext?.('webgl2')?.isContextLost()) keep.why3d ||= 'the connection to the graphics card was lost'; }
  }
  throw fault;
}

// A shader the graphics card's driver does not take stops nothing, but what it draws stays away. failed(source, log) is told about it, after
// three.js has finished; a page that has lost its 3D says this of every shader, and that is no fault of theirs.
export function watchShaders(renderer, failed) {
  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    if (gl.isContextLost()) return;
    const log = [gl.getProgramInfoLog(program), gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment)].filter(Boolean).join('\n').trim();
    failed(`${gl.getShaderSource(vertex)}\n${gl.getShaderSource(fragment)}`, log);
  };
}
