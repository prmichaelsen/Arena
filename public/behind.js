// A gun's own sight, drawn behind that gun: the sight hangs out in the world, so whatever you hold covers it (and in third person
// you do too). It goes on after the finished picture, so it does not glow or blur with it. First your gun is drawn again, but only
// how far off it is; then the sight, as far away as can be, which leaves it out wherever the gun is. reach.js, lockon.js and rifle-sight.js use this.
import * as THREE from 'three';

const PAD = 2.5; // the soft edge of a rim ends this many times its blur away
const raw = (c) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace); // as it is on the screen: nothing after this changes it

// A stencil with up to three blurred copies of it, one in each colour channel, for its rims. px: how far its edge is from its middle.
function stamp(img, px, ratio, blurs) {
  const pad = Math.max(...blurs) * PAD, k = Math.min(ratio, 1536 / (2 * (px + pad))), side = Math.ceil(2 * (px + pad) * k), size = 2 * px * k, at = (side - size) / 2;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = side; const c = canvas.getContext('2d', { willReadFrequently: true });
  const out = new Uint8Array(side * side * 4);
  [0, ...blurs].forEach((blur, n) => {
    c.clearRect(0, 0, side, side); c.shadowColor = blur ? '#000' : 'transparent'; c.shadowBlur = 2 * blur * k; c.shadowOffsetX = blur ? side * 2 : 0; // only its shadow falls inside
    c.drawImage(img, at - c.shadowOffsetX, at, size, size);
    const { data } = c.getImageData(0, 0, side, side); for (let i = 0; i < out.length; i += 4) out[i + n] = data[i + 3];
  });
  const map = new THREE.DataTexture(out, side, side); map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.needsUpdate = true;
  return { map, px, all: px + pad };
}

