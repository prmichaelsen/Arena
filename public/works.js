// The industrial look of Sunder's orange wall, which the rest of the level does not have: a wall of stained concrete with a
// hazard stripe, and riveted steel columns. A box has it when it says `works: true`, a face of the scenery when its kind starts
// with "works-". The pictures are assets/works-*.jpg. Like shapes.js this is only the picture: what can be touched stays within
// a few centimetres of the plain box.
import * as THREE from 'three';

// `list(colour, kind)` gives the array of corners for that colour and kind.
export function works(b, list) {
  const [x0, y0, z0] = b.min, [x1, y1, z1] = b.max, w = x1 - x0, h = y1 - y0, d = z1 - z0, thin = Math.min(w, d), long = Math.max(w, d);
  const put = (kind, ...p) => { // a flat convex face, corners anticlockwise from outside
    const out = list(b.c, `works-${kind}`);
    for (let i = 2; i < p.length; i++) out.push(...p[0], ...p[i - 1], ...p[i]);
  };
  // the four sides: `at(along, out, y)` gives a point, `out` metres outside the box
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const sides = [
    { len: w, at: (s, o, y) => [cx + s, y, z1 + o] }, { len: d, at: (s, o, y) => [x1 + o, y, cz - s] },
    { len: w, at: (s, o, y) => [cx - s, y, z0 - o] }, { len: d, at: (s, o, y) => [x0 - o, y, cz + s] },
  ];
  // an upright rectangle on a side, from s0 to s1 along it and lo to hi up
  const on = (side, kind, s0, s1, lo, hi, out = 0) => put(kind, side.at(s0, out, lo), side.at(s1, out, lo), side.at(s1, out, hi), side.at(s0, out, hi));
  const lid = (kind) => put(kind, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
  const skirt = (kind, lo, hi, out = 0) => { for (const s of sides) on(s, kind, -s.len / 2 - out, s.len / 2 + out, lo, hi, out); };
  if (h > 1.5 * long) { // ---------- a column ----------
    skirt('wall', y0, y1);
    const wide = Math.min(0.4, thin * 0.18); // the posts at its corners
    for (const s of sides) for (const q of [-s.len / 2, s.len / 2 - wide]) on(s, 'dark', q, q + wide, y0, y1, 0.03);
    skirt('stripe', y0 + 0.1, y0 + 1, 0.04);
    for (let y = y0 + 5; y < y1 - 1; y += 4) skirt('dark', y, y + 0.22, 0.05);
    skirt('dark', y1 - 0.3, y1, 0.05); lid('dark');
  } else { // ---------- a wall ----------
    skirt('conc', y0, y1); lid('conc');
    skirt('stripe', y1 - 0.45, y1 - 0.1, 0.02); skirt('dark', y0, y0 + 0.5, 0.03);
  }
}

// What the kinds are made of: skin(colour, kind), for a kind that starts with "works-". `picture(name)` gives a texture.
export function worksSkins(picture) {
  const grey = new THREE.Color(0xcbbfa8); // warm, or the blue light would turn the orange wall pink
  let stripes;
  const hazard = () => { // yellow and black slants, drawn here
    if (stripes) return stripes;
    const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), g = c.getContext('2d');
    g.fillStyle = '#e8b417'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#17181c';
    for (let x = -128; x < 128; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 32, 0); g.lineTo(x + 160, 128); g.lineTo(x + 128, 128); g.fill(); }
    stripes = new THREE.CanvasTexture(c); stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping; stripes.colorSpace = THREE.SRGBColorSpace; stripes.repeat.set(5, 5); stripes.anisotropy = 8;
    return stripes;
  };
  // tinted by the area's colour, so that the wall can be told from far off
  const metal = (name, colour, tint, glow) => { const map = picture(name); return new THREE.MeshPhongMaterial({ map, color: colour.clone().lerp(grey, tint), specular: 0x333844, shininess: 22, emissive: colour.clone().multiplyScalar(glow), emissiveMap: map }); };
  const made = {
    'works-wall': (c) => metal('works-steel', c, 0.45, 0.14),
    'works-conc': (c) => metal('works-concrete', c, 0.22, 0.1),
    'works-stripe': () => new THREE.MeshLambertMaterial({ map: hazard(), emissive: 0x3a3a3a, emissiveMap: hazard() }),
    'works-dark': (c) => new THREE.MeshLambertMaterial({ map: picture('works-steel'), color: c.clone().lerp(new THREE.Color(0x5a6070), 0.85).multiplyScalar(0.55) }),
    'works-lit': (c) => new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(0.9) }),
  };
  return (colour, kind) => made[kind](colour);
}
