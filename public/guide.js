// The Guide in the menu: every gun and power-up in turn, with its model, how it works and what it does. The figures
// are worked out from the level's own numbers by the same rules as sim.js, so they follow a change to a gun. A new gun
// appears by itself; its text is its `how` in level.js. A new power-up needs a line in POWER_TEXT.
import * as THREE from 'three';
import * as S from './shared.js';
import { holder } from './guns.js';
import { pickup } from './powers.js';
import { ownShare } from './rocket-jump.js';

const HEALTH = 100; // what everyone starts a life with
const tidy = (n) => String(Math.round(n * 10) / 10), secs = (ms) => `${tidy(ms / 1000)} s`;

// How much of a gun's fire lands on someone standing `d` metres away, aimed at the chest, when each shot goes off
// by up to `spread` both ways. Their body counts as `wide` metres bigger all round.
export function landing(d, spread, wide = 0.1) {
  const off = spread * d; if (!off) return 1;
  const across = Math.min(1, (S.WIDE + wide) / off), chest = 1.1 * S.SIZE;
  return across * (Math.min(off, S.HEIGHT * S.SIZE - chest + wide) + Math.min(off, chest + (wide > 0.1 ? wide : 0))) / (2 * off);
}

// What the guide says of a gun: `facts` as [name, text], and `table`, how its damage changes, where it does.
export function gunFacts(w) {
  const facts = [], add = (k, v) => facts.push([k, v]), each = 1000 / w.reload, pellets = w.pellets ?? 1;
  const kills = (n) => { const shots = Math.ceil(HEALTH / n); return shots === 1 ? 'kills from full health' : `${shots} to kill from full health`; };
  let table = null;
  if (w.kind === 'rocket') {
    // it goes off just short of the body it meets, or `size` away from it
    const blast = (d) => Math.max(0, Math.round(w.damage * (1 - d / w.radius))), direct = blast(Math.max(0.1, w.size || 0) + 0.05);
    add('Damage', `${direct} for a direct hit: ${kills(direct)}`);
    add('Blast', `reaches ${tidy(w.radius)} m from where it goes off, weaker further out`);
    const [own, jump] = [false, true].map((down) => Math.round(w.damage * ownShare(w, down))); add('To yourself', !own ? 'none' : jump < own ? `up to ${own}, or up to ${jump} if you aim down as you fire` : `up to ${own}`);
    add('Flight', `${w.speed} m/s${w.drop ? ', and it drops as it goes' : ', in a straight line'}`);
    if (each > 3) add('Per second', `${Math.round(direct * each)} if every shot hits`);
    const from = w.radius < 2 ? [0.5, 1] : [1, 2, 3, 5, 7].filter((d) => d < w.radius);
    table = { title: 'Damage by distance from the blast', head: from.map((d) => `${d} m`), rows: [['Damage', ...from.map(blast)]] };
  } else if (w.kind === 'pulse') {
    const blast = (d) => Math.round(w.damage * (1 - 0.6 * d / w.radius)), from = [0, 2, 4, 6, w.radius].filter((d, i, all) => all.indexOf(d) === i && d <= w.radius);
    add('Damage', `${w.damage} right beside you, ${blast(w.radius)} at its edge`); add('Reach', `${w.radius} m, all round you`); add('To yourself', 'none');
    table = { title: 'Damage by distance from you', head: from.map((d) => `${d} m`), rows: [['Damage', ...from.map(blast)]] };
  } else if (w.kind === 'cone') {
    const hot = (k) => Math.round(w.damage * (1 + (w.ramp - 1) * k)) * each, from = [0, 0.25, 0.5, 0.75, 1];
    add('Damage', `${Math.round(hot(0))} a second at first, ${Math.round(hot(1))} once it is hot`); add('Reach', `${w.range} m, then nothing`);
    add('Hits', 'everyone in the cone that you can see');
    if (w.slow) add('Slows', `whoever it hits by ${Math.round(100 * (1 - w.slow))}%, until ${secs(w.slowFor)} after they are out of it`);
    table = { title: 'Damage a second, by how long you have held it', head: from.map((k) => secs(k * w.warm)), rows: [['Damage', ...from.map((k) => Math.round(hot(k)))]] };
  } else if (w.charge) {
    const at = (k) => Math.round(S.chargedDamage(w, k)), from = [S.TAP, 0.25, 0.5, 0.75, 1];
    add('Damage', `${at(0)} for a quick tap, ${at(1)} fully charged${at(1) >= HEALTH ? ', which kills from full health' : ''}`);
    add('Charge', `full after ${secs(w.charge)}, then it waits until you let go; twice as fast with Overdrive`);
    if (w.lock) { const [out, mid, inner] = w.lock.pulls.map((x) => Math.round(x * 100)); add('Bends', `towards someone inside the rings: ${out}% of the way over in the outer one, ${mid}% in the middle, ${inner}% in the inner, when fully charged. Less charge bends it less, and walls stop it`); }
    if (w.wide) add('Width', `hits up to ${tidy(w.wide)} m beside it`);
    add('Lost if', 'you die, change gun or open the menu; no shot is used');
    add('Reach', 'any distance, at full damage');
    table = { title: 'Damage, by how long you hold', head: from.map((k) => secs(k * w.charge)), rows: [['Damage', ...from.map(at)]] };
  } else if (w.kind === 'dash') {
    const at = (m) => S.dashDamage(w, m / w.range), from = [1, 4, 7, 10, w.full];
    add('Dash', `${w.range} m in ${secs(w.lasts)}, in a straight line; walls stop you`);
    add('Damage', `${at(0)} at the start, ${at(w.full)} from ${w.full} m on: ${kills(at(w.full))}`);
    add('Beams', `reach ${tidy(S.wingAt(w, 0))} m to each side at the start, ${tidy(w.wing)} m at the end`);
    add('Hits', 'everyone the beams meet, once in each dash'); add('To yourself', 'none');
    table = { title: 'Damage by how far you have dashed', head: from.map((m) => `${m} m`), rows: [['Damage', ...from.map(at)]] };
  } else {
    const all = w.damage * pellets, most = all >= HEALTH * 5 ? 'Kills with one hit' : `${all}${pellets > 1 ? ` if all ${pellets} pellets hit (${w.damage} each)` : ' a hit'}: ${kills(all)}`;
    add('Damage', most);
    if (all < HEALTH * 5) add('Headshot', pellets > 1 ? `${tidy(w.crit ?? 2)} times the damage for each pellet` : `${tidy(all * (w.crit ?? 2))}: ${kills(all * (w.crit ?? 2))}`);
    if (each > 3) add('Per second', `${Math.round(all * each)} if every shot hits`);
    if (w.pierce) add('Goes through', 'everyone on its line, at full damage'); if (w.bounces) add('Bounces', `${w.bounces === 1 ? 'once' : w.bounces === 2 ? 'twice' : `${w.bounces} times`}, off walls, floors and vehicles; never hurts you`);
    add('Reach', w.reach ? `${w.reach} m in all, at full damage` : w.spread ? 'any distance, but it spreads out' : 'any distance, at full damage');
    if (w.spread) {
      const from = [5, 10, 20, 40], row = (spread) => from.map((d) => Math.round(all * (each > 3 ? each : 1) * landing(d, spread, Math.max(0.1, w.wide || 0))));
      table = { title: `About how much lands ${each > 3 ? 'each second' : 'each shot'}, by distance`, head: from.map((d) => `${d} m`),
        rows: w.spray ? [['First shots', ...row(w.spread)], ['Held down', ...row(w.spray)]] : [['Damage', ...row(w.spread)]] };
    }
  }
  add(each > 3 ? 'Fires' : 'Reload', each > 3 ? `${tidy(each)} shots a second` : secs(w.reload) + (w.swap ? `; other guns ready after ${secs(w.swap)}` : ''));
  if (w.zoom) add('Zoom', `${w.zoom}×${w.closer ? `, then ${w.closer}×` : ''}`);
  if (Math.abs(w.push ?? 0) >= 10) add('Knock', w.push < 0 ? 'pulls people in' : 'throws people back');
  add('Ammo', w.burst ? `never runs out; a full bar is ${w.burst} shots and refills in ${secs(w.refill)}` : w.ammo ? `${w.ammo} shots a pickup` : 'never runs out');
  return { facts, table };
}