export function sightLayer(renderer, composer, camera) {
  // How far off everything in the picture is, so that a gun stuck in a wall covers only where it is seen.
  for (const t of [composer.renderTarget1, composer.renderTarget2]) t.depthTexture = new THREE.DepthTexture(1, 1);
  const seen = { value: null }, screen = { value: new THREE.Vector2() }, ends = { value: new THREE.Vector2() };
  const mine = new THREE.Scene(), sights = new THREE.Scene(), quad = new THREE.PlaneGeometry(2, 2), parts = [];
  mine.matrixWorldAutoUpdate = false; mine.overrideMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, fog: false, side: THREE.DoubleSide });
  mine.overrideMaterial.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { seen, screen, ends });
    s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform sampler2D seen; uniform vec2 screen, ends; float metres(float z) { return ends.x * ends.y / (ends.y - z * (ends.y - ends.x)); }
      void main() { if (metres(texture2D(seen, gl_FragCoord.xy / screen).r) < metres(gl_FragCoord.z) - 0.02) discard;`);
  };
  return {
    // One picture round the middle of the screen. blurs: how soft each of its rims is, in pixels, the front one first.
    part(url, blurs) {
      const img = new Image(); img.src = url;
      const u = { map: { value: null }, reach: { value: new THREE.Vector2() }, ink: { value: new THREE.Color() }, rims: { value: blurs.concat(0, 0, 0).slice(0, 3).map(() => new THREE.Vector4()) }, turn: { value: 0 }, full: { value: 1 }, show: { value: 0 } };
      const mesh = new THREE.Mesh(quad, new THREE.ShaderMaterial({ uniforms: u, transparent: true, premultipliedAlpha: true, depthWrite: false,
        vertexShader: 'uniform vec2 reach; varying vec2 at; void main() { at = position.xy; gl_Position = vec4(at * reach, 0.9999, 1.0); }',
        fragmentShader: `uniform sampler2D map; uniform vec3 ink; uniform vec4 rims[3]; uniform float turn, full, show; varying vec2 at;
          void main() {
            if (full < 1.0 && mod(atan(at.x, at.y), 6.2831853) > full * 6.2831853) discard; // filled so far, clockwise from the top
            vec2 p = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * at; vec4 s = texture2D(map, vec2(0.5 + 0.5 * p.x, 0.5 - 0.5 * p.y));
            vec4 c = vec4(ink, 1.0) * s.r; float rim[3]; rim[0] = s.g; rim[1] = s.b; rim[2] = s.a;
            for (int i = 0; i < 3; i++) c += vec4(rims[i].rgb, 1.0) * (rim[i] * rims[i].a * (1.0 - c.a));
            gl_FragColor = c * show;
          }` }));
      mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = parts.length; sights.add(mesh);
      let made = null; const part = { mesh, clear() { made?.map.dispose(); mesh.material.dispose(); } }; parts.push(part);
      return Object.assign(part, {
        hide() { mesh.visible = false; },
        // px: from its middle to its edge; rims: a colour for each blur, or null for none; turn: radians, clockwise; full: how much of it shows
        show(px, { ink, rims = [], turn = 0, full = 1, show = 1 }) {
          mesh.visible = img.complete && img.naturalWidth > 0 && show > 0 && full > 0; if (!mesh.visible) return;
          if (!made || px > made.px * 1.6 || px < made.px * 0.6) { made?.map.dispose(); made = stamp(img, px, renderer.getPixelRatio(), blurs); u.map.value = made.map; }
          const el = renderer.domElement, half = made.all * px / made.px * 2; u.reach.value.set(half / (el.clientWidth || innerWidth), half / (el.clientHeight || innerHeight));
          u.ink.value.copy(raw(ink)); u.rims.value.forEach((v, i) => { if (rims[i]) { const c = raw(rims[i]); v.set(c.r, c.g, c.b, 1); } else v.set(0, 0, 0, 0); });
          u.turn.value = turn; u.full.value = full; u.show.value = show;
        },
      });
    },
    // Lines that a shader draws round the middle of the screen, each as thin at any size. It is given `at`, the pixels from the middle, and `fine`, half a dot of the screen.
    lines(fragmentShader, uniforms) {
      const u = { reach: { value: new THREE.Vector2() }, side: { value: 0 }, fine: { value: 0.5 }, ...uniforms };
      const mesh = new THREE.Mesh(quad, new THREE.ShaderMaterial({ uniforms: u, fragmentShader, transparent: true, premultipliedAlpha: true, depthWrite: false,
        vertexShader: 'uniform vec2 reach; uniform float side; varying vec2 at; void main() { at = position.xy * side; gl_Position = vec4(position.xy * reach, 0.9999, 1.0); }' }));
      mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = parts.length; sights.add(mesh);
      const part = { mesh, clear() { mesh.material.dispose(); } }; parts.push(part);
      return Object.assign(part, {
        hide() { mesh.visible = false; },
        show(side, set) { // side: how far from the middle it may draw, in pixels
          const el = renderer.domElement; mesh.visible = true; u.side.value = side; u.fine.value = 0.5 / renderer.getPixelRatio();
          u.reach.value.set(2 * side / (el.clientWidth || innerWidth), 2 * side / (el.clientHeight || innerHeight)); for (const k in set) u[k].value = set[k];
        },
      });
    },
    // The whole picture, and the sight on it. covers: what is mine and in front of it.
    render(covers) {
      seen.value = composer.readBuffer.depthTexture; composer.render();
      if (!parts.some((p) => p.mesh.visible)) return;
      const layers = camera.layers.mask, clear = renderer.autoClear;
      mine.children = covers.filter((o) => o?.visible);
      for (const o of mine.children) o.traverse((x) => { if (x.isMesh && !x.material.transparent) x.layers.enable(1); else x.layers.disable(1); }); // not its flames and its name
      renderer.getDrawingBufferSize(screen.value); ends.value.set(camera.near, camera.far);
      renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth();
      camera.layers.set(1); renderer.render(mine, camera); camera.layers.mask = layers; mine.children = [];
      renderer.render(sights, camera); renderer.autoClear = clear;
    },
    dispose() { for (const p of parts) p.clear(); quad.dispose(); mine.overrideMaterial.dispose(); },
  };
}