const POWER_TEXT = {
  jetpack: () => ({ name: 'Jetpack', how: 'It takes the place of your jump: hold jump to fly, let go to fall. Run the tank dry, and you must let go and press again.',
    facts: [['Flying time', `${S.JET_BURN} s on a full tank`], ['Refills in', `${S.JET_FILL} s, or ${S.JET_FILL / 2} s with Overdrive`]] }),
  haste: () => ({ name: 'Overdrive', how: 'Every gun is ready again in half the time, and the bars of automatic guns refill twice as fast.', facts: [['Reloads', 'twice as fast']] }),
  speed: () => ({ name: 'Speed Boost', how: 'You run faster, and leave a trail of pink sparks that others can follow.', facts: [['Running', `${S.SPEED_BOOST} times as fast`]] }),
};
export function powerFacts(id) {
  const p = S.POWERS[id], t = POWER_TEXT[id]?.() ?? { name: p.name, how: '', facts: [] };
  return { ...t, facts: [['Lasts', `${secs(p.lasts)}, or until you die`], ...t.facts] };
}

// root: the Guide's part of the menu. store: the gun models. fire: what the fire control is called just now.
export function guide(root, { store, fire, at = null }) {
  const $ = (what) => root.querySelector(`[data-guide=${what}]`), el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
  const picture = $('picture'), ink = picture.getContext('2d'), list = $('list');
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 2, 0.05, 50), table = new THREE.Group(), models = new Map(), box = new THREE.Box3(), mid = new THREE.Vector3(), size = new THREE.Vector3();
  scene.background = new THREE.Color(0x05060d); scene.add(table, new THREE.HemisphereLight(0xbfd4ff, 0x40305a, 2.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(3, 5, 4); scene.add(sun);
  let entries = [], shown = '';

  const where = (is) => { const found = S.items.filter(is); return found.length ? `yes; back ${secs(Math.min(...found.map((i) => i.wait)))} after it is taken` : 'no'; };
  function show() {
    const e = entries.find((x) => x.key === at) ?? entries[0], key = JSON.stringify([e, fire()]); at = e.key; list.value = at;
    if (key === shown) return; shown = key;
    $('name').textContent = e.name; $('name').style.color = `#${new THREE.Color(e.colour).getHexString()}`;
    $('how').textContent = e.how.replace('Left-click', fire());
    $('facts').replaceChildren(...e.facts.flatMap(([k, v]) => [el('dt', k), el('dd', v)]));
    const t = $('table'); t.replaceChildren(); t.hidden = !e.table; if (!e.table) return;
    const line = (cells, tag) => { const tr = document.createElement('tr'); tr.append(...cells.map((x, i) => el(i ? tag : 'th', x))); return tr; };
    t.append(el('caption', e.table.title), line(['', ...e.table.head], 'th'), ...e.table.rows.map((r) => line(r, 'td')));
  }
  // Call when the level or a gun may have changed.
  function refresh() {
    const guns = Object.entries(S.WEAPONS).map(([id, w]) => ({ key: `gun-${id}`, group: 'Guns', id, name: w.name, colour: w.colour ?? 0xffffff, how: w.how ?? 'Left-click to fire.', ...gunFacts(w) }));
    for (const g of guns) g.facts.push(['On this map', S.WEAPONS[g.id].ammo ? where((i) => i.gun === g.id) : 'you always have it']);
    const powers = Object.entries(S.POWERS).map(([id, p]) => { const e = powerFacts(id); e.facts.push(['On this map', where((i) => i.power === id)]); return { ...e, key: `power-${id}`, group: 'Power-ups', power: id, colour: p.colour }; });
    entries = [...guns, ...powers];
    list.replaceChildren(...['Guns', 'Power-ups'].map((label) => { const g = Object.assign(document.createElement('optgroup'), { label }); g.append(...entries.filter((e) => e.group === label).map((e) => new Option(e.name, e.key))); return g; }));
    show();
  }
  function turn(n) { const i = entries.findIndex((e) => e.key === at); at = entries[(i + n + entries.length) % entries.length].key; show(); }
  $('back').onclick = () => turn(-1); $('next').onclick = () => turn(1); list.onchange = () => { at = list.value; show(); };
  refresh();

  // The model is drawn in a corner of the game's own canvas just before the game draws over it, and copied from there.
  function draw(renderer, now) {
    show(); // the fire control has another name once a finger or a controller is used
    const e = entries.find((x) => x.key === at), ratio = renderer.getPixelRatio(), full = renderer.domElement;
    const w = Math.min(picture.clientWidth, full.width / ratio), h = Math.min(picture.clientHeight, full.height / ratio); if (w < 1 || h < 1) return;
    const W = Math.floor(w * ratio), H = Math.floor(h * ratio); if (picture.width !== W || picture.height !== H) { picture.width = W; picture.height = H; }
    let m = models.get(at); if (!m) {
      models.set(at, m = e.power ? pickup(e.power) : holder(store, 1, true));
      const unseen = []; m.traverse((x) => { if (!x.visible) unseen.push(x); }); for (const x of unseen) x.removeFromParent(); // a jetpack's flames are out, and would put it off the middle
    }
    if (!e.power) m.show(e.id, e.colour);
    if (table.children[0] !== m) { table.clear(); table.add(m); }
    m.position.set(0, 0, 0); table.rotation.y = 0; table.updateMatrixWorld(true); box.setFromObject(m, true); box.getCenter(mid); box.getSize(size); m.position.sub(mid); // turns about its middle
    const round = Math.hypot(size.x, size.z) / 2, slope = Math.tan(camera.fov * Math.PI / 360);
    camera.aspect = w / h; camera.position.set(0, size.y * 0.35, round + 1.15 * Math.max(size.y / 2 / slope, round / slope / camera.aspect)); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
    table.rotation.y = Math.PI / 2 + now / 1800;
    const view = renderer.getViewport(new THREE.Vector4()), cut = renderer.getScissor(new THREE.Vector4()), cutting = renderer.getScissorTest();
    renderer.setRenderTarget(null); renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.setScissorTest(true);
    renderer.render(scene, camera);
    ink.drawImage(full, 0, full.height - H, W, H, 0, 0, W, H);
    renderer.setViewport(view); renderer.setScissor(cut); renderer.setScissorTest(cutting);
  }
  return { draw, refresh, turn, get at() { return at; } };
}
