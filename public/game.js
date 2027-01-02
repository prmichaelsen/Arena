import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as S from './shared.js';
import { build } from './shapes.js';
import { swoop } from './swoop.js';
import { landscape } from './land.js';
import { ice, shelter } from './ice.js';
import { PUSHED } from './crouch-edge.js';
import { knocked, onLadder } from './ladder.js';
import { ladderHint, passed } from './climb-pose.js';
import * as VH from './vehicles.js';
import { drive as driveHelped, rivals } from './vehicle-assist.js';
import { garage } from './garage.js';
import { flasher, soldier } from './soldier.js';
import { dummy } from './dummy.js';
import { label, nameTag, nameTags } from './name-tags.js';
import { boardLook } from './board-look.js';
import { creatureLook } from './creature-look.js';
import { KINDS as CREATURES } from './creature-kinds.js';
import { wear, pickup, footTrail } from './powers.js';
import { stands } from './stands.js';
import { belts } from './belts.js';
import { views, stand, within, ease, under as sighted, shot, FOOT, SEAT, NEAR } from './third.js';
import { crateLook, wreck } from './crates.js';
import { cranes } from './crane.js';
import { LAYER, over as layer } from './over.js'; // `over` here is whether the match has ended
import { worksSkins } from './works.js';
import { shade, wanted as shadowsWanted, keep as keepShadows } from './shade.js';
import * as perf from './performance-mode.js';
import { bunkers } from './bunker.js';
import { explosions } from './explosion.js';
import { lockOn } from './bend.js';
import { drawnBack, tuck } from './head.js';
import { lockSight } from './lockon.js';
import { sightLayer } from './behind.js';
import { circleOf, spraySight } from './rifle-sight.js';
import { holder, fetchGuns, chargeAt, haul, inView, vivid } from './guns.js';
import { reachOf, reachSight } from './reach.js';
import { ownLook } from './ownlook.js';
import { paint as paintReload } from './reloadbar.js';
import { ownCharge } from './own-charge.js';
import { thirdBar } from './third-bar.js';
import { edgeMarks, hitMarks } from './edge-marks.js';
import { planet } from './planet.js';
import { alien, lift } from './alien.js';
import { touchPad } from './touch.js';
import { touchSides } from './touch-sides.js';
import { IPAD, indexFingers, isIpad } from './index-fingers.js';
import * as auto from './auto-fire.js';
import { fireChoice } from './fire-choice.js';
import { leafScreen } from './leaf-screen.js';
import { controller } from './pad.js';
import { ballot } from './vote.js';
import { inCapitals, isShort, pathOf, personal, roomIn } from './rooms.js';
import { loudness, shut } from './way-out.js';
import { roomMenu } from './join-room.js';
import { isTutorial, tutorialMenu } from './tutorial-room.js';
import { course } from './course.js';
import { stepLine, stepList } from './step-line.js';
import { controlWords, lastUsed } from './control-words.js';
import { firefightMenu } from './firefight-room.js';
import { testMark } from './safe-start.js';
import { SOUNDS } from './sounds.js';
import { files as hitFiles, hitSounds } from './hit-sounds.js';
import { JETS, JET, jetSounds, jetLoud } from './jetsound.js';
import { loadBomb } from './bomb-model.js';
import { chooser, switchLook, struck } from './chooser.js';
import { LOUD, MODELS, STOP, TRACKS, UNDER_FIRE, track, under, musicPlayer } from './music.js';
import { called, matchMusic } from './match-music.js';
import { circleLook } from './musicfloor.js';
import { rockets, SMOKE_LIFE } from './rocket.js';
import { swarms, RUSH, SWARM_LIFE } from './swarm.js';
import { trails, TRAIL_LIFE } from './trail.js';
import { cones } from './cone.js';
import { wings } from './dash.js';
import { dashMark } from './dash-mark.js';
import { guide } from './guide.js';
import { sniperShots, SNIPER_LIFE } from './sniper.js';
import { muzzleFlashes } from './muzzle.js';
import { boltShots, WIDE_EASE } from './bolts.js';
import { charges, riser, beamMesh, ring as rainbowRing, SPARKS, BEAM_LIFE } from './rainbow.js';
import { setFog, veil } from './fog.js';
import { blizzard } from './blizzard.js';
import { COLD } from './storm.js';
import { wayHome } from './way-home.js';
import { SUNK } from './death-bog.js';
import { bogLook } from './bog-look.js';
import { haze } from './cavern-haze.js';
import * as gfx from './graphics.js';
import { local } from './local.js';
import { screen, watchShaders } from './screen.js';
import { film } from './film.js';
import { soften } from './soft.js';
import { dust } from './dust.js';
import { grow } from './forest.js';
import { walkLook } from './walks.js';
import { MODES, RUN, SICK_GUN, TEAMS, plays, pointsText } from './modes.js';
import { ending, offer } from './firefight.js';
import { OUT, fireBoard, fireMarks, fireNews, lifeLine, teammate } from './firefight-page.js';
import { veinLook } from './firefight-vein.js';
import { creatureSounds } from './creature-sounds.js';
import { KITS, noVehicleGuns } from './kits.js';
import { DIALS, says, withChanges } from './dials.js';
import { sideShots } from './side-shots.js';
import { mapPosition } from './map-position.js';
import { compass, split } from './compass.js';
import { teamCorner } from './team-name.js';
import { cardOf, lowerThird } from './lower-third.js';
import { fell, plainBoard, scorePanel } from './score-panel.js';
import { radar } from './radar.js';
import { goalClock, lastTen } from './last-ten.js';
import { chosen, keptAs, pickupChoice } from './pickup-choice.js';
import { pickupBar } from './pickup-bar.js';
import { dialMenu } from './dial-menu.js';
import { armColour, ownArms } from './own-arms.js';
import { clockText, objectives, pointsLine, status } from './objective.js';
import { roleOf, roundBreak } from './round-break.js';
import { beacon } from './level-beam.js';
import { levelOf } from './gone-levels.js';
import { DRAW, POWERS, announcer } from './announcer.js';
import { STREAKS, chained, killNews, multiKill, streakLine } from './streaks.js';
import { advanceNews, deathNews, relicNews, titanNews } from './news.js';
import { flagVoice } from './flag-voice.js';
import { tellOutbreak } from './outbreak-voice.js';
import { territoryCaller, territoryLine } from './territory-voice.js';
import { countdown } from './outbreak-countdown.js';
import { bombMarks, bombNews } from './bomb.js';
import { survivorMarks } from './survivors.js';
import { feedLine, put, scoreLine, teamBoard, teamsOn, teamWins } from './teams.js';
import { panes } from './thin-ice.js';
import { melt } from './ice-melt.js';
import { kerbs } from './lip-look.js';
import { slopes } from './slope-look.js';

// Runs the game in the page. main.js calls start() again with a newer copy of this file
// whenever it changes, passing on whatever the last copy's stop() returned.
export function start(keep) {
  ownLook();
  const was = keep.data || {}, watching = keep.watching;
  const off = keep.off = new AbortController(), signal = off.signal; // removes every listener at once
  local.plain(!!keep.plain); if (keep.plain) gfx.bare(); // the first try failed (safe-start.js)
  const light = perf.begin(watching); gfx.hold(light); // Performance mode: what is only for show stays away
  S.setLevel(keep.level);
  const $ = (id) => document.getElementById(id);
  const V = (a) => new THREE.Vector3(...a);

  // ---------- scene ----------
  // the canvas outlives a swap, because it is what holds the captured mouse
  if (!keep.renderer) {
    keep.renderer = screen(keep, undefined, light);
    document.body.prepend(keep.renderer.domElement);
  }
  const renderer = keep.renderer;
  const sharp = () => perf.ratio(renderer.domElement.clientWidth || innerWidth, renderer.domElement.clientHeight || innerHeight); renderer.setPixelRatio(sharp());
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(S.SKY);
  scene.fog = new THREE.Fog(S.SKY, 90, 260);
  const camera = new THREE.PerspectiveCamera(100, 1, 0.05, 900);
  camera.rotation.order = 'YXZ';
  scene.add(camera);
  const air = new THREE.HemisphereLight(0xbfd4ff, 0x40305a, 2.2); scene.add(air);
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); signal.addEventListener('abort', () => sun.dispose()); // and the picture of its shadows
  sun.position.set(14, 30, 8); scene.add(sun);

  // Stars, and further down a nebula and a planet. They follow the camera, so they always look infinitely far away.
  const space = new THREE.Group(); scene.add(space);
  {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // the same sky for everyone
    for (const [count, size, bright] of [[2600, 1.4, 0.55], [700, 2.3, 0.9], [110, 3.8, 1.5]].slice(+light)) {
      const pos = [], col = [], c = new THREE.Color();
      for (let i = 0; i < count; i++) {
        const y = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - y * y);
        pos.push(r * Math.cos(a) * 600, y * 600, r * Math.sin(a) * 600);
        c.setHSL([0.6, 0.55, 0.1, 0.02][Math.floor(rnd() * 4)], 0.5, 0.82).multiplyScalar(bright * (0.5 + rnd() * 0.5));
        col.push(c.r, c.g, c.b);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      space.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: size * renderer.getPixelRatio(), sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false })));
    }
  }

  // without glow nothing needs to be brighter than white, and half the memory holds the picture, which is what a cheap tablet is slowest at
  const composer = new EffectComposer(renderer, light ? new THREE.WebGLRenderTarget(1, 1, { colorSpace: THREE.SRGBColorSpace }) : undefined);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.4, 0.4);
  bloom.highPassUniforms.smoothWidth.value = 0.36; // glow fades in with brightness: none at 0.4, a fifth at 0.5, half at 0.58, full at 0.76
  // and a colour past 1 in any part glows too, however dark it is to the eye: the strips of the red, violet and orange guns (vivid in guns.js)
  bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader.replace('float v = luminance( texel.xyz );', 'float v = max( luminance( texel.xyz ), ( max( texel.r, max( texel.g, texel.b ) ) - 1.0 ) * 1.4 );');
  const glowing = was.bloom ?? local.getItem('arena-glow') !== '0'; bloom.enabled = !keep.plain && !light && glowing; composer.addPass(bloom);
  const output = new OutputPass(); composer.addPass(output);
  const setFilm = gfx.guarded('film', () => film(output), () => {}); setFilm(gfx.use.film);
  let lame = []; // the techniques whose shader does not work here: turned off before the next picture
  watchShaders(renderer, (source, log) => {
    console.error('a shader does not work here:', log.slice(0, 800));
    if (/luminosityThreshold|gaussianCoefficients|bloomStrength/.test(source)) bloom.enabled = false;
    lame.push(...gfx.suspects(source).filter((k) => gfx.fails(k, log)));
  });
  function resize() {
    // the space the page really has, which on a phone changes with turning it and with the browser's bar
    const width = renderer.domElement.clientWidth || innerWidth, height = renderer.domElement.clientHeight || innerHeight;
    camera.aspect = width / height;
    // fixed 100 degree horizontal view, like the classics
    camera.fov = Math.min(100, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(50)) / camera.aspect))); // the limit is for a phone held upright
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(sharp()); composer.setPixelRatio(sharp()); renderer.setSize(width, height, false); composer.setSize(width, height);
  }
  addEventListener('resize', resize, { signal }); resize();
  const watch = new ResizeObserver(resize); watch.observe(renderer.domElement); signal.addEventListener('abort', () => watch.disconnect());

  // Pictures and the fighter model are fetched once and kept across swaps. Until they arrive,
  // the plain surfaces and box fighters are used. To change a file in assets/, give it a new name.
  const art = keep.art ??= {};
  const guns = keep.guns ??= {}; fetchGuns(guns);
  const picture = (name) => { // mirrored, so any picture repeats without a seam
    const fine = light ? 1 : 8, had = art[name]; if (had) { if (had.anisotropy !== fine) { had.anisotropy = fine; if (had.ready) had.needsUpdate = true; } return had; }
    const t = art[name] = new THREE.TextureLoader().load(`/assets/${name}.jpg`, () => { t.ready = true; art.changed?.(name); });
    t.userData.picture = name; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = fine;
    return t;
  };
  const clockU = { value: 0 }; // seconds, shared by every moving surface
  const floorArt = picture('deck'), wallArt = picture('panel'), glowArt = picture('glow'), skyArt = picture('nebula');
  if (!light) gfx.piece('planet', () => space.add(planet(skyArt, clockU, renderer.getPixelRatio()).place(330, 120, -400)));
  // Circuit lines set into a surface, with pulses of light running along them.
  function live(colour, map, strength) {
    if (light) return new THREE.MeshLambertMaterial({ map, color: colour.clone().lerp(new THREE.Color(0xbccbe0), 0.7), emissive: colour.clone().lerp(new THREE.Color(0xffffff), 0.15), emissiveMap: glowArt, emissiveIntensity: strength * 0.5 }); // the lines stand still
    const m = new THREE.MeshPhongMaterial({ map, color: colour.clone().lerp(new THREE.Color(0xbccbe0), 0.7), specular: 0x5a6a80, shininess: 38, emissive: colour.clone().lerp(new THREE.Color(0xffffff), 0.15), emissiveMap: glowArt, emissiveIntensity: strength });
    m.onBeforeCompile = (s) => {
      s.uniforms.clockU = clockU;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.0)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float clockU; varying vec3 vAt;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float ring = fract(length(vAt.xz) / 26.0 + vAt.y / 14.0 - clockU * 0.22);
        float spark = fract((vAt.x + vAt.z) / 9.0 - clockU * 0.55);
        totalEmissiveRadiance *= 0.16 + 1.5 * smoothstep(0.72, 1.0, ring) + 0.8 * smoothstep(0.86, 1.0, spark);`);
    };
    m.customProgramCacheKey = () => 'live';
    return m;
  }
  if (!light) {
    const cloud = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), new THREE.MeshBasicMaterial({ map: skyArt.clone(), color: 0x3a3a48, side: THREE.BackSide, fog: false, depthWrite: false }));
    cloud.renderOrder = -1; cloud.material.map.repeat.set(4, 2); space.add(cloud); space.userData.cloud = cloud;
    if (skyArt.ready) cloud.material.map.needsUpdate = true; else { cloud.visible = false; const map = cloud.material.map; const was_ = art.changed; art.changed = (n) => { was_?.(n); if (n === 'nebula') { map.source = skyArt.source; map.needsUpdate = true; cloud.visible = true; } }; }
  }
  let hides = null; // whether the level's leaves hide a place from the camera (leaf-screen.js), made when auto fire first asks
  let world = null, vein = null, forest = null, walks = null, padRings = [], itemMeshes = [], turnStands = () => {}, lightCircle = null, crates, wrecked = 0, drawCranes = () => {}, setShadows = () => {};
  let dusk = null; // the sky of a level with sloped ground
  const SOFT = { far: 0.66, under: 0.56, post: 0.62 }; // brightness, on the bloom scale above, of the lights on the gates and spires, under the platforms and on the pillars
  const soft = (colour, level) => { const c = colour.clone().lerp(new THREE.Color(0xffffff), 0.12); return c.multiplyScalar(Math.min(level / (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b), 1.7 / Math.max(c.r, c.g, c.b))); }; // the limit keeps violet and pink from going white
  const worksSkin = worksSkins(picture);
  const skin = (colour, kind) => kind.startsWith('works-') ? worksSkin(colour, kind) : SOFT[kind] ? new THREE.MeshBasicMaterial({ color: soft(colour, SOFT[kind]) })
    : kind === 'paint' ? new THREE.MeshLambertMaterial({ map: floorArt, color: colour.clone().lerp(new THREE.Color(0xbccbe0), 0.3) }) // a tinted stretch of ground
    : kind === 'lit' ? new THREE.MeshBasicMaterial({ color: colour.clone().lerp(new THREE.Color(0xffffff), 0.25) })
    : kind === 'dark' ? new THREE.MeshLambertMaterial({ map: wallArt, color: colour.clone().lerp(new THREE.Color(0x5a6684), 0.88).multiplyScalar(0.4) })
      : live(colour, kind === 'floor' ? floorArt : wallArt, { floor: 1, huge: 0.2, hull: 0.25 }[kind] ?? 0.7);
  // A pad with a `path` colour shows its whole flight: a bright core in a wide haze, with pulses running up it.
  // Seen from inside, the haze is not drawn, so it does not blind whoever is riding.
  function flightPath(p) {
    const t = (p.v[1] + Math.sqrt(Math.max(0, p.v[1] ** 2 - 2 * S.GRAVITY * (p.to[1] - p.p[1])))) / S.GRAVITY;
    const curve = new THREE.CatmullRomCurve3(Array.from({ length: 33 }, (_, i) => { const s = t * i / 32; return new THREE.Vector3(p.p[0] + p.v[0] * s, p.p[1] + p.v[1] * s - S.GRAVITY * s * s / 2, p.p[2] + p.v[2] * s); }));
    for (const [r, haze] of [[1.5, 1], [0.32, 0]]) world.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 96, r, 16), new THREE.ShaderMaterial({
      uniforms: { clockU, c: { value: new THREE.Color(p.path) }, len: { value: curve.getLength() }, haze: { value: haze } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying float at, rim; uniform float len; void main() { at = uv.x * len; vec4 e = modelViewMatrix * vec4(position, 1.0); rim = abs(dot(normalize(normalMatrix * normal), normalize(-e.xyz))); gl_Position = projectionMatrix * e; }',
      fragmentShader: `varying float at, rim; uniform float clockU, haze; uniform vec3 c;
        void main() {
          float k = fract(at / 12.0 - clockU * 2.2), pulse = smoothstep(0.45, 0.95, k) * (1.0 - smoothstep(0.95, 1.0, k));
          gl_FragColor = vec4(mix(c * (1.0 + 1.2 * pulse), c * rim * rim * (0.32 + 0.6 * pulse), haze), 1.0);
        }`,
    })));
  }
  // The fog follows the level and, in thick fog, whether this is a player's view or the one from above.
  let misty = null, storm = null, pit = null; // storm: the level's blizzard (blizzard.js). pit: its death bog (bog-look.js)
  function mist() {
    const open = watching || !joined;
    if (misty !== open) { misty = open; const wide = Math.max(S.bounds.max[0], S.bounds.max[2]); setFog(scene, S.fog, S.murk, open, Math.max(90, wide * 1.3), Math.max(260, wide * 4)); // a big level is clear from end to end
      camera.far = S.murk && !open ? S.fog.far + 6 : 900; camera.updateProjectionMatrix(); }
    if (S.murk && !open) veil(scene, space);
    storm?.frame(scene, space, camera, open, { ac, master, noise: noiseBuf, muted });
    pit?.frame(scene, camera, open);
    forest?.update(camera, open || !S.murk ? Infinity : S.fog.far); walks?.update(camera, open || !S.murk ? Infinity : S.fog.far);
  }
  // Puts what is turned on in Settings on the screen, or only the techniques in `keys`. One that throws is turned off and taken away again.
  function techniques(keys) {
    const has = (k) => !keys || keys.includes(k);
    if (has('film')) setFilm(gfx.use.film);
    if (has('soft')) { if (gfx.use.soft) gfx.guarded('soft', () => soften(renderer, sun, true)); if (!gfx.use.soft) gfx.piece('shadows', () => soften(renderer, sun, false)); }
    if (world && (!keys || keys.some((k) => k !== 'film' && k !== 'soft'))) gfx.piece('level surfaces', () => gfx.dress(world, S));
  }
  function buildWorld() {
    storm?.quiet(); storm = null; let ground = null;
    if (world) { scene.remove(world); world.traverse((x) => { if (x.isInstancedMesh) x.dispose(); if (x.isSprite) x.material.map.dispose(); x.geometry?.dispose(); [x.material].flat().forEach((m) => m?.dispose()); }); }
    world = new THREE.Group(); scene.add(world);
    scene.background.set(S.SKY); scene.fog.color.set(S.fog?.colour ?? S.SKY); gfx.piece('haze', () => haze(S.LAND?.haze, light));
    misty = null; space.visible = !S.murk; air.intensity = S.murk ? 2.6 : 2.2; sun.intensity = S.murk ? 0.5 : 1.6; // no sky is seen through thick fog, and nothing has a sunny side
    if (dusk) { space.remove(dusk); dusk.geometry.dispose(); dusk.material.dispose(); dusk = null; }
    sun.position.set(14, 30, 8); sun.color.set(0xffffff); air.color.set(0xbfd4ff); air.groundColor.set(0x40305a);
    if (S.ground && S.LAND) { // sloped ground, its boulders and its evening sky (land.js)
      const under = S.look === 'ice' ? shelter(S) : undefined, l = ground = landscape(S.ground, S.GRID, S.LAND, S.boxes, clockU, under); world.add(l.group); gfx.piece('bunkers', () => bunkers(world, S, l, picture)); if (S.look === 'ice') { l.rock.userData.icy = true; gfx.piece('ice', () => ice(world, S, l, under.later)); }
      if (l.sky) { dusk = l.sky; space.add(dusk); }
      sun.position.copy(l.sun).multiplyScalar(40); sun.color.set(S.LAND.light ?? 0xffffff); air.color.set(S.LAND.shade ?? 0xbfd4ff).lerp(new THREE.Color(0xffffff), 0.45); air.groundColor.set(S.LAND.floor).multiplyScalar(0.5);
    }
    // the boxes, drawn as armoured pieces (shapes.js)
    const { parts, lines } = build(S.boxes, S.scenery, S.ground ? S.ground.max[0] + 10 : S.look === 'swoop' ? S.bounds.max[0] : 0, !S.murk && !S.look);
    for (const { colour, kind, geo } of parts) world.add(kind === 'beacon' ? beacon(geo, colour) : new THREE.Mesh(geo, layer(skin(new THREE.Color(colour), kind), LAYER[kind])));
    for (const { colour, soft, geo } of lines) world.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(soft ? 0.65 : 1.3) })));
    if (S.look === 'swoop') gfx.piece('swoop', () => swoop(world, S.boxes, floorArt, (t) => renderer.initTexture(t)));
    if (S.look === 'swoop') gfx.piece('towers', () => alien(world, S.bounds.max[0], clockU)); // curved towers, domes and ships outside the map, in place of the gates and spires
    storm = S.storm ? gfx.piece('blizzard', () => blizzard(world, S, ground, clockU, gfx.phone() || light), null) : null;
    pit = S.deathBog ? gfx.piece('death bog', () => bogLook(world, S, clockU, gfx.phone()), null) : null;
    vein?.dispose(); { const has = keep.level.vein ? keep.level : keep.level.showVein; vein = has ? veinLook(scene, has, S.rayWorld, { plain: light, show: has !== keep.level, opened: (n) => calls.play('nest', null, n.p) }) : null; } // the firefight's; `showVein`: one to look at, in the Sandbox
    gfx.piece('panes', () => panes(world, S)); gfx.piece('lips', () => kerbs(world, S)); gfx.piece('slopes', () => slopes(world, S)); gfx.piece('meltwater', () => melt(world, S.melt, clockU));
    hides = null; forest = S.wood ? gfx.piece('forest', () => grow(S, S.wood, world, clockU), null) : null; walks = gfx.piece('walks', () => walkLook(S, world), null);
    if (light) setShadows = keepShadows; else { const set = gfx.piece('shadows', () => shade(renderer, sun, air, world, S), () => {}); setShadows = (on) => { set(on); techniques(['soft']); }; }
    techniques();
    padRings = S.pads.map((p) => {
      if (S.look === 'swoop') return lift(world, p, clockU);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.12, 24), new THREE.MeshBasicMaterial({ color: p.colour === undefined ? 0x1c6b2c : new THREE.Color(p.colour).multiplyScalar(0.4) }));
      base.position.set(...p.p); if (!p.shelf) world.add(base); else base.geometry.dispose(); // a shelf fungus is drawn in walks.js
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.07, 8, 32), new THREE.MeshBasicMaterial({ color: p.colour ?? 0x7cff4f }));
      ring.rotation.x = Math.PI / 2; ring.position.set(...p.p); world.add(ring);
      if (p.path !== undefined) flightPath(p);
      return ring;
    });
    // Two small carets lying flat on each pad, green unless it has a `colour`, pointing the way it throws you.
    const caret = new THREE.Shape([[-0.6, -0.3], [0, 0.3], [0.6, -0.3], [0.6, -0.02], [0, 0.58], [-0.6, -0.02]].map((q) => new THREE.Vector2(...q)));
    for (const p of S.pads) {
      const flat = Math.hypot(p.v[0], p.v[2]);
      if (flat < 0.5) continue; // straight up: nothing to point at
      const ahead = new THREE.Vector3(p.v[0] / flat, 0, p.v[2] / flat), up = new THREE.Vector3(0, 1, 0);
      for (const along of [-0.55, 0.2]) {
        const m = new THREE.Mesh(new THREE.ShapeGeometry(caret), new THREE.MeshBasicMaterial({ color: p.colour ?? 0x7cff4f, side: THREE.DoubleSide }));
        m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ahead.clone().cross(up), ahead, up));
        m.position.copy(V(p.p)).addScaledVector(ahead, along); m.position.y += 0.09; world.add(m);
      }
    }
    gfx.piece('belts', () => belts(world, S.belts, clockU));
    turnStands = gfx.piece('stands', () => stands(world, S.shows, label), () => {}); gfx.piece('switches', () => switchLook(world, S.switches, label)); lightCircle = circleLook(world, S.circles, label);
    crates = crateLook(world); wrecked = 0; drawCranes = gfx.piece('cranes', () => cranes(world, S.cranes), () => {});
    itemMeshes = S.items.map((it) => {
      const g = new THREE.Group(), big = it.hp > 50 ? 1.5 : 1;
      if (it.power) { // jetpack or overdrive: its shape and name over a hoop
        const p = S.POWERS[it.power], c = new THREE.Color(p.colour);
        g.add(pickup(it.power));
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.06, 8, 32), new THREE.MeshBasicMaterial({ color: c })); hoop.position.y = -0.6; hoop.rotation.x = Math.PI / 2; g.add(hoop);
        const name = label(p.name, `#${c.getHexString()}`); name.position.y = 0.95; g.add(name);
        g.position.set(...it.p); world.add(g);
        return g;
      }
      if (it.gun) { // a gun to pick up: its shape and name, in its own colour
        const w = S.WEAPONS[it.gun], c = new THREE.Color(w.colour ?? 0xffffff);
        const shape = holder(guns, 1.7, true); shape.show(it.gun, w.colour); shape.position.z = 0.25; g.add(shape); g.userData.gun = shape;
        const hoop = w.rainbow ? rainbowRing(0.85, 0.035) : new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.035, 8, 32), new THREE.MeshBasicMaterial({ color: vivid(it.gun, w.colour ?? 0xffffff) })); hoop.position.y = -0.55; hoop.rotation.x = Math.PI / 2; g.add(hoop);
        const name = label(w.name, w.rainbow ? 'rainbow' : `#${c.getHexString()}`); name.position.y = 0.85; g.add(name);
        g.position.set(...it.p); world.add(g);
        return g;
      }
      const mat = new THREE.MeshBasicMaterial({ color: it.hp > 50 ? 0x4f9bff : 0x7cff4f });
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.7 * big, 0.22 * big, 0.22 * big), mat), new THREE.Mesh(new THREE.BoxGeometry(0.22 * big, 0.7 * big, 0.22 * big), mat));
      g.position.set(...it.p); world.add(g);
      return g;
    });
  }
  buildWorld();

  // view weapon
  const gun = holder(guns, 0.62); gun.position.set(0.28, -0.23, -0.42);
  const charged = ownCharge(gun, () => people.get(myId)?.mesh?.userData); // how full my gun is, also on the one in my soldier's hands
  if (!watching) camera.add(gun);
  const arms = ownArms(guns); gun.add(arms); // my hands on it, in my team's colour (own-arms.js)

  // ---------- sound: synthesised, apart from the recordings in sounds.js ----------
  const saved = (k, or) => { const x = parseFloat(local.getItem(`arena-${k}`)); return Number.isFinite(x) ? x : or; };
  let { ac = null, muted = saved('muted', 0) > 0, noiseBuf = null } = was, volume = saved('volume', 100), master = null;
  function openMaster() { master = ac.createGain(); turnUp(); master.connect(ac.destination); }
  const unheard = () => document.hidden && !watching; // the page is behind another tab, so its player is paused
  const turnUp = () => { if (master) master.gain.value = loudness(volume, unheard()); };
  document.addEventListener('visibilitychange', () => { turnUp(); if (unheard()) voice.hush(); }, { signal });
  if (ac) openMaster();
  function startAudio() {
    if (ac) return; ac = new AudioContext(); openMaster();
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    loadClips(); loadLaunches(); loadVoice(); voice.mode(mode); loadDash(); loadHits();
  }
  const clips = {};
  function loadClips() {
    for (const [k, url] of Object.entries(SOUNDS)) fetch(url).then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b)).then((c) => { clips[k] = c; }).catch((e) => console.error(`sound ${k} not loaded`, e));
  }
  if (ac) loadClips();
  // The rocket launcher's sound, ElevenLabs (assets/rocket/, prompts in agent/design/mocks/rocket-sounds/originals):
  // the originator's blend of 1, which leads, and 4 at half its volume with the bass brought up. See sfx.launch.
  // He turned down 2, 3, 5, 6, 8, 9 and 10. 7 is set aside for another sound effect or weapon.
  function loadLaunches() {
    for (const n of [1, 4]) fetch(`/assets/rocket/rocket-${n}.wav`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => ac.decodeAudioData(b)).then((c) => { clips[`rocket-${n}`] = c; }).catch((e) => console.error(`rocket sound ${n} not loaded`, e));
  }
  if (ac) loadLaunches();
  // The Dash Beam's sound, "Comet", Stable Audio 2.5 on Replicate (agent/design/design.arena-dash-beam-sounds). See sfx.dash.
  function loadDash() {
    fetch('/assets/dash/comet.wav').then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => ac.decodeAudioData(b)).then((c) => { clips.dash = c; }).catch((e) => console.error('dash sound not loaded', e));
  }
  if (ac) loadDash();
  // what you hear when you hit somebody, one sound for each family of weapons (hit-sounds.js)
  function loadHits() {
    for (const [k, url] of hitFiles()) fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => ac.decodeAudioData(b)).then((c) => { clips[k] = c; }).catch((e) => console.error(`${k} not loaded`, e));
  }
  if (ac) loadHits();
  $('set-dash-sound')?.closest('label').remove(); // the setting it was picked with, in a page that was open during that
  $('launchtag')?.remove(); // the sound trial's on-screen number, in a page that was open during it
  const inGame = (f, ms) => setTimeout(() => { if (!signal.aborted) f(); }, ms);
  const out = () => !watching && !!people.get(myId)?.paused; // what happens in the match is not announced on a page whose player is paused: in a second tab it would be told from the other team's side as well
  const voice = announcer({ sound: () => (muted || unheard() ? null : ac && master && { ac, out: master, volume: volume / 100 }), quiet: () => out() || tally.counting() || rounds.counting(), ac: () => ac, after: inGame }); // announcer.js: what is said, and its recordings
  const { say, sayHere, next, hush } = voice, loadVoice = () => voice.load([...people.values()].filter((w) => !w.bot && !w.beast).map((w) => w.name));
  const flags = flagVoice({ voice, out, side: () => people.get(myId)?.side, name: (id) => nameOf(id), note });
  const rounds = roundBreak({ big, say: sayHere, next, turn: (line) => voice.turn(line), role: (gm) => roleOf(mode, gm, people.get(myId)?.side, myId) }); // the countdown before the next round
  const tally = countdown({ say: sayHere, next, busy: voice.busy, hush, plays: () => !!people.get(myId)?.side }); // the last ten seconds of an Outbreak round
  // Plays a recording; false if it is not ready, so the caller can use a synthesised sound instead.
  // bass: decibels added below 120 Hz.
  function clip(name, vol, at, bass = 0) {
    if (!clips[name]) return false;
    if (!ac || muted) return true;
    if (name.startsWith('gravity')) vol *= 0.7; // the gravity gun, shot and hit, is 30% quieter
    if (name === 'rifle') vol *= 0.42; // the assault rifle is 60% as loud as the 0.7 it had
    if (name === 'plasma') vol *= 0.5; // the plasma gun is half as loud, and so is its splash
    if (at) vol *= Math.min(1, 7 / (1 + camera.position.distanceTo(V(at))));
    if (vol < 0.004) return true;
    const g = ac.createGain(); g.gain.value = vol;
    if (bass) { const f = ac.createBiquadFilter(); f.type = 'lowshelf'; f.frequency.value = 120; f.gain.value = bass; g.connect(f).connect(master); } else g.connect(master);
    for (const rate of name === 'rifle' ? [1, 0.5, 0.25] : [1]) { // the assault rifle plays with copies of itself one and two octaves down
      const src = ac.createBufferSource(); src.buffer = clips[name]; src.playbackRate.value = rate; src.connect(g); src.start();
    }
    return true;
  }
  function sound({ type = 'sine', from = 440, to = from, time = 0.15, vol = 0.2, noise = false }, at) {
    if (!ac || muted) return;
    if (at) vol *= Math.min(1, 7 / (1 + camera.position.distanceTo(V(at))));
    if (vol < 0.004) return;
    const t = ac.currentTime, g = ac.createGain(); let src;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + time);
    if (noise) {
      src = ac.createBufferSource(); src.buffer = noiseBuf;
      const f = ac.createBiquadFilter(); f.type = 'lowpass';
      f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + time);
      src.connect(f).connect(g);
    } else {
      src = ac.createOscillator(); src.type = type;
      src.frequency.setValueAtTime(from, t); src.frequency.exponentialRampToValueAtTime(to, t + time);
      src.connect(g);
    }
    g.connect(master); src.start(t); src.stop(t + time);
  }
  let threw = -1e9; // a pad throws you for several steps running, which is one launch and one sound
  const sfx = {
    rung: (at) => { sound({ type: 'triangle', from: 1250, to: 820, time: 0.07, vol: at ? 0.16 : 0.07 }, at); sound({ noise: true, from: 2600, to: 900, time: 0.04, vol: at ? 0.1 : 0.05 }, at); },
    dash: (at) => { if (clip('dash', 0.7, at)) return; sound({ noise: true, from: 500, to: 7000, time: 0.42, vol: 0.5 }, at); sound({ type: 'sawtooth', from: 70, to: 420, time: 0.34, vol: 0.13 }, at); sound({ type: 'triangle', from: 900, to: 2600, time: 0.36, vol: 0.1 }, at); },
    shot: (w, at, k) => w.charge ? sfx.laser(k ?? 0, at) : w.kind === 'pulse' ? sfx.pulse(at) : w.kind === 'dash' ? sfx.dash(at) : (w.sound && clip(w.sound, 0.7, at)) || (w === S.WEAPONS.rocket ? sfx.launch : w.kind === 'rocket' ? sfx.rocket : w.grid ? sfx.volley : w.pellets > 1 ? sfx.blast : sfx.rail)(at),
    // the buggy's six railguns at once: the railgun's recording with more bass, and a heavy thump under it
    volley: (at) => { const own = at ? 1 : 0.7; if (!clip('rail', 0.5 * own, at, 9)) sfx.rail(at); sound({ from: 105, to: 28, time: 0.55, vol: 0.75 * own }, at); sound({ noise: true, from: 2600, to: 120, time: 0.35, vol: 0.3 * own }, at); },
    // the energy laser: a bright fall in pitch, longer, louder and with more weight under it the longer it was charged
    laser: (k, at) => { sound({ type: 'sawtooth', from: 1500 + 1500 * k, to: 130, time: 0.18 + 0.5 * k, vol: 0.12 + 0.13 * k }, at); sound({ from: 2400, to: 420, time: 0.22 + 0.4 * k, vol: 0.12 + 0.1 * k }, at); if (k > 0.3) { sound({ from: 150, to: 32, time: 0.7 * k, vol: 0.75 * k }, at); sound({ noise: true, from: 5200, to: 200, time: 0.55 * k, vol: 0.4 * k }, at); } },
    pulse: (at) => { sound({ from: 130, to: 26, time: 0.6, vol: 0.9 }, at); sound({ noise: true, from: 900, to: 60, time: 0.5, vol: 0.7 }, at); sound({ type: 'triangle', from: 520, to: 70, time: 0.22, vol: 0.3 }, at); },
    blast: (at) => { if (clip('shotgun', 0.7, at)) return; sound({ noise: true, from: 5000, to: 300, time: 0.25, vol: 0.55 }, at); sound({ from: 160, to: 50, time: 0.15, vol: 0.4 }, at); },
    // the rocket launcher: its two recordings together, or until they load a kick, then a roar that falls away
    launch: (at) => { if (clip('rocket-1', 0.7, at)) { clip('rocket-4', 0.35, at, 6); return; } sound({ type: 'triangle', from: 240, to: 45, time: 0.22, vol: 0.45 }, at); sound({ noise: true, from: 7000, to: 350, time: 0.6, vol: 0.55 }, at); },
    rocket: (at, own) => (own && clip(own, 0.7, at)) || sound({ noise: true, from: 1800, to: 200, time: 0.35, vol: 0.4 }, at),
    boom: (at, own) => { if (own && clip(`${own}-hit`, 1, at)) return; sound({ noise: true, from: 1400, to: 50, time: 0.7, vol: 0.9 }, at); sound({ from: 110, to: 30, time: 0.5, vol: 0.7 }, at); },
    rail: (at) => { const own = at ? 1 : 0.7; if (!clip('rail', 0.35 * own, at)) sound({ type: 'sawtooth', from: 2200, to: 90, time: 0.4, vol: 0.25 * own }, at); }, // your own shot is 30% quieter than other people's
    hit: () => sound({ type: 'square', from: 1200, time: 0.07, vol: 0.12 }),
    crit: () => { sound({ type: 'square', from: 2100, time: 0.09, vol: 0.13 }); sound({ type: 'triangle', from: 3200, time: 0.28, vol: 0.2 }); },
    kill: () => { sound({ type: 'square', from: 700, to: 1400, time: 0.25, vol: 0.15 }); },
    speed: () => sound({ type: 'square', from: 300, to: 1300, time: 0.35, vol: 0.12 }),
    jet: (at) => sound({ type: 'sawtooth', from: 90, to: 60, time: 0.14, vol: 0.08, noise: true }, at),
    wade: (at, hard = 1) => { sound({ noise: true, from: 900, to: 180, time: 0.26, vol: 0.2 * hard }, at); sound({ from: 210, to: 90, time: 0.16, vol: 0.09 * hard }, at); },
    jump: () => sound({ type: 'triangle', from: 170, to: 260, time: 0.12, vol: 0.18 }),
    pad: () => { const t = performance.now(), again = t - threw < 300; threw = t; if (!again && !clip('pad', 0.7)) sound({ from: 220, to: 900, time: 0.4, vol: 0.25 }); },
    ouch: () => sound({ type: 'sawtooth', from: 200, to: 90, time: 0.18, vol: 0.2 }),
    item: () => sound({ from: 600, to: 1200, time: 0.2, vol: 0.2 }),
    empty: () => sound({ type: 'square', from: 420, to: 110, time: 0.18, vol: 0.12 }),
    gun: () => { sound({ type: 'square', from: 300, to: 600, time: 0.1, vol: 0.12 }); sound({ from: 500, to: 1500, time: 0.3, vol: 0.2 }); },
  };
  function announce(text) { big(text); voice.kill(text); }
  function tellEvent({ big: text, sub, ms, note: small, line, tell: words }) { if (small) note(small); if (text) big(text, ms, false, sub); if (line) voice.turn(line); if (words) voice.tell(words); } // news.js
  const territoryCalls = territoryCaller({ after: inGame, tell: (n) => { if (!over) tellEvent(n); } });

  // ---------- effects ----------
  const effects = [];
  const effect = (obj, life, step) => { scene.add(obj); effects.push({ obj, life, age: 0, step }); };
  const sparkGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1), ballGeo = new THREE.SphereGeometry(1, 16, 12);
  function burst(at, colour, n, speed) {
    if (light) n = Math.ceil(n / 3);
    const m = new THREE.InstancedMesh(sparkGeo, new THREE.MeshBasicMaterial({ color: colour }), n);
    m.frustumCulled = false;
    const bits = Array.from({ length: n }, () => ({ p: V(at), v: new THREE.Vector3().randomDirection().multiplyScalar(speed * (0.3 + Math.random())) }));
    const mat = new THREE.Matrix4();
    effect(m, 0.8, (k, dt) => bits.forEach((b, i) => {
      b.v.y -= 18 * dt; b.p.addScaledVector(b.v, dt);
      mat.makeScale(1 - k, 1 - k, 1 - k).setPosition(b.p); m.setMatrixAt(i, mat); m.instanceMatrix.needsUpdate = true;
    }));
  }
  // a fixed pool of lights: adding lights at run time would recompile every shader
  const lights = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(0xff8a1f, 0, 16); if (!light) scene.add(l); return l; }); // each costs every point of the level something, also while it is dark
  let lightAt = 0;
  const blasts = explosions(scene, art, () => lights[lightAt++ % lights.length], (t) => renderer.initTexture(t)); // explosion.js
  function boom(at, colour = 0xffa030, radius = 4, own) {
    sfx.boom(at, own); burst(at, colour, 26, 11);
    const ball = new THREE.Mesh(ballGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).lerp(new THREE.Color(0xffffff), 0.2), transparent: true, depthWrite: false }));
    ball.position.set(...at);
    effect(ball, 0.35, (k) => { ball.scale.setScalar(0.3 + 0.47 * radius * Math.sqrt(k)); ball.material.opacity = 0.4 * (1 - k) ** 2; });
    const l = lights[lightAt++ % lights.length]; l.position.set(...at); l.color.set(colour); l.intensity = 160;
  }
  // Which crates are gone, one bit each. One that comes back never does so round a player, but this page may be a moment ahead.
  function showCrates(gone) {
    if (gone === wrecked) return;
    wrecked = gone; S.setCrates(gone); crates.show(gone);
    if (alive) me.p = S.unstick(me.p, S.tall(me));
  }
  function crateBlast(m) {
    showCrates(wrecked | 1 << m.k); const [plates, fly] = wreck(m.p); effect(plates, 1.4, fly);
    if (blasts.ready()) { sfx.boom(m.p); blasts.at([m.p[0], m.p[1] - S.CRATE / 2, m.p[2]], m.r); } else boom(m.p, m.c, m.r);
    sound({ from: 70, to: 24, time: 0.9, vol: 0.8 }, m.p); sound({ noise: true, from: 6000, to: 200, time: 0.3, vol: 0.5 }, m.p);
  }
  // Seismic Pulse: two rings race out along the floor to the edge of its reach, under a faint dome
  function pulse(at, colour, radius) {
    const glow = (geo, opacity) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(...at); return m; };
    const grow = (k) => Math.max(0.01, radius * (1 - (1 - k) ** 2.5));
    for (const [wide, up, life, opacity] of [[0.16, 0.12, 0.42, 1], [0.05, 0.7, 0.55, 0.8]]) {
      const m = glow(new THREE.RingGeometry(1 - wide, 1, 72).rotateX(-Math.PI / 2), opacity); m.position.y += up;
      effect(m, life, (k) => { const r = grow(k); m.scale.set(r, 1, r); m.material.opacity = opacity * (1 - k * k); });
    }
    const dome = glow(ballGeo, 0.16); effect(dome, 0.42, (k) => { const r = grow(k); dome.scale.set(r, r * 0.45, r); dome.material.opacity = 0.16 * (1 - k); });
    burst([at[0], at[1] + 0.3, at[2]], colour, 30, 13);
    const l = lights[lightAt++ % lights.length]; l.position.set(at[0], at[1] + 1, at[2]); l.color.set(colour); l.intensity = 160;
  }
  // the Range Beam (cone.js), and its hum, which climbs as it heats up
  const behind = sightLayer(renderer, composer, camera); // both are drawn behind the gun
  const sight = reachSight(behind); // its crosshair (reach.js)
  const rings = lockSight(behind); // and the rings of a gun that bends its shot (lockon.js)
  const circle = spraySight(behind); // and the assault rifle's broken circle, as wide as it sprays (rifle-sight.js)
  const { volley = {} } = was; // how wildly each gun with `spray` shoots by now: what S.wander gave for its last shot
  const beams = cones(scene, S.rayWorld);
  function hum() {
    if (!ac || muted) return null;
    const g = ac.createGain(), f = ac.createBiquadFilter(), notes = [['sawtooth', 1], ['square', 1.505], ['sine', 0.5]].map(([type, times]) => { const o = ac.createOscillator(); o.type = type; o.connect(f); o.start(); return [o, times]; });
    g.gain.value = 0; f.type = 'lowpass'; f.Q.value = 6; f.connect(g).connect(master);
    return {
      set(heat, show, at) {
        const t = ac.currentTime, near = Math.min(1, 7 / (1 + camera.position.distanceTo(at)));
        for (const [o, times] of notes) o.frequency.setTargetAtTime((85 + 190 * heat) * times, t, 0.03);
        f.frequency.setTargetAtTime(380 + 2200 * heat, t, 0.03); g.gain.setTargetAtTime(muted ? 0 : (0.035 + 0.03 * heat) * show * near, t, 0.03);
      },
      stop() { const t = ac.currentTime; g.gain.setTargetAtTime(0, t, 0.03); for (const [o] of notes) o.stop(t + 0.2); setTimeout(() => g.disconnect(), 400); },
    };
  }
  // The jetpack's loop (jetsound.js). Where a box in the level offers the list, a pick made there is used and remembered; everywhere else it is JET.
  let jets = null;
  const offered = (menu) => S.switches.some((s) => s.menu === menu);
  const jetPick = () => { const own = offered('jetpack') && local.getItem('arena-jet-sound'); return JETS.some((j) => j.id === own) ? own : JET; };
  const jetAudio = () => jets ??= jetSounds(ac, master, loadSound);
  function roar(who, at) { // called every frame while they thrust; true once the recording plays
    return !ac || jetAudio().burn(who, jetPick(), muted ? 0 : jetLoud(at ? camera.position.distanceTo(V(at)) : 0));
  }
  // Music, only for you: a random track for each match (match-music.js), until you step onto a circle on the floor (music.js) or pick one from the jukebox or in Settings.
  const loadSound = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => ac.decodeAudioData(b));
  let music = null, onCircle = null;
  const song = matchMusic({ tune: was.tune, player: () => music ??= ac && musicPlayer(ac, master, loadSound), changed: showTune });
  function showTune() {
    const t = track(song.tune), floor = S.circles.length > 0; $('tune').hidden = !t || !floor; $('tune').lastElementChild.textContent = called(t?.id); lightCircle?.(t?.id);
    $('set-music').textContent = joined ? called(t?.id) : 'Starts with the match'; $('set-music').disabled = !joined; choice.use(t?.id ?? STOP);
  }
  function stepMusic() { // every frame, and when the page is hidden, which stops the frames
    song.step(joined && !watching, muted || document.hidden ? 0 : S.circles.length ? LOUD : UNDER_FIRE);
    if (!S.circles.length || !alive || !locked() || watching) return;
    const on = under(S.circles, me.p)?.play; if (on === onCircle) return;
    onCircle = on; if (on) song.pick(on);
  }
  document.addEventListener('visibilitychange', stepMusic, { signal });
  // the energy laser (rainbow.js): the glow and climbing sound of anyone charging one, and its beam
  const glows = charges(scene), climb = () => (ac && !muted ? riser(ac, master) : null);
  // `way`: the corners of a shot that bent (bend.js). They run from the shooter's eye, so they are shifted to start at the muzzle.
  function rainbowShot(a, m0, k, own) {
    const b = m0.b, way = m0.way ?? [], from = a.map((x, i) => x - m0.a[i]), wide = S.WEAPONS[m0.w]?.wide;
    const m = beamMesh([a, ...way.map((p, n) => p.map((x, i) => x + from[i] * (1 - (n + 1) / way.length))), b], k, own, wide); effect(m, 0.25 + (BEAM_LIFE - 0.25) * k, (t) => { m.material.uniforms.t.value = t; });
    for (const c of SPARKS) burst(b, c, 3 + Math.round(6 * k), 5 + 6 * k);
    for (const at of own ? [b] : [a, b]) { const l = lights[lightAt++ % lights.length]; l.position.set(...at); l.color.set(0xffc8ff); l.intensity = 40 + 140 * k; }
  }
  const dashes = wings(scene); // the dash beam at work (dash.js)
  const dashTo = dashMark(scene); // and where the next dash would end (dash-mark.js)
  // My own gun's muzzle: the one in front of me, or in third person the one in my soldier's hands.
  function muzzle() {
    const u = third() && people.get(myId)?.mesh?.userData, held = (u && (u.body?.held ?? u.held)) || gun;
    return held.localToWorld(new THREE.Vector3(0, 0.03, held.userData.muzzle || -0.5));
  }
  const beamFrom = (id) => {
    if (id === myId && !alive) return null;
    if (id === myId && third()) { const { o, d } = aimed(); return { at: muzzle(), eye: V(o), d }; }
    if (id === myId) return { at: muzzle(), eye: camera.position, d: S.dir(yaw, pitch) };
    const w = people.get(id); if (!w?.mesh || w.dead || w.paused) return null;
    const y = w.mesh.rotation.y, side = 0.22, out = 0.75; // about where their gun's muzzle is
    return { at: new THREE.Vector3(Math.cos(y) * side - Math.sin(y) * out, lerp(1.32, 0.75, w.mesh.userData.low || 0) * S.SIZE, -Math.sin(y) * side - Math.cos(y) * out).add(w.mesh.position),
      eye: new THREE.Vector3(0, lerp(S.EYE, S.LOW_EYE, w.mesh.userData.low || 0) * S.SIZE, 0).add(w.mesh.position) };
  };
  // the railgun: a thin flash, then particles (trail.js)
  const trail = trails(); scene.add(trail.warm);
  // the assault rifle: a short streak and a few sparks, as ten a second would hide the fight behind anything more
  function tracer(a, b, colour, r) { beam(a, b, colour, r, 0.07); burst(b, colour, 3, 4); }
  const muzzles = muzzleFlashes(scene, gun); // and a flash at its barrel (muzzle.js)
  function railShot(a, b, colour, r, way = []) { // way: where it bounced
    [...way, b].forEach((to, i) => {
      const from = i ? way[i - 1] : a; beam(from, to, colour, i ? 0.035 : r, 0.18);
      const m = trail.make(V(from), V(to), colour);
      effect(m, TRAIL_LIFE, (k) => { m.material.uniforms.t.value = k * TRAIL_LIFE; });
    });
  }
  // one beam of the buggy's volley: a clear line, with its particles close round it, so that six of them side by side can be counted
  function volleyShot(a, b, colour) { beam(a, b, colour, 0.035, 0.45); const m = trail.make(V(a), V(b), colour, 0.2); effect(m, TRAIL_LIFE, (k) => { m.material.uniforms.t.value = k * TRAIL_LIFE; }); }
  // the sniper: a brief hard line, then its own particles (sniper.js)
  const sniper = sniperShots(); scene.add(sniper.warm);
  // which way the surface a shot struck faces: from just short of it, the one straight ahead along x, y or z
  function faceAt(o, b) {
    const d = V(b).sub(V(o)).normalize().toArray(), far = S.rayWorld(o, d), back = 0.02, p = o.map((x, i) => x + d[i] * (far - back)), face = [0, 1, 0];
    let best = 0.005;
    if (far < 500) for (let i = 0; i < 3; i++) {
      const s = Math.sign(d[i]), miss = s ? Math.abs(S.rayWorld(p, [0, 1, 2].map((k) => (k === i ? s : 0))) - back * Math.abs(d[i])) : 1;
      if (miss < best) { best = miss; face.fill(0); face[i] = -s; }
    }
    return V(face);
  }
  function sniperShot(a, b, colour, r, hit, o = a) {
    beam(a, b, 0xffffff, r, 0.1); beam(a, b, colour, r * 2, 0.45);
    const m = sniper.make(V(a), V(b), V(hit ?? b), colour, hit ? undefined : faceAt(o, b)); // on a player it stands upright
    effect(m, SNIPER_LIFE, (k) => { m.material.uniforms.t.value = k * SNIPER_LIFE; });
    for (const at of r > 0.01 ? [a, hit ?? b] : [hit ?? b]) { // no flash of light in the shooter's own eyes
      const l = lights[lightAt++ % lights.length]; l.position.set(...at); l.color.set(colour); l.intensity = 160; }
  }
  function beam(a, b, colour, r = 0.035, life = 0.7) {
    const from = V(a), to = V(b), l = from.distanceTo(to);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, r, l, 6, 1, true), new THREE.MeshBasicMaterial({ color: colour, transparent: true }));
    m.position.copy(from).lerp(to, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    effect(m, life, (k) => { m.material.opacity = 1 - k; m.scale.x = m.scale.z = 1 + k * 1.5; });
    if (life > 0.5) burst(b, colour, 10, 5);
  }

  // ---------- other fighters ----------
  const people = new Map(); // id -> {name, c, bot, mesh, hp, frags, deaths, dead, snaps}
  const beasts = creatureLook(scene, { rises: (p) => vein?.nestAt(p) }); signal.addEventListener('abort', () => beasts.dispose());
  const calls = creatureSounds(() => (ac && master && !muted ? { ac, to: master, noise: noiseBuf } : null), () => ({ at: camera.position.toArray(), right: new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion).toArray() }));
  const eyes = teammate(); let fireEnd = null; signal.addEventListener('abort', () => vein?.dispose()); // whose eyes I see through while I am out of a firefight; how the last one ended
  const targets = boardLook(scene); signal.addEventListener('abort', () => targets.dispose()); // the practice boards
  const sizeOf = (w) => { if (w.board) return { plate: targets.plateOf(w.id) }; const k = w.beast && CREATURES[w.beast]?.shot; return k ? { h: k.tall, half: k.half } : {}; }; // for aiming at it
  function fighter(w) {
    const g = new THREE.Group(), colour = new THREE.Color(w.c);
    if (w.beast) { // a creature: creature-look.js draws them all. Here is only where it is, and the name of one in a pen
      if (w.pen) { const tag = label(w.name, '#d8c8ff'); tag.position.y = (CREATURES[w.beast]?.body.tall ?? 1) + 0.45; g.add(tag); }
      g.visible = false; scene.add(g); return g;
    }
    if (w.board) { g.visible = false; scene.add(g); return g; } // a practice board: board-look.js draws them. Here is only where it is
    if (w.dummy) { // a practice dummy, with what it has taken written over it
      const tag = new THREE.Group(); tag.position.y = 2.35; g.add(tag);
      g.userData = { body: dummy(g, flasher), tag, low: 0, said: 0 };
      g.visible = false; scene.add(g);
      return g;
    }
    if (art.soldier) {
      const tag = nameTag(w); g.add(tag);
      g.userData = { body: soldier(art.soldier, g, colour, guns, w.side === undefined ? undefined : 0.95), tag, low: 0 };
      g.visible = false; scene.add(g);
      return g;
    }
    const suit = new THREE.MeshLambertMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.4 });
    const dark = new THREE.MeshLambertMaterial({ color: 0x39415f });
    const part = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
    const torso = part(new THREE.BoxGeometry(0.62, 0.65, 0.4), suit, 0, 1.08, 0);
    const legs = [-1, 1].map((s) => {
      const geo = new THREE.BoxGeometry(0.24, 0.75, 0.28); geo.translate(0, -0.37, 0);
      return part(geo, dark, s * 0.17, 0.76, 0);
    });
    const head = new THREE.Group(); head.position.y = 1.6; g.add(head);
    head.add(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), dark));
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.04), new THREE.MeshBasicMaterial({ color: colour })); visor.position.z = -0.19; head.add(visor);
    const arm = new THREE.Group(); arm.position.set(0.38, 1.2, 0); g.add(arm);
    const held = holder(guns); held.position.z = -0.15; arm.add(held);
    const tag = nameTag(w); g.add(tag);
    const worn = new THREE.Group(); g.add(worn); // what is on its back (on-back.js)
    g.userData = { torso, worn, legs, head, arm, held, tag, walk: 0, low: 0, flash: flasher([suit, dark, visor.material]) };
    g.visible = false; scene.add(g);
    return g;
  }
  function dispose(o) { scene.remove(o); o.traverse((x) => { if (!x.userData.shared) x.geometry?.dispose(); x.skeleton?.dispose(); for (const m of [x.material].flat()) if (m) { if (!Object.values(art).includes(m.map) && !x.userData.shared) m.map?.dispose(); m.dispose(); } }); }
  function drop(id) { const w = people.get(id); if (w?.mesh) dispose(w.mesh); people.delete(id); }

  // ---------- network ----------
  let { myId = 0, epoch = 0, alive = false, fallen = false, joined = false, clock = null, over = false, yaw = 0, pitch = 0, hp = 0, lostAt = 0, ammo = {}, bars = {}, lesson = null } = was; // bars: how drained each automatic gun is; ammo: shots left in guns from the map; lesson: the gun being explained
  const me = was.me || { p: [0, 0, 0], v: [0, 0, 0], ground: false };
  for (const w of was.people || []) people.set(w.id, { ...w, mesh: w.id === myId ? null : fighter(w) });
  if (ac) loadVoice(); // a hot swap keeps the audio and the players
  if (!art.soldier) new GLTFLoader().load('/assets/soldier.glb', (gltf) => {
    art.soldier = gltf;
    if (signal.aborted) return; // a newer version is running, and will use it from its next fighter on
    for (const w of people.values()) if (w.mesh) { dispose(w.mesh); w.mesh = fighter(w); }
  }, undefined, (e) => console.warn('no fighter model, using boxes', e));
  const flying = new Map(); // rocket id -> {mesh, v, drop}
  const DELAY = 80; // others are drawn this many ms in the past so they move smoothly
  const tell = keep.tell;
  const serverNow = () => Date.now() + (clock ?? 0);
  const gunFor = (k) => S.WEAPONS[k] ?? VH.GUNS[k];
  const nameOf = (id) => people.get(id)?.name ?? '?';
  // on my side, in a team mode: my shots pass through them
  const mate = (w) => (mode === 'firefight' ? !!w && !w.beast : w?.side !== undefined && w.side === people.get(myId)?.side); // in a firefight everybody is on one side
  const sick = () => people.get(myId)?.side === 'sick'; // infected, in Outbreak: a Dash Beam without end and no other gun
  const yourTeam = (before) => { const t = TEAMS[people.get(myId)?.team]; return t ? `${before}: you are ${t.name}` : before; };
  // At the start: which team I am on. In Capture the Flag it goes in the small line under the score, with where to bring the flag
  let hintEnds = 0; const greetTeam = (before) => { if (mode === 'flag') hintEnds = performance.now() + 14000; else big(yourTeam(before), 2600); };
  const named = (id) => (people.get(id)?.side !== undefined ? people.get(id) : nameOf(id)); // for the kill feed

  // the match mode's circles, relic and marks (objective.js)
  const cooling = thirdBar(); // the bar beside my soldier's gun in third person
  const holding = lowerThird(); // the card in the lower third: what I hold, plant or defuse, and a planted bomb
  const goals = objectives(scene, $('goals'), { camera, mine: () => myId, third: () => third(), facing: (id) => (id === myId ? yaw : people.get(id)?.mesh?.rotation.y ?? 0), colourOf: (id) => people.get(id)?.c ?? 0xffffff, at: (id) => (id === myId ? me.p : people.get(id)?.mesh?.visible ? people.get(id).mesh.position.toArray() : people.get(id)?.snaps.at(-1)?.p ?? null) });
  // A shot with a size is a swarm of particles as wide as its blast reaches (swarm.js).
  const swarm = swarms(); scene.add(swarm.warm);
  const missile = rockets(keep.rocket ??= {}); scene.add(missile.warm); // rocket.js
  // the plasma gun: a stretched ball of light with a white middle, and a small splash where it lands
  function plasma(colour) {
    const g = new THREE.Group();
    for (const [c, r, long, opacity] of [[0xffffff, 0.06, 0.22, 1], [colour, 0.13, 0.42, 0.75]]) {
      const m = new THREE.Mesh(ballGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
      m.scale.set(r, long, r); m.userData.shared = true; g.add(m);
    }
    return g;
  }
  const darts = boltShots(scene); // and the hover bike's bolts, which have a look of their own (bolts.js)
  function splash(at, colour, dart) {
    sound({ noise: true, from: 2600, to: 400, time: 0.12, vol: 0.09 }, at); if (dart) darts.hit(at); else burst(at, colour, 5, 4);
    const l = lights[lightAt++ % lights.length]; l.position.set(...at); l.color.set(colour); l.intensity = 40;
  }
  const feet = footTrail(); scene.add(feet.points); // the sparks behind a fast runner (powers.js)
  const EASE = 0.2; // s a plasma ball takes to get from the muzzle onto its true path, which starts at the shooter's eye
  function launch(m, carried) { // carried: in the air already when this version of the page took over
    const isRocket = !m.size && !m.drop && m.c === S.WEAPONS.rocket?.colour, v = V(m.v), age = m.age || 0;
    const { bolt, dart } = gunFor(m.w) ?? {}, mesh = dart ? darts.make() : bolt ? plasma(m.c) : m.size ? swarm.fly(m.c, m.r || m.size, v.clone()) : isRocket ? missile.body(m.c) : new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.5, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(m.c).lerp(new THREE.Color(0xffffff), 0.3) }));
    mesh.position.set(...m.p); scene.add(mesh); flying.set(m.id, { ...m, mesh, v, age, smoke: 0 });
    const pod = dart && !age && !carried && cars.fired(m.by), from = pod || (!age && !carried && (bolt || (m.by === myId && third())) && beamFrom(m.by)?.at); // drawn from the gun; where it hits is unchanged
    if (from && from.distanceTo(mesh.position) < (pod ? 7 : 3)) { const r = flying.get(m.id); r.off = from.clone().sub(mesh.position); r.ease = pod ? WIDE_EASE : EASE; mesh.position.copy(from); }
    if (isRocket) { mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()); const trail = flying.get(m.id).trail = missile.trail(V(m.p).addScaledVector(v, -age), v, m.c); trail.material.uniforms.t.value = age; scene.add(trail); }
  }
  // where it goes off, everything in reach rushes to the middle, then flashes
  function implode(at, colour, size, own) {
    sfx.boom(at, own);
    const m = swarm.blast(colour, size); m.position.set(...at); let lit = false;
    effect(m, SWARM_LIFE, (k) => {
      const t = m.material.uniforms.t.value = k * SWARM_LIFE;
      if (lit || t < RUSH) return;
      lit = true; const l = lights[lightAt++ % lights.length]; l.position.set(...at); l.color.set(colour); l.intensity = 160;
    });
  }
  for (const r of was.flying || []) launch(r, true);
  // a rocket's smoke hangs in the air after it goes off
  function land(r) {
    dispose(r.mesh); if (!r.trail) return;
    const u = r.trail.material.uniforms; u.stop.value = r.age; effect(r.trail, SMOKE_LIFE, (k) => { u.t.value = r.age + k * SMOKE_LIFE; });
  }
  function clearFlying() { for (const r of flying.values()) land(r); flying.clear(); }
  function note(text) { const d = document.createElement('div'); d.textContent = text; d.style.color = '#7cff4f'; $('feed').append(d); setTimeout(() => d.remove(), 5000); }
  // ---------- chat ----------
  // Enter or T opens a line to type in, Enter sends it. You stay in the fight: the mouse still aims and fires.
  let { lines = [], draft = null } = was, chatting = false;
  const LINE_LIFE = 12000; // ms a line stays up; opening the chat brings the last few back
  function drawChat() {
    $('log').replaceChildren(...lines.filter((l) => chatting || Date.now() - l.at < LINE_LIFE).map((l) => {
      const d = document.createElement('div'), who = document.createElement('b');
      who.textContent = l.name; who.style.color = `#${new THREE.Color(l.c).getHexString()}`; d.append(who, ` ${l.text}`); return d;
    }));
  }
  function openChat(text = '') {
    if (chatting || !joined || watching || !locked()) return;
    chatting = true; for (const k in keys) if (k !== 'low') keys[k] = false; // nobody runs on while typing
    $('say').value = text; $('say').style.display = 'block'; $('say').focus({ preventScroll: true }); drawChat();
  }
  function closeChat() {
    if (!chatting) return;
    chatting = false; $('say').style.display = 'none'; $('say').blur(); drawChat();
    if (locked() && !touching) catchKeys();
  }
  $('say').onkeydown = (e) => {
    if (e.isComposing) return;
    if (e.code === 'Tab') e.preventDefault();
    if (e.key === 'Escape') closeChat();
    if (e.key !== 'Enter' || e.repeat) return;
    e.preventDefault(); const text = $('say').value.trim();
    if (text) tell({ t: 'chat', text });
    closeChat();
  };
  $('say').onblur = closeChat;
  // ---------- vehicles ----------
  // ride: the vehicle and seat I am in. wheel: the vehicle as this page drives it, when that seat is the driver's.
  let { ride = null, wheel = null, rideAt = 0, bumped = 0 } = was;
  const cars = garage(scene, { sound: () => ({ ac, master, muted }), colourOf: (id) => people.get(id)?.c ?? 0xffb23f, seen: () => camera.position,
    smoke(at, burning) { const p = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: burning && Math.random() < 0.4 ? 0xff7a1f : 0x2a2624, transparent: true })), side = Math.random() - 0.5; p.position.set(...at); effect(p, 0.9, (k, dt) => { p.position.y += 3 * dt; p.position.x += side * dt; p.scale.setScalar(2.5 + k * 7); p.material.opacity = 0.7 * (1 - k); }); } });
  cars.snap(was.cars?.t ?? 0, was.cars?.rows);
  let carsSaid = was.cars ?? null; // the last word from the server, for the next version of this file
  const drives = () => (wheel ? VH.KINDS[wheel.kind] : null);
  const rideKey = () => (byPad() ? 'RIDE button' : touching ? 'RIDE' : 'E');
  function getOut() { ride = wheel = null; me.low = false; }
  const rungHint = ladderHint(), rungs = new Map(); // rungs: how high each climber was, for the sound of every rung (climb-pose.js)
  function rideHud(now) {
    const el = $('ride'), button = $('touch').querySelector('[data-do=ride]'), mine = ride && cars.cars.get(ride.id), near = !ride && alive && !over && locked() ? cars.near(me.p) : null; let text = '', more = '';
    if (mine) {
      const K = VH.KINDS[mine.kind], left = Math.max(0, Math.ceil(10 * mine.hp / K.hp)); text = `${K.name}  ${'\u25ae'.repeat(left)}${'\u25af'.repeat(10 - left)}`;
      el.classList.toggle('ending', left <= 3);
      if (wheel && K.hover && (wheel.boosting || wheel.fuel < 1)) more = `BOOST ${Math.round(100 * wheel.fuel)}%`; // also while the keys are still explained
      else if (now - rideAt < 9000) more = wheel ? `${touching ? 'Stick' : byPad() ? 'Left stick' : 'W A S D'} drives the way you look · ${byPad() ? 'jump button' : touching ? 'JUMP' : 'Space'} ${K.hover ? 'boosts' : 'is the handbrake'} · ${rideKey()} gets out` : `Shoot as usual · ${rideKey()} gets out`;
      else if (wheel && K.hover) more = `BOOST ${Math.round(100 * (wheel.fuel ?? 1))}%`;
    } else {
      el.classList.remove('ending'); const climbs = rungHint(!ride && alive && !over && !!me.rung, now, byPad() ? 'the jump button' : touching ? $('touch').querySelector('[data-do=jump]').textContent : 'Space');
      if (near) text = `${rideKey()}: ${near.seat ? 'ride in' : 'drive'} the ${VH.KINDS[near.c.kind].name}`; else if (climbs) [text, more] = climbs;
    }
    el.classList.toggle('seated', !!mine); el.style.display = text ? 'block' : 'none'; if (el.firstElementChild.textContent !== text) el.firstElementChild.textContent = text; if (el.lastElementChild.textContent !== more) el.lastElementChild.textContent = more;
    button.hidden = !mine && !near; const word = ride ? 'OUT' : 'RIDE'; if (button.textContent !== word) button.textContent = word;
  }
  const askRide = () => { if (alive && !over && locked() && joined && (ride || cars.near(me.p))) tell({ t: 'ride' }); };
  // Where the crosshair points: the first thing in line with it beyond the vehicle, so that a gun which is not at the camera still hits it.
  function overWheel() { const d = S.dir(yaw, pitch), skip = camera.position.distanceTo(V(wheel.p)); return { o: camera.position.toArray().map((x, i) => x + d[i] * skip), d, skip }; } // from beside the vehicle on, so that nothing between it and the camera counts
  function crosshair() {
    const o = camera.position.toArray(), { o: from, d, skip } = overWheel(); let far = Math.min(220, S.rayWorld(o, d));
    for (const [id, w] of people) if (id !== myId && w.mesh?.visible && !w.paused && !(cars.riding(id)?.c.id === ride.id)) far = Math.min(far, skip + (w.board ? targets.plateOf(id)?.ray(from, d).t ?? Infinity : S.rayPlayer(from, d, w.mesh.position.toArray(), sizeOf(w).h ?? S.HEIGHT * S.SIZE, 0.15, sizeOf(w).half)));
    for (const c of cars.cars.values()) if (c.id !== ride.id) far = Math.min(far, skip + VH.rayCar(from, d, c));
    return o.map((x, i) => x + d[i] * far);
  }
  // ---------- third person (third.js) ----------
  let camBy = local.getItem('arena-camera') === 'third' ? 'third' : 'first', eyeAt = [0, -1e9, 0], room = 0, back = 0, apart = true; // eyeAt: my eye, smoothed over stairs; room: how far back the camera is, and `back` too, but for what a low tunnel makes of it; apart: whether it is far enough off to draw me
  const third = () => views(camBy, { zooming, watching, driving: !!wheel });
  // the camera keeps out of vehicles as well as walls, but for the one I sit in
  const hull = (o, d) => { let far = Infinity; for (const c of cars.cars.values()) if (c.id !== ride?.id) far = Math.min(far, VH.rayCar(o, d, c)); return far; };
  const behindBy = () => (me.rung ? { ...FOOT, back: 1.25 } : S.SIZE === 1 ? FOOT : { side: FOOT.side * S.SIZE, up: FOOT.up * S.SIZE, back: FOOT.back * S.SIZE }); // as far off as the figure is big; on a ladder inside the mast, or every beam on the way up would push it in and let it out again
  const stood = (eye) => { const s = stand(eye, yaw, pitch, ride ? SEAT : behindBy(), (o, d) => Math.min(S.rayWorld(o, d), hull(o, d))); return { ...(ride || me.rung ? { ...s, k: 0, hold: s.room } : within(s, eye, me.p, duck, yaw)), open: s.room }; };
  // Where a shot of mine starts and which way it goes. In third person that is at the point under the crosshair, so `d` is not quite the way I look.
  function aimed() {
    const o = [me.p[0], me.p[1] + S.eyeUp(me), me.p[2]]; if (!third()) return { o, d: S.dir(yaw, pitch) };
    const { from, d } = stood(Math.abs(eyeAt[1] - o[1]) < 1.3 ? [o[0], eyeAt[1], o[2]] : o), others = [], w = S.WEAPONS[weapon];
    for (const [id, w] of people) if (id !== myId && w.mesh?.visible && !w.paused && !mate(w) && !(ride && cars.riding(id)?.c.id === ride.id)) others.push({ p: w.mesh.position.toArray(), low: (w.mesh.userData.low || 0) > 0.5, ...sizeOf(w) });
    const t = sighted(from, d, others, (w.kind === 'beam' && w.wide) || 0.1 + assist * S.ASSIST, hull);
    return { o, ...shot(o, from.map((x, i) => x + d[i] * t)) };
  }
  // Which of those that `counts(id, w)` says yes to the crosshair is on, or null: the first that a shot would meet, and nobody behind a wall, a vehicle or leaves (auto-fire.js).
  const aboard = (id) => !!ride && cars.riding(id)?.c.id === ride.id;
  function onCrosshair(counts, most) {
    const foes = [], plates = [], { o, d } = wheel ? overWheel() : aimed();
    for (const [id, x] of people) if (x.board) plates.push(targets.plateOf(id)); else if (x.mesh?.visible && counts(id, x)) { const c = cars.riding(id)?.c; foes.push({ id, p: x.mesh.position.toArray(), h: sizeOf(x).h ?? S.stature({ low: (x.mesh.userData.low || 0) > 0.5 }), half: sizeOf(x).half, hull: c && ((a, b) => VH.rayCar(a, b, c)) }); }
    return foes.length ? auto.onEnemy(S, { o, d, foes, metal: (a, b) => Math.min(hull(a, b), ...plates.map((q) => q?.ray(a, b).t ?? Infinity)), most, fog: scene.fog, leaves: (at) => (hides ??= leafScreen(world))(camera.position, V(at)) }) : null;
  }
  function boardOn() { // the practice board under the crosshair
    const { o, d } = aimed(); let t = S.rayWorld(o, d), on = null;
    for (const [id, x] of people) if (x.board && !x.dead) { const k = targets.plateOf(id)?.ray(o, d, 0).t; if (k < t) { t = k; on = id; } }
    return on;
  }
  // The names over heads (name-tags.js). In a vehicle everyone in it is aimed at together.
  const names = nameTags({ people, mate, view: () => ({ id: myId, mode: keep.level.dials?.enemynames, storm: S.storm, eye: camera.position, aim() {
    const on = alive && !watching ? onCrosshair((id, w) => id !== myId && !w.dead && !mate(w) && !aboard(id)) : null, c = on !== null && cars.riding(on)?.c.id;
    return on === null ? [] : c ? [...people.keys()].filter((id) => cars.riding(id)?.c.id === c) : [on];
  } }) });
  // Auto fire, for whoever plays on a touch screen and chose it: the crosshair is on an enemy they can see, and has been for a moment (auto-fire.js).
  const fires = fireChoice(local, signal), finger = auto.trigger();
  function autoFires(now) {
    const w = S.WEAPONS[weapon]; if (!touching || byPad() || fires.way !== 'auto' || wheel || !alive || over || !auto.covers(weapon, w)) return finger.pull(now, weapon, null, false);
    const on = onCrosshair((id, x) => auto.enemy(id, x, { me: myId, mate, aboard }), w.range);
    return finger.pull(now, weapon, on, now >= ready && now >= (cool[weapon] ?? 0));
  }
  function shootCar(now) {
    const K = drives(), w = VH.GUNS[K.gun], k = me.haste ? 0.5 : 1; if (now < ready || !S.carGuns) return;
    if (w.burst) { if (S.charge(w, bars[K.gun], now, k).dry) return; bars[K.gun] = S.drain(w, bars[K.gun], now, k); }
    ready = VH.again(ready, now, w.reload * k); reloadStart = now; report();
    const seat = VH.seat(wheel, 0), o = [seat[0], seat[1] + S.eyeUp({ p: seat, low: true }), seat[2]], at = crosshair(), far = Math.hypot(...at.map((x, i) => x - o[i])); if (w.drop) at[1] += w.drop * (far / w.speed) ** 2 / 2;
    tell({ t: 'fire', w: K.gun, d: at.map((x, i) => (x - o[i]) / far), seen: serverNow() - DELAY });
    sfx.shot(w);
  }
  const hitSound = hitSounds({ clip, tone: sfx.hit });
  let greet = false; // just joined: say which team I am on
  const edges = edgeMarks($('edges')), hitsFrom = hitMarks(edges, () => ({ p: me.p, yaw })); // marks at the edge of the screen, and the red ones among them
  let hitAt = 0, critAt = 0, ouchAt = 0; // a shotgun lands many pellets at once; one sound is enough
  let { lastKill = 0, chain = 0, bloodDrawn = false } = was;
  // gunfire beside me, marked at that edge of the screen, in a room that has it on (side-shots.js)
  const shotHeard = sideShots(edges, () => (alive && !watching && keep.level.dials?.sideshots ? { me: me.p, yaw, half: Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect) } : null));
  const homeward = wayHome($('home')); // the arrow out of a blizzard
  const scan = radar($('radar'), { people, mate, crouch: () => S.SPEED * S.LOW_SPEED, view: () => (alive && !watching ? { mode: keep.level.dials?.radar, id: myId, me: me.p, yaw } : null) }); // a room setting (radar.js)
  const on = {
    step(m) { lessons.said(m); }, // the tutorial's targets (course.js)
    hi(m) {
      charging = null; if (!m.resumed) { alive = false; for (const id of [...people.keys()]) drop(id); clearFlying(); }
      tutorial.say(''); myId = m.id; joined = greet = true; over = false; clock = null; lostAt = 0; big('', 1); on.level(m, true); tellPause(); song.join(m.resumed);
      if (wish) { tell({ t: 'choose', id: wish }); wish = null; }
      if (skillWish) { tell({ t: 'skill', id: skillWish }); skillWish = null; }
      if (botsWish !== null) { tell({ t: 'bots', n: botsWish }); botsWish = null; }
      if (assistWish !== null) { tell({ t: 'assist', n: assistWish }); assistWish = null; }
      if (drivingWish !== null) { tell({ t: 'driving', on: drivingWish }); drivingWish = null; }
      if (modeWish) { tell({ t: 'mode', id: modeWish }); modeWish = null; }
      if (kitWish) { tell({ t: 'kit', id: kitWish }); kitWish = null; } else if (KITS[kit]?.guns && !watching) note(`Weapons: ${KITS[kit].name}`);
      if (!watching) lessons.begin(); dials.flush(); if (!watching) for (const k in DIALS) if (m.level.dials && m.level.dials[k] !== DIALS[k].normal) note(`${DIALS[k].name}: ${says(k, m.level.dials[k])}`);
    },
    // The connection dropped. Keep playing; main.js is already reconnecting.
    lost() { lostAt ||= performance.now(); },
    elsewhere(m) { if (m.room) { tutorial.say('You went to a room in another tab, so you have left the public game. Press Fight to join it again.'); return; } joined = alive = false; showTune(); big('You opened the game in another tab', 1e9); },
    full(m) { if (m.why) tutorial.turnedAway(m.why); else big('The arena is full', 1e9); },
    level(m, quiet) {
      showSkill(m.level.skill); showBots(m.level.bots); showAssist(m.level.assist); showDriving(m.level.driving); showMode(m.level.mode); const rearmed = m.level.kit !== kit; showKit(m.level.kit); dials.show(m.level.dials);
      if (plain(m.level) === levelText) return;
      const other = m.level.id !== keepId; keepId = m.level.id;
      levelText = plain(m.level); S.setLevel(m.level); buildWorld(); lessons.level(m.level.steps); showTune(); if (other) { clearFlying(); pending = ''; } drawLevels(m.level); manual.refresh();
      if (alive) me.p = S.unstick(me.p, S.tall(me));
      swap(usable(weapon) ? weapon : starter());
      if (!quiet && !other && !rearmed) note('Arena updated');
    },
    // Our old fighter is still there. Carry on, unless this page has just been opened.
    resume(m) {
      if (m.dead || m.e !== epoch) getOut();
      if (m.dead) alive = false;
      else if (!alive || m.e !== epoch) { me.p = m.p; me.v = m.v; me.low = m.low; delete me.dash; delete me.float; yaw = m.yaw; pitch = m.pitch; alive = true; ready = 0; }
      epoch = m.e;
    },
    who(m) {
      roster(m);
      for (const id of [...people.keys()]) if (!m.ps.some((w) => w.id === id)) drop(id);
      for (const w of m.ps) if (!w.bot && !w.beast) voice.win(w.name);
      for (const w of m.ps) { // the teams were dealt, or someone changed sides: drawn anew in their new colour
        const old = people.get(w.id); if (old) old.board = w.board; if (!old || (old.c === w.c && old.team === w.team && old.side === w.side && old.beast === w.beast)) continue;
        const turned = w.id === myId && old.side === 'well' && w.side === 'sick' && !gm?.go; // not as a new round is dealt
        old.c = w.c; old.beast = w.beast; old.name = w.name; old.team = w.team; old.side = w.side; if (w.id === myId) { unload(); swap(starter()); if (turned) big('You are infected', 2600); } if (old.mesh) { dispose(old.mesh); old.mesh = w.id === myId ? null : fighter(old); }
      }
      for (const w of m.ps) if (!people.has(w.id)) people.set(w.id, { ...w, snaps: [], hp: 0, frags: 0, deaths: 0, dead: true, mesh: w.id === myId ? null : fighter(w) });
      if (greet && teamsOn(mode) && people.has(myId)) greetTeam(MODES[mode].name); if (people.has(myId)) greet = false;
    },
    left(m) { drop(m.id); },
    s(m) {
      vt = m.vt || null;
      // smallest delay seen is the best estimate of the clock difference
      const diff = m.now - Date.now(); clock = clock === null || diff > clock ? diff : clock + (diff - clock) * 0.01;
      carsSaid = { t: m.now, rows: m.cars }; cars.snap(m.now, m.cars);
      m.items.forEach((up, i) => { if (itemMeshes[i]) itemMeshes[i].visible = !!up; });
      showCrates(m.cr || 0); score = m.sc || null; gm = m.gm || null; if (gm) gm.hint = performance.now() < hintEnds; if (mode === 'firefight' && gm) gm.marks = fireMarks(gm, vein?.spot(gm.front), people, camera.position, innerWidth < 700 || innerHeight < 430); goals.set(lessons.on ? lessons.marks() : survivorMarks(bombMarks(gm, people.get(myId)?.side), mode, gm, people, myId, me.p), gm?.round, mode); tally.clock(over || mode !== 'outbreak' ? null : gm); rounds.clock(over ? null : gm);
      holding(over || watching ? null : cardOf(mode, gm, { mine: myId, side: people.get(myId)?.side, alive, colour: people.get(myId)?.c }));
      for (const [id, x, y, z, yw, pt, h, fr, de, dead, paused, shots, low, holds, pw = [0, 0, 0]] of m.ps) {
        const w = people.get(id); if (!w) continue;
        if (h < w.hp && !dead && !w.dead) w.hurtAt = performance.now(); // whoever did it, the whole figure flashes red
        Object.assign(w, { hp: h, frags: fr, deaths: de, paused, holds, pw });
        if (w.dead && !dead && !w.board) w.snaps = []; // a board comes up from where it lies
        w.dead = !!dead;
        if (id === myId) { hp = h; if (shots) ammo = shots; powered(pw); }
        w.snaps.push({ t: m.now, p: [x, y, z], yaw: yw, pitch: pt, low: low || 0 });
        if (w.snaps.length > 20) w.snaps.shift();
      }
    },
    on(m) { // in a seat, and out of it again
      unload(); delete me.dash; delete me.float; delete me.rung; epoch = m.e; ride = { id: m.id, seat: m.seat }; rideAt = performance.now(); zooming = 0; standUp(); me.low = true; me.v = [...m.v];
      wheel = m.seat === 0 ? { kind: S.VEHICLES[m.id - 1].kind, p: m.p, v: m.v, yaw: m.yaw, fuel: 1, reel: m.r } : null; ready = 0; sfx.gun();
    },
    off(m) { getOut(); epoch = m.e; me.p = m.p; me.v = m.v; me.ground = me.flung = false; },
    jolt(m) { if (wheel) VH.jolt(wheel, m.v, m.w); },
    spawn(m) { getOut(); edges.clear(); charging = null; me.p = m.p; me.v = [0, 0, 0]; delete me.dash; delete me.float; delete me.rung; me.ground = me.flung = me.low = false; yaw = m.yaw; pitch = 0; epoch = m.e; alive = true; ready = 0; slowEnd = 0; standUp(); ammo = {}; bars = {}; powered(); me.fuel = 1; for (const k in cool) delete cool[k]; if (!usable(weapon)) swap(starter()); },
    push(m) { if (ride) return; me.pushed = PUSHED; knocked(me, m.v); if (me.dash) { me.dash.shove = m.v.map((x, i) => x + (me.dash.shove?.[i] ?? 0)); return; } // felt once the dash is over
      me.v = me.v.map((x, i) => x + m.v[i]); me.ground = me.flung = false; },
    rocket(m) { launch(m); if (m.by !== myId) { shotHeard(m.w, m.p); if (m.w === 'rocket') sfx.launch(m.p); else sfx.rocket(m.p, m.s); } },
    boom(m) { if (m.k !== undefined) return crateBlast(m); const r = flying.get(m.id); if (r) { land(r); flying.delete(m.id); } if (gunFor(r?.w)?.bolt) splash(m.p, m.c, gunFor(r.w).dart); else if (r?.size) implode(m.p, m.c, m.r, m.s); else boom(m.p, m.c, m.r, m.s); },
    rail(m) {
      let a = m.a; if (m.by !== myId && !m.n) shotHeard(m.w, a); // one of a shotgun's pellets is enough
      const w = gunFor(m.w) ?? { kind: 'beam' };
      const roof = VH.GUNS[m.w] && cars.tip(m.by, m.n)?.toArray(); // from a vehicle's gun
      const near = m.by === myId && !third() && !roof; // my own, seen from right behind the gun
      if (m.by === myId) a = muzzle().toArray(); else if (w.wide && !w.pellets && !w.charge) clip(w.sound, Math.max(0.16, Math.min(0.7, 14 / (1 + camera.position.distanceTo(V(a)))))); // heard right across the map
      else if (!m.n) sfx.shot(w, a, m.k);
      if (roof) a = roof;
      if (w.charge) return rainbowShot(m.by === myId ? a : beamFrom(m.by)?.at.toArray() ?? a, m, m.k ?? 0, near);
      if (w.burst && !near) { const from = beamFrom(m.by); if (from) muzzles.other(from.at, m.b); }
      if (w.reach) return railShot(a, m.b, m.c, near ? 0.006 : 0.035, m.way);
      (w.burst ? tracer : w.grid ? volleyShot : w.pellets > 1 ? beam : w.wide ? sniperShot : railShot)(a, m.b, m.c, near ? 0.006 : 0.035, m.hit, m.a);
    },
    pulse(m) { pulse(m.by === myId ? me.p : m.p, m.c, m.r); if (m.by !== myId) { shotHeard('pulse', m.p); sfx.pulse(m.p); } },
    // what happens in a match mode, for everyone to hear of
    hill() { announce('Hill moved'); }, // King of the Hill's circle is somewhere else now
    relic(m) { if (m.what === 'take') sfx.speed(); tellEvent(relicNews(m, { me: myId, name: nameOf })); },
    flag: (m) => flags.news(m), // Capture the Flag (flag-voice.js): the announcer tells it, nothing large on the screen
    bomb(m) { // the Bomb mode (bomb.js)
      const tell = () => { if (signal.aborted) return; const n = bombNews(m, { mine: myId, side: people.get(myId)?.side, name: nameOf, attack: gm?.attack }); if (n.note) note(n.note); if (n.big) big(n.big, n.ms, !n.sub, n.sub); if (n.sound) sfx.speed(); n.lines?.forEach(voice.turn); };
      if (m.what !== 'round') tell(); else if (m.n === 1) setTimeout(tell, 700); // the later ones: round-break.js
    },
    territory(m) { territoryCalls(territoryLine(m, people.get(myId)?.side)); }, // a circle of Territories changed hands (territory-voice.js)
    advance(m) {
      const tell = () => { if (!signal.aborted) tellEvent(advanceNews(m, { side: people.get(myId)?.side, teams: TEAMS })); };
      if (m.what === 'taken') sfx.speed(); if (m.what !== 'half') tell(); else if (m.n === 1) setTimeout(tell, 700);
    },
    firefight(m) { const n = fireNews(m); if (n) inGame(() => { if (!over) tellEvent(n); }, n.wait); if (m.what === 'clear') sfx.speed(); }, // waves, nests, the vein and the team's lives (firefight-page.js)
    titan(m) { sfx.speed(); tellEvent(titanNews(m, { me: myId, name: nameOf })); },
    outbreak(m) { tellOutbreak(m, { me: myId, side: () => people.get(myId)?.side, name: nameOf, note, big, say: sayHere, next, after: inGame, counting: tally.counting }); tally.news(m, myId); }, // outbreak-voice.js, outbreak-countdown.js
    dash(m) { const w = S.WEAPONS[m.w]; if (m.by === myId || w?.kind !== 'dash') return; dashes.start(m.by, w, m.d, m.side, m.ms); sfx.dash(m.p); shotHeard(m.w, m.p); },
    cone(m) { const w = S.WEAPONS[m.w]; if (w?.angle) { beams.fire(m.by, w, m.d, m.k, hum); if (m.by !== myId) shotHeard(m.w, beamFrom(m.by)?.at.toArray()); } },
    hit(m) { // a headshot marks bigger, in gold, with a higher ring
      const now = performance.now(), mark = $('mark').style;
      if (m.h) { if (now - critAt > 40) sfx.crit(); critAt = hitAt = now; } else if (now - hitAt > 40) { hitAt = now; hitSound(m.f, now); }
      const crit = now - critAt < 40; mark.color = crit ? '#ffd21f' : ''; mark.fontSize = crit ? '72px' : ''; mark.opacity = 1;
    },
    beamed(m) { me.slowed = m.k * (sick() ? RUN : 1); slowEnd = performance.now() + m.ms; }, // caught in a Range Beam
    ouch(m) { if (m.from) hitsFrom.hit(m.from); const now = performance.now(); if (now - ouchAt > 40) { ouchAt = now; sfx.ouch(); } $('pain').style.opacity = 0.7; },
    item(m) {
      if (m.by !== myId) return;
      const gun = S.items[m.i]?.gun, power = S.items[m.i]?.power;
      if (power) {
        const p = S.POWERS[power], now = performance.now(), left = [jetEnd - now, boostEnd - now, 0, speedEnd - now];
        left[{ jetpack: 0, haste: 1, speed: 3 }[power]] = p.lasts; powered(left);
        if (power === 'jetpack') { me.fuel = 1; me.dry = false; }
        if (power === 'speed') sfx.speed(); else sfx.gun(); voice.aside(POWERS[power]);
        return big({ jetpack: `JETPACK · hold ${byPad() ? 'your jump button' : touching ? 'FLY' : 'Space'}`, haste: 'OVERDRIVE · reload twice as fast', speed: 'SPEED BOOST' }[power], 2000);
      }
      if (!gun) return sfx.item();
      const had = ammo[gun] > 0; ammo[gun] = (ammo[gun] || 0) + S.WEAPONS[gun].ammo; sfx.gun();
      if (!had) {
        const then = picks.got(gun, performance.now()), { name } = S.WEAPONS[gun]; lesson = { gun, since: 0 };
        if (then === 'now') { swap(gun); big(name, 1100); } else note(`Picked up: ${name}`);
        if (then === 'next') drawLesson(); // how to use another gun goes, and pickup-bar.js has the corner
      }
    },
    fell(m) { // a shot dropped a practice board
      burst([m.p[0], m.p[1] + (people.get(m.who)?.board?.h ?? 1) * 0.6, m.p[2]], 0xffc21f, 18, 6); if (m.by === myId) sfx.kill();
    },
    slain(m) { // a creature was killed: nobody's frag
      const high = CREATURES[people.get(m.who)?.beast]?.shot.tall ?? 1; beasts.die(m.who); if (people.get(m.who)) calls.play('die', people.get(m.who).beast, m.p); burst([m.p[0], m.p[1] + high / 2, m.p[2]], 0x8a2a4a, Math.min(40, 10 + high * 12), 4 + high * 2);
      const w = people.get(m.who); if (w) w.dead = true; if (m.by === myId) sfx.kill();
    },
    kill(m) {
      burst([m.p[0], m.p[1] + 1, m.p[2]], people.get(m.who)?.c ?? 0xffffff, 40, 9);
      const by = named(m.by), who = named(m.who), line = feedLine(m.w === 'BOMB' ? [who, ' was caught by the bomb'] : m.w === COLD ? [who, ' froze in the blizzard'] : m.w === SUNK ? [who, ' sank in the death bog'] : m.w === 'VOID' ? (m.by === m.who ? [who, ' drifted into space'] : [by, ' knocked ', who, ' into space']) : m.by === m.who ? [who, ' blew themselves up'] : [by, `  [${m.w}${m.h ? ' HEADSHOT' : ''}]  `, who]);
      $('feed').append(line); setTimeout(() => line.remove(), 6000);
      if (m.who === myId) { getOut(); alive = false; powered(); const d = deathNews(m, { me: myId, name: nameOf }); big(d.big, d.ms); if (d.line) voice.aside(d.line); }
      else if (m.by === myId) {
        sfx.kill(); const now = performance.now(); chain = chained(chain, now - lastKill); lastKill = now;
        const n = killNews({ n: m.n, chain, first: !bloodDrawn, head: m.h, who: nameOf(m.who) }); if (n?.line) announce(n.line); else if (n) big(n.text, n.ms);
      }
      if (STREAKS[m.n]) { // for everybody: in the feed always, and large where that takes no other text away. My own "Double kill" comes first
        const text = streakLine(nameOf(m.by), m.n), mine = m.by === myId, large = () => big(text, 2200, !mine); note(text); voice.streak(nameOf(m.by), m.n);
        if (mine && chain > 1) inGame(() => { if (!over && $('big').textContent === multiKill(chain)) large(); }, 1100); else if (mine || performance.now() > bigEnd) large();
      }
      if (m.by !== m.who) bloodDrawn = true;
    },
    over(m) { over = true; song.end(); voice.clear(); flags.clear(); won = m.fire ? ending(m.fire) : m.team === -1 ? DRAW : m.team !== undefined ? teamWins(m.team) : m.id === myId ? 'You win' : `${m.name} wins`; fireEnd = m.fire ?? null; big(won); if (m.fire) voice.tell(won, m.fire.won ? 'You win' : undefined); else voice.say(won, 'We have a winner'); $('big').style.opacity = 1; },
    voted(m) { note(`${m.n ? m.tied ? 'A tie, drawn by lot' : 'The vote' : 'Nobody voted, so once more'}: ${MODES[m.mode]?.name} on ${m.name}${KITS[m.kit] ? `, ${KITS[m.kit].name}` : ''}`); },
    voting() { note(pending = 'The vote decides the next match.'); $('choice').textContent = pending; },
    start(m) { poll.done(); song.start(); vt = null; pending = ''; $('choice').textContent = '';
      for (const w of people.values()) w.hp = 0; // a new match sets health anew: not a hit
      over = false; fireEnd = null; bloodDrawn = false; lastKill = chain = 0; voice.clear(); clearFlying(); voice.again(); if (ac) { loadVoice(); voice.mode(mode); } tally.clock(null); rounds.clock(null); big(m.name || 'Fight'); voice.say(m.name, 'Fight'); if (teamsOn(mode)) greetTeam(m.name || 'Fight'); },
    bots(m) { showBots(m.n); note(m.n === 'auto' ? `${m.by} set the number of bots to automatic` : m.n ? `${m.by} set the number of bots to ${m.n}` : `${m.by} turned the bots off`); },
    driving(m) { showDriving(m.on); note(`${m.by} turned the vehicles ${m.on ? 'on' : 'off'}`); },
    assist(m) { showAssist(m.n); note(m.n ? `${m.by} set projectile assist to ${m.n}, for everyone` : `${m.by} turned projectile assist off`); },
    mode(m) {
      if (m.kept) return note(`${m.by} kept the mode, ${MODES[m.id].name}`);
      note(`${m.by} chose ${MODES[m.id].name}. A new match starts ${m.ms ? `in ${Math.ceil(m.ms / 1000)} seconds` : 'now'}.`);
      if (m.ms && !over) big(`Next: ${MODES[m.id].name}`, m.ms);
    },
    kit(m) {
      if (m.kept) return note(`${m.by} kept the weapons, ${KITS[m.id].name}`);
      note(`${m.by} chose ${m.id === 'normal' ? 'the normal weapons' : KITS[m.id].name}. A new match starts ${m.ms ? `in ${Math.ceil(m.ms / 1000)} seconds` : 'now'}.`);
      if (m.ms && !over) big(`Next: ${m.id === 'normal' ? 'normal weapons' : KITS[m.id].name}`, m.ms);
    },
    // player speed, size, jump or the rocket's blast: the same level goes on, with other numbers in it (dials.js)
    dials(m) {
      dials.show(m.set); keep.level = { ...withChanges(keep.level, m), dials: m.set }; levelText = plain(keep.level); S.setLevel(keep.level);
      if (m.belts && m.which.includes('speed')) buildWorld(); // the light on them runs at their speed
      manual.refresh(); for (const k of m.which) note(DIALS[k].words ? `${m.by}, for everyone: ${DIALS[k].name}, ${says(k, m.set[k])}` : `${m.by} set ${DIALS[k].name.toLowerCase()} to ${says(k, m.set[k])}, for everyone`);
    },
    skill(m) { showSkill(m.id); note(`${m.by} set the bots to ${$('set-bots').selectedOptions[0].text}`); },
    chat(m) {
      lines = [...lines, { name: m.name, c: m.c, text: m.text, at: Date.now() }].slice(-8); drawChat();
      setTimeout(() => { if (!signal.aborted) drawChat(); }, LINE_LIFE + 50);
    },
    slow() { note('Not sent: wait a few seconds between messages'); },
    // someone chose another level while people are fighting
    next(m) {
      pending = m.id ? `${m.by} chose ${m.name}. A new match starts there in ${Math.ceil(m.ms / 1000)} seconds.` : `${m.by} kept ${m.name}.`;
      $('choice').textContent = pending; if (!over) big(m.id ? `Next: ${m.name}` : `Staying on ${m.name}`, m.ms || 2000);
    },
  };

  // ---------- input ----------
  const keys = was.keys || {}; let { firing = false, weapon = Object.keys(S.WEAPONS)[0], ready = 0, reloadStart = 0, kick = 0, charging = null } = was; // charging: a gun held to charge, as chargeUp in shared.js has it; the server times its own
  // the jetpack and overdrive: when mine run out, by this page's clock
  let { jetEnd = 0, boostEnd = 0, speedEnd = 0, slowEnd = 0, puffed = 0 } = was; // slowEnd: until when a Range Beam slows me
  function powered([jet = 0, boost = 0, , speed = 0] = []) {
    const now = performance.now();
    jetEnd = jet > 0 ? now + jet : 0; boostEnd = boost > 0 ? now + boost : 0; speedEnd = speed > 0 ? now + speed : 0;
    me.jet = jet > 0; me.haste = boost > 0; me.swift = speed > 0; if (!me.jet) me.thrust = false;
  }
  const coolFor = was.coolFor || {}; // how long each of those cooldowns is, for the bar
  const cool = was.cool || {}; // when each gun that cools on its own is ready again
  let { zooming = 0, zoom = 1 } = was; // the zoom level, 0 for none (for the sniper, looking through its scope); how many times closer things look now
  let { unzoomed = -1e9 } = was; // when a held zoom was last let go
  let { padScope = false } = was; // it is the controller's zoom button that holds the scope open
  const plain = (l) => JSON.stringify({ ...l, skill: undefined, bots: undefined, assist: undefined, driving: undefined, mode: undefined, kit: undefined, dials: undefined, host: undefined }); // the bot settings come with the level but do not change the map
  let levelText = plain(keep.level);
  if (alive) me.p = S.unstick(me.p, S.tall(me));
  // Playing means holding the mouse, or on a touch screen having pressed Fight, or having started from a controller.
  let { touching = false, byTouch = matchMedia('(pointer: coarse)').matches } = was;
  let { loose = false } = was; // resumed with Esc: playing, though the browser has not given the mouse back yet
  let { onPad = false } = was;
  let { wide = false } = was; // full screen was asked for with the menu's button; Fight and Resume go back to it
  let picking = false; // the menu of a box in the level is open (chooser.js); the server has you paused meanwhile
  const locked = () => !picking && (touching || loose || onPad || document.pointerLockElement === renderer.domElement);
  let sens = 0.0022 * saved('mouse', 1);

  // ---------- menu ----------
  // The tutorial's steps (course.js), on a level that has some
  const lessons = course({ steps: keep.level.steps, store: local, tell, was: was.course, touch: () => touching, sound: (what) => (what === 'step' ? sfx.speed : sfx.item)(), gun: (k) => { if (usable(k)) swap(k); } });
  const used = lastUsed(was.used ?? (onPad ? 'pad' : byTouch ? 'touch' : 'keys'), signal), stepText = stepLine();
  const words = controlWords(() => ({ by: used.by === 'touch' && !(touching && overlay) ? (byPad() ? 'pad' : 'keys') : used.by, toggles: crouchToggles(), sides, label: hand.label, stick: hand.stick }));
  const HOW = { keys: 'N skips it', pad: 'skip it from the menu', touch: '' };
  function teach(now) { // once a frame
    if (!lessons.on) return stepText(null);
    const here = joined && locked() && !watching && !over; if (hand.f || hand.s || hand.x || hand.y || hand.fire || hand.jump || hand.crouch) used.saw('pad');
    if (here && alive) lessons.frame(now, { p: me.p, yaw, on: boardOn() });
    for (const [id, what] of lessons.lights()) targets.tell(id, what);
    stepText(here ? lessons.line() : null, words, { skip: () => lessons.skip(), how: HOW[used.by] }, now);
  }
  let { tab = 'levels', wish = null, pending = '' } = was, keepId = keep.level.id; // wish: a level chosen before joining
  const wishFor = (m) => { wish = !m || m.id === keep.level.id ? null : m.id; pending = wish ? `Fight starts a new match on ${m.name}.` : ''; };
  if (wish && !keep.level.menu?.some((m) => m.id === wish)) wishFor(levelOf(keep.level.menu ?? [], wish)); // it was taken out of the game in the meantime (gone-levels.js)
  function openTab(to) {
    tab = to;
    for (const b of document.querySelectorAll('#menu [data-tab]')) b.toggleAttribute('aria-current', b.dataset.tab === to);
    for (const p of document.querySelectorAll('#menu [data-page]')) p.hidden = p.dataset.page !== to;
  }
  for (const b of document.querySelectorAll('#menu [data-tab]')) b.onclick = () => { openTab(b.dataset.tab); if (b.dataset.tab === 'levels') freshen(); };
  openTab(tab);
  // Before joining nothing tells this page that the level has changed, so ask.
  function freshen() { if (!keep.connected()) fetch(`/boot?room=${keep.room || ''}`).then((r) => r.json()).then((b) => { if (!signal.aborted && !keep.connected()) { keep.level = b.level; on.level(b, true); } }).catch(() => {}); }
  function drawPlan(m, canvas) {
    canvas.width = 520; canvas.height = 192; const g = canvas.getContext('2d');
    const e = m.relief, lo = e ? [e.x, e.z] : [0, 1].map((i) => Math.min(...m.plan.map((q) => q[i]))), hi = e ? [e.x + (e.w - 1) * e.step, e.z + (e.d - 1) * e.step] : [2, 3].map((i) => Math.max(...m.plan.map((q) => q[i]))), k = Math.min(500 / (hi[0] - lo[0]), 180 / (hi[1] - lo[1]));
    g.translate(260, 96); g.scale(k, k); g.translate(-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2);
    if (m.relief) { // sloped ground: brighter the higher, with the sides that face the light brighter still
      const { x, z, step, w, d, h, c } = m.relief, base = new THREE.Color(c ?? 0x9a8a78);
      for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
        const y = h[j * w + i], side = (h[j * w + Math.max(0, i - 1)] - y + h[Math.max(0, j - 1) * w + i] - y) * -0.03;
        g.fillStyle = `#${base.clone().multiplyScalar(Math.max(0.12, Math.min(1.5, 0.3 + y * 0.045 + side))).getHexString()}`; g.fillRect(x + (i - 0.5) * step, z + (j - 0.5) * step, step + 0.3, step + 0.3);
      }
    }
    for (const [x0, z0, x1, z1, top, colour] of m.plan) {
      g.fillStyle = `#${new THREE.Color(colour).multiplyScalar(Math.min(1, 0.3 + top * (top < 0 ? 0.035 : 0.08))).getHexString()}`; g.fillRect(x0, z0, x1 - x0, z1 - z0);
    }
  }
  // One card for each level: a picture of it, or without one a plan of it from above. Higher floors are brighter.
  function drawLevels(l) {
    document.body.classList.toggle('steps', !!l.tutorial); document.querySelector('#menu [data-tab=levels]').textContent = l.tutorial ? 'Steps' : 'Levels';
    if (l.tutorial) { stepList($('levels'), lessons.list(), (id, e) => { lessons.choose(id); if (e.isTrusted) fight(); else padOn(); }); $('choice').textContent = l.steps ? 'Choose a step to play it.' : ''; return; }
    const chosen = wish || l.id;
    $('levels').replaceChildren(...(l.menu || []).map((m) => {
      const b = document.createElement('button'), c = document.createElement('canvas'), about = document.createElement('small'), tag = document.createElement('i');
      b.type = 'button'; b.dataset.level = m.id; b.setAttribute('aria-pressed', m.id === chosen);
      let top = c; if (m.card) { top = new Image(); top.alt = ''; top.src = `/assets/${m.card}`; } else drawPlan(m, c);
      about.textContent = m.about; tag.textContent = m.id === l.id ? 'Playing now' : m.id === wish ? 'Chosen' : '';
      b.append(top, tag, m.name, ...testMark(m), about);
      b.onclick = () => {
        if (keep.connected() && joined) { tell({ t: 'choose', id: m.id }); return; }
        wishFor(m); drawLevels(l);
        $('levels').querySelector(`[data-level="${m.id}"]`)?.focus();
      };
      return b;
    }));
    $('choice').textContent = pending;
  }
  drawLevels(keep.level);
  // A private room is just a link with a code in it; the server makes the room when someone opens it. keep.enter goes there without
  // loading the page again, which would end full screen. A page opened before main.js had it still loads the address.
  const enter = (to) => { if (keep.enter) keep.enter(to); else location.href = pathOf(to); };
  if (roomIn(location.pathname) && keep.room && !isTutorial(keep.room)) { // nobody is invited to a tutorial
    $('room-code').textContent = inCapitals(keep.room); $('room-code').classList.toggle('short', isShort(keep.room)); $('room-link').value = `${location.origin}${pathOf(keep.room)}`;
    $('private').hidden = false; $('make-room').hidden = true;
    $('copy-link').onclick = () => navigator.clipboard.writeText($('room-link').value).then(() => { $('copy-link').textContent = 'Copied'; }, () => $('room-link').select());
    $('private').querySelector('a').onclick = (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); enter(null); };
  }
  roomMenu($, enter, roomIn(location.pathname));
  const tutorial = tutorialMenu($, { enter, keep, release: () => stopPlaying() });
  firefightMenu($, { enter, keep }); // dev only: a room on the firefight's test level (firefight-room.js)
  // Bot difficulty belongs to the arena, not to this browser. Chosen before joining, it is sent on joining.
  let { skill = keep.level.skill || 'normal', skillWish = null } = was;
  function showSkill(id) { if (id) skill = id; $('set-bots').value = skillWish || skill; }
  $('set-bots').onchange = (e) => {
    if (keep.connected() && joined) { tell({ t: 'skill', id: e.target.value }); return; }
    skillWish = e.target.value === skill ? null : e.target.value;
  };
  showSkill();
  // So does the number of bots: 'auto', or how many. In a team mode there may be one or two more, so that both teams are the same size (teams.js).
  let { bots = keep.level.bots ?? 'auto', botsWish = null } = was;
  function showBots(n) { if (n !== undefined) bots = n; $('set-count').value = botsWish ?? bots; }
  $('set-count').onchange = (e) => {
    const n = e.target.value === 'auto' ? 'auto' : +e.target.value;
    if (keep.connected() && joined) { tell({ t: 'bots', n }); return; }
    botsWish = n === bots ? null : n;
  };
  showBots();
  // And projectile assist, 0 to 10: the server makes bodies bigger for people's shots (sim.js). Nothing about it is kept in this browser.
  let { assist = keep.level.assist ?? 0, assistWish = null } = was;
  function showAssist(n) { if (n !== undefined) assist = n; const e = $('set-assist'); e.value = assistWish ?? assist; e.nextElementSibling.textContent = e.value; }
  $('set-assist').oninput = (e) => { e.target.nextElementSibling.textContent = e.target.value; };
  $('set-assist').onchange = (e) => {
    const n = +e.target.value;
    if (keep.connected() && joined) { tell({ t: 'assist', n }); return; }
    assistWish = n === assist ? null : n;
  };
  showAssist();
  // And whether there are vehicles, on the levels that have them.
  let { driving = keep.level.driving ?? false, drivingWish = null } = was;
  function showDriving(on) { if (on !== undefined) driving = on; $('set-driving').checked = drivingWish ?? driving; }
  $('set-driving').onchange = (e) => {
    const on = e.target.checked;
    if (keep.connected() && joined) { tell({ t: 'driving', on }); return; }
    drivingWish = on === driving ? null : on;
  };
  showDriving();
  // And the match mode: a new one starts a new match for everyone (sim.js).
  let { mode = keep.level.mode || 'deathmatch', modeWish = null, score = null, gm = null } = was; // score: of the two teams; gm: how the match mode stands (objective.js)
  let { vt = null, won = '' } = was; // vt: the vote on the next match, while it is open (vote.js); won: who won the last one
  function showMode(id) { if (id) mode = id; offer($('set-mode'), plays('firefight', keep.level)); if (mode === 'bomb') loadBomb(); voice.mode(mode); $('set-mode').value = modeWish || mode; $('modeline').textContent = MODES[$('set-mode').value]?.about ?? ''; }
  $('set-mode').onchange = (e) => {
    const id = e.target.value; $('modeline').textContent = MODES[id].about;
    if (keep.connected() && joined) { tell({ t: 'mode', id }); return; }
    modeWish = id === mode ? null : id;
  };
  showMode();
  // And the weapons, which go with any mode (kits.js); a change starts a new match too.
  let { kit = keep.level.kit || 'normal', kitWish = null } = was;
  if (!$('set-kit').options.length) $('set-kit').append(...Object.entries(KITS).map(([id, k]) => new Option(k.name, id)));
  function showKit(id) { if (id) kit = id; $('set-kit').value = kitWish || kit; $('kitline').textContent = KITS[$('set-kit').value]?.about ?? ''; }
  $('set-kit').onchange = (e) => {
    const id = e.target.value; $('kitline').textContent = KITS[id].about;
    if (keep.connected() && joined) { tell({ t: 'kit', id }); return; }
    kitWish = id === kit ? null : id;
  };
  showKit();
  // And the dials: player speed, size and jump, and the rocket's blast. They hold at once, and the match goes on.
  const dials = dialMenu($('room-settings'), { now: keep.level.dials, wish: was.dialWish, send: (set) => tell({ t: 'dials', set }), ready: () => keep.connected() && joined });
  // All of these are the host's to change; everyone else sees them greyed out. The roster says who that is. Before
  // joining they are open only if nobody is in the arena, as whoever is first in becomes the host.
  let { hostId = 0, hostName = keep.level.host || '' } = was;
  function showHost() {
    const fixed = keep.level.tutorial, mine = !fixed && (joined && hostId ? hostId === myId : !hostName);
    for (const id of ['set-count', 'set-bots', 'set-assist', 'set-driving', 'set-mode', 'set-kit']) if ($(id).disabled === mine) $(id).disabled = !mine;
    dials.enable(mine);
    const text = fixed ? 'The tutorial has fixed room settings.' : joined && hostId === myId ? 'You are the host: you set these for everyone in the room, bots too.' : hostName ? `Host: ${hostName}. Only the host can change these.` : 'The first player in is the host, and sets these for everyone in the room.';
    if ($('hostline').textContent !== text) $('hostline').textContent = text;
  }
  function roster(m) {
    if (!m.set) return;
    if (m.set.skill !== skill) showSkill(m.set.skill);
    if (m.set.bots !== bots) showBots(m.set.bots);
    if (m.set.assist !== assist) showAssist(m.set.assist);
    if (m.set.driving !== driving) showDriving(m.set.driving);
    if (m.set.mode !== mode) showMode(m.set.mode);
    if (m.set.kit !== kit) showKit(m.set.kit);
    dials.show(m.set.dials);
    const before = hostId; hostId = m.host; hostName = m.ps.find((p) => p.id === hostId)?.name ?? '';
    if (joined && before && hostId && before !== hostId) note(hostId === myId ? 'You are now the host' : `${hostName} is now the host`);
    showHost();
  }
  showHost();
  const store = (k, v) => local.setItem(`arena-${k}`, v);
  // Crouch by holding the key, or press once to go down and again to stand. Until chosen: hold on a keyboard, toggle on a phone.
  let crouchBy = local.getItem('arena-crouch');
  const crouchToggles = () => (crouchBy ?? (byTouch ? 'toggle' : 'hold')) === 'toggle';
  const crouching = () => !!(crouchToggles() ? keys.low : keys.ShiftLeft || keys.ShiftRight || keys.KeyC); // keys.low: toggled down
  // Every life starts standing: the toggle is cleared, and a crouch still held counts again once it is let go.
  let stale = false;
  function standUp() { keys.low = false; stale = true; $('touch').querySelector('[data-do=crouch]').setAttribute('aria-pressed', false); }
  // The scope likewise: shown while the button is held, or opened by one press and closed by the next.
  let scopeBy = local.getItem('arena-scope');
  const scopeToggles = () => (scopeBy ?? (byTouch ? 'toggle' : 'hold')) === 'toggle';
  const canScope = () => alive && !over && !wheel && !!S.WEAPONS[weapon]?.zoom && locked(); // a gun with `zoom`
  // A gun with `closer` has a second level: a toggle goes 1, 2, closed; a hold gets it when pressed again soon after letting go.
  function scopeKey(down) { // the right button, the controller's zoom button or SCOPE on a touch screen
    const now = performance.now(), levels = S.WEAPONS[weapon]?.closer ? 2 : 1;
    if (!canScope()) zooming = 0;
    else if (scopeToggles()) { if (down) zooming = (zooming + 1) % (levels + 1); }
    else if (down) zooming = now - unzoomed < 350 ? levels : 1;
    else { if (zooming) unzoomed = now; zooming = 0; }
  }
  // Walking over a gun always takes it. This is whether and when it also comes into your hands. (arena-pickup: this setting's first form)
  const picks = pickupChoice(chosen(local.getItem('arena-switch') ?? local.getItem('arena-pickup')));
  // The buttons and joystick on a touch screen. Turned off for playing with a controller, only the pause button stays.
  let overlay = local.getItem('arena-overlay') !== '0';
  const sides = touchSides(local); // which half is the joystick
  const tips = indexFingers(local, sides, { off: () => !overlay, signal }); // the layout for thumbs and index fingers
  const byPad = () => onPad || (touching && !overlay); // the hints name controller buttons
  const pickBar = pickupBar($('pick'));
  const gunButton = () => (byPad() ? `press ${hand.label('gun') || 'your change-gun button'}` : touching ? 'tap GUN' : 'press Q');
  const scopeHint = () => {
    const hold = !scopeToggles();
    if (byPad()) return hold ? 'Hold zoom for the scope; let go and quickly hold again to zoom closer.' : 'Press zoom for the scope, again to zoom closer, again to close it.';
    if (touching) return hold ? 'Hold SCOPE to look through it; let go and quickly hold again to zoom closer.' : 'Tap SCOPE for the scope, again to zoom closer, again to close it.';
    return hold ? 'Hold right-click for the scope; let go and quickly hold again to zoom closer.' : 'Right-click for the scope, again to zoom closer, again to close it.';
  };
  function showSettings() {
    $('set-mouse').value = sens / 0.0022; $('set-mouse').nextElementSibling.textContent = (sens / 0.0022).toFixed(2);
    $('set-volume').value = volume; $('set-volume').nextElementSibling.textContent = volume;
    $('set-sound').checked = !muted; $('set-glow').checked = light ? glowing : bloom.enabled; $('set-shadows').checked = shadowsWanted();
    $('set-performance').checked = light; $('set-glow').disabled = $('set-shadows').disabled = light;
    $('set-crouch').value = crouchToggles() ? 'toggle' : 'hold';
    $('set-scope').value = scopeToggles() ? 'toggle' : 'hold';
    $('set-switch').value = picks.choice; $('set-camera').value = camBy; $('touch').querySelector('[data-do=view]').setAttribute('aria-pressed', camBy === 'third');
    $('set-fire').value = fires.way; $('set-overlay').checked = overlay; $('set-joystick').value = sides.stick; $('touch').classList.toggle('bare', !overlay);
    tips.show(); $('set-fingers').value = tips.chosen ? 'index' : 'thumbs'; for (const e of document.querySelectorAll('.index-row')) e.hidden = !tips.chosen || (e.id === 'ipad-note' && !isIpad()); $('ipad-note').textContent = IPAD;
    for (const [id, v] of [['set-index-size', tips.size], ['set-index-height', tips.height]]) { $(id).value = v; $(id).nextElementSibling.textContent = `${v}%`; }
  }
  $('set-mouse').oninput = (e) => { sens = 0.0022 * e.target.value; store('mouse', e.target.value); showSettings(); };
  $('set-volume').oninput = (e) => { volume = +e.target.value; store('volume', volume); turnUp(); showSettings(); };
  $('set-crouch').onchange = (e) => { crouchBy = e.target.value; store('crouch', crouchBy); showSettings(); };
  $('set-scope').onchange = (e) => { scopeBy = e.target.value; store('scope', scopeBy); showSettings(); };
  // The view, from Settings, V, the camera button or a controller's SWITCH VIEW. The camera starts at the eye and draws back from there.
  function setCamera(to) { camBy = to; room = 0; store('camera', camBy); showSettings(); }
  function otherCamera() {
    if (watching) return;
    setCamera(camBy === 'third' ? 'first' : 'third');
    if (locked() && alive && (wheel || zooming)) big(`${wheel ? 'On foot: ' : ''}${camBy === 'third' ? 'Third' : 'First'} person`, 1100); // a driver, and whoever zooms, sees no change yet
  }
  $('set-camera').onchange = (e) => setCamera(e.target.value);
  $('set-switch').onchange = (e) => { picks.choice = e.target.value; store('switch', keptAs(picks.choice)); showSettings(); };
  $('set-joystick').onchange = (e) => { sides.set(e.target.value); showSettings(); };
  $('set-fingers').onchange = (e) => { tips.choose(e.target.value === 'index'); showSettings(); };
  $('set-index-size').oninput = (e) => { tips.size = e.target.value; showSettings(); }; $('set-index-height').oninput = (e) => { tips.height = e.target.value; showSettings(); };
  $('set-fire').onchange = (e) => { fires.set(e.target.value); showSettings(); };
  $('set-overlay').onchange = (e) => { overlay = e.target.checked; store('overlay', +overlay); showSettings(); };
  $('set-volume').onchange = () => { startAudio(); sfx.item(); };
  const setMuted = (x) => { muted = x; store('muted', +x); if (x) hush(); showSettings(); };
  const noEffects = () => { if (light) big('Performance mode is on: no effects', 1400); return light; }; // B and G
  const setGlow = (x) => { if (noEffects()) return; bloom.enabled = x; store('glow', +x); showSettings(); };
  $('set-performance').onchange = (e) => { perf.choose(e.target.checked); if (keep.restart) keep.restart(); else location.reload(); }; // the page was opened before there was a restart
  $('set-sound').onchange = (e) => setMuted(!e.target.checked); $('set-glow').onchange = (e) => setGlow(e.target.checked); $('set-shadows').onchange = (e) => setShadows(e.target.checked);
  const showGraphics = gfx.rows(document.querySelector('[data-graphics]'), setGraphics);
  showSettings();
  $('name').value ||= local.getItem('arena-name') || '';
  $('menu').onsubmit = (e) => { e.preventDefault(); if (tutorial.away) tutorial.others(); else fight(); };
  function fight() {
    if (byTouch && overlay && fires.unasked && !keep.level.tutorial) fires.ask(() => { showSettings(); begin(); }); else begin(); // asked once, before the first match on a touch screen. The tutorial is none
  }
  function begin() {
    startAudio(); local.setItem('arena-name', $('name').value);
    if (!keep.connected()) keep.connect($('name').value);
    if (byTouch || !renderer.domElement.requestPointerLock) touchOn(); else grab(); // some tablets cannot capture a mouse
  }
  // some browsers refuse a new lock for a second after Esc; the menu stays up, so just click again
  function grab() { hold(); if (wide) widen().then((ok) => { if (ok && !signal.aborted && locked()) hold(); }); }
  function hold() { if (document.pointerLockElement !== renderer.domElement) try { renderer.domElement.requestPointerLock()?.catch?.(() => {}); } catch { /* same */ } }
  // Full screen on a computer. Browsers make Esc leave it as well as let go of the mouse, so a pause shows the
  // window again, and the next Fight or Resume goes back. Only a click or a key may ask: a controller may not.
  async function widen() {
    if (document.fullscreenElement) return true;
    try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); return true; } catch { return false; }
  }
  // A controller's press on the button is refused, so it waits for the next click or key, which may ask.
  let due = false;
  const showWide = () => { $('wide').hidden = byTouch || !document.fullscreenEnabled; $('wide').textContent = document.fullscreenElement ? 'Leave full screen' : due ? 'Now click or press a key' : 'Full screen'; };
  const nowWide = (e) => { if (due && e.isTrusted && e.code !== 'Escape' && e.target !== $('wide') && e.target !== $('go')) widen(); }; // those two ask for themselves
  for (const k of ['click', 'keydown']) document.addEventListener(k, nowWide, { signal, capture: true });
  $('wide').onclick = async () => {
    if (document.fullscreenElement) { wide = false; document.exitFullscreen().catch(() => {}); return; }
    wide = true; due = !await widen(); showWide();
  };
  // Shortcut extensions such as Vimium swallow single letters unless a text box has
  // focus, so an invisible one is focused while playing. inputMode 'none' keeps the on-screen keyboard of a
  // handheld or tablet shut, and a controller on its own needs no text box at all.
  const typing = document.createElement('input');
  Object.assign(typing, { autocomplete: 'off', inputMode: 'none', tabIndex: -1 }); typing.setAttribute('aria-hidden', 'true');
  typing.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;border:0;padding:0;pointer-events:none';
  document.body.append(typing);
  const catchKeys = () => { if (loose || document.pointerLockElement) typing.focus({ preventScroll: true }); else document.activeElement?.blur(); };
  // Without the mouse you are paused: the server takes you out of the arena until you return.
  const tellPause = () => { if (joined && !watching) tell({ t: 'pause', on: !locked() }); };
  function showMenu() {
    showWide(); if (keep.level.tutorial && !locked()) drawLevels(keep.level); if (locked()) fires.shut(); // a controller's button started the match meanwhile
    if (locked() && !touching) { if (!chatting) catchKeys(); } else typing.blur();
    $('touch').style.display = touching && !picking ? 'block' : 'none'; document.body.classList.toggle('touch', byTouch);
    $('homehint').hidden = !(byTouch && !document.documentElement.requestFullscreen && !navigator.standalone); // iPhones
    $('menu').style.display = locked() || watching || picking ? 'none' : '';
    if (keep.connected() && !tutorial.away) { $('go').textContent = 'Resume'; $('paused').style.display = ''; }
    document.body.style.cursor = !picking && (loose || (onPad && !document.pointerLockElement)) ? 'none' : '';
  }
  // Esc in the menu resumes at once. Browsers do not let Esc itself capture the mouse, so until the next click
  // or key does, the free mouse aims; it is hidden, and aiming stops where it meets the edge of the screen.
  let freed = 0; // when the mouse was last let go: the Esc that opened the menu must not close it again
  function setLoose(x) { if (loose !== x) { loose = x; changed(); } }
  document.addEventListener('pointerlockchange', () => { freed = performance.now(); loose = false; }, { signal });
  // The big screen is its own page, so leaving it loads the normal one, which opens on the menu.
  if (watching) document.addEventListener('keydown', (e) => { if (e.code === 'Escape' && !e.repeat) location.replace(location.pathname); }, { signal });
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && onPad && !document.pointerLockElement && !e.repeat && e.target !== $('say')) { stopPlaying(); return; }
    if (watching || touching || (!loose && (!joined || !keep.connected())) || e.repeat || e.target === $('say')) return;
    if (e.code !== 'Escape') { if (loose) grab(); return; }
    if (e.timeStamp - freed < 250 || document.pointerLockElement) return;
    e.preventDefault(); document.activeElement?.blur(); setLoose(!loose); if (loose) { startAudio(); grab(); }
  }, { signal });
  document.addEventListener('mousedown', () => { if (loose) grab(); }, { signal });
  const pad = touchPad($('touch'), signal, {
    isStick: sides.isStick, byIndex: () => tips.on,
    aim(dx, dy) { if (lessons.hold === 'view') return; const k = sens * 2.5 / zoom; yaw -= dx * k; pitch = Math.max(-1.55, Math.min(1.55, pitch - dy * k)); },
    press(what, down) {
      if (what === 'jump') keys.Space = down && performance.now();
      if (what === 'crouch') { if (!crouchToggles()) keys.KeyC = down && performance.now(); else if (down) keys.low = !keys.low; }
      if (what === 'gun' && down) swap();
      if (what === 'ride' && down) askRide();
      if (what === 'view' && down) otherCamera();
      if (what === 'scope') scopeKey(down);
      if (what === 'pause' && !down) touchOff();
      if (what === 'chat' && !down) { if (chatting) closeChat(); else openChat(); }
      $('touch').querySelector('[data-do=crouch]').setAttribute('aria-pressed', crouching());
    },
  });
  const changed = () => {
    showMenu(); tellPause();
    if (!locked()) { closeChat(); unload(); delete me.dash; delete me.float; firing = false; zooming = 0; pad.clear(); for (const k in keys) keys[k] = false; $('touch').querySelector('[data-do=crouch]').setAttribute('aria-pressed', false); }
  };
  // The lists that boxes in a level open when shot, by the name in their `menu`.
  const menus = {
    jetpack: () => ({ title: 'Jetpack sound', about: 'Pick one to hear it. Your pick stays until you change it, in the Sandbox only.', options: JETS, current: jetPick(),
      pick(id) { local.setItem('arena-jet-sound', id); if (ac && !muted) jetAudio().hear(id); }, left() { jets?.hush(); } }),
    music: () => ({ title: 'Jukebox', about: `Pick a track. It plays for you alone, over and over, until this match ends. The next match starts with another one at random.${S.circles.length ? ' The circles behind the start play the same tracks.' : ''}`, word: 'Playing', stop: STOP, current: song.tune ?? STOP,
      groups: [{ options: [{ id: STOP, name: 'No music' }] }, ...MODELS.map((m) => ({ name: m.name, by: m.by, options: TRACKS.filter((t) => t.model === m.name) }))], pick: song.pick }),
  };
  let fromMenu = null;
  const choice = chooser($('chooser'), signal, () => {
    picking = false; spot = null; outline(false);
    if (fromMenu) { const e = spot = $(fromMenu); fromMenu = null; changed(); e.focus({ preventScroll: true }); return; } // back to where it was opened
    if (!touching && !onPad) { loose = true; grab(); } // as Esc in the menu does: playing, whether or not the browser gives the mouse at once
    changed();
  });
  // The vote between matches (vote.js). Whoever has paused sees the menu instead; TAB shows the scores.
  const poll = ballot($('ui'), signal, { send: (i) => { tell({ t: 'vote', i }); sfx.item(); }, level: (id) => keep.level.menu?.find((l) => l.id === id)?.name ?? id,
    paint(id, c) { const from = $('levels').querySelector(`[data-level="${id}"] :is(canvas, img)`), draw = () => { if (from?.naturalWidth !== 0) c.getContext('2d').drawImage(from, 0, 0, c.width, c.height); };
      if (from?.complete === false) from.addEventListener('load', draw, { once: true, signal }); else if (from) draw(); } });
  function drawVote() {
    const show = vt && over && joined && (watching || locked()) && !keys.Tab && !hand.scores;
    poll.frame(show ? vt : null, { me: myId, won, direct: touching, hint: watching ? 'Everyone who plays has a vote.' : byPad() ? 'Move with the stick, vote with A or Cross.' : touching ? 'Tap the match you want.' : 'Press its number, or point with the mouse and click. TAB shows the scores.' });
  }
  // from: the id of the button in the menu that opened it; without one it was a box in the level, and the game goes on afterwards.
  function openChoice(what, from = null) {
    if (!menus[what] || picking) return;
    fromMenu = from;
    const pad = onPad; picking = true; spot = null; choice.show(menus[what](), from ? 'Back to Settings' : undefined);
    if (document.pointerLockElement) document.exitPointerLock();
    onPad = pad; changed();
  }
  $('set-music').onclick = () => openChoice('music', 'set-music');
  showTune(); // a page that goes on from an earlier version is in its match already
  function touchOn() {
    touching = true; document.activeElement?.blur(); changed();
    // Full screen and sideways where the phone allows it; an iPhone does not, and plays in the page.
    try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); } catch { /* same */ }
  }
  // A controller needs no captured mouse. Start plays from the menu, as does A or Cross on Fight, and Start pauses.
  function padOn() {
    if (tutorial.away) return tutorial.others(true);
    startAudio(); used.saw('pad'); local.setItem('arena-name', $('name').value);
    if (!keep.connected()) keep.connect($('name').value);
    onPad = true; document.activeElement?.blur(); changed();
    setTimeout(() => { if (!signal.aborted && ac?.state === 'suspended') note('Click the page once to turn the sound on'); }, 800);
  }
  function stopPlaying() { onPad = touching = loose = false; if (document.pointerLockElement) document.exitPointerLock(); else changed(); }
  const hand = controller({
    press(what) {
      if (watching) return;
      if (picking) { if (what === 'pause' || what === 'back') choice.close(); else if (what === 'select') choose(); return; }
      if (what === 'pause' && locked()) stopPlaying();
      else if (what === 'pause' && !locked()) padOn();
      else if (what === 'select' && poll.open) poll.choose();
      else if (what === 'select') choose();
      else if (what === 'back') spot = null; // back to the top button
      else if (what === 'gun' && locked()) swap();
      else if (what === 'ride' && locked()) askRide();
      else if (what === 'view' && locked()) otherCamera();
      else if (what === 'zoom' && locked()) { scopeKey(true); padScope = !scopeToggles(); }
      else if (what === 'crouch' && locked() && crouchToggles()) keys.low = !keys.low;
    },
    menu: () => !locked() || poll.open,
    gone() { note('Controller disconnected'); if (byPad()) stopPlaying(); },
  });
  $('pad-learn').onclick = () => hand.learn();
  // The guide to the guns and power-ups. The arrow keys leaf through it, unless something is being typed or chosen.
  const manual = guide(document.querySelector('#menu [data-page=guide]'), { store: guns, at: was.guideAt, fire: () => (hand.name ? 'Press fire' : byTouch ? sides.tap : 'Left-click') });
  const reading = () => tab === 'guide' && !locked() && !watching;
  document.addEventListener('keydown', (e) => { if (reading() && !chatting && !/^(INPUT|SELECT)$/.test(e.target.tagName) && /^Arrow(Left|Right)$/.test(e.code)) { e.preventDefault(); manual.turn(e.code === 'ArrowLeft' ? -1 : 1); } }, { signal });
  function drawPad() {
    $('padhint').hidden = $('padview').hidden = !hand.name;
    $('pad-name').textContent = hand.prompt() || (!navigator.getGamepads ? 'This browser does not offer controllers on this address' : !hand.name ? 'None seen yet. Plug it in and press a button.' : hand.known ? hand.name : `${hand.name}. If the buttons are wrong, set them up.`);
    $('pad-learn').textContent = hand.prompt() ? 'Cancel' : 'Set up buttons'; $('pad-learn').disabled = !hand.name;
  }
  // In the menu the left stick or the D-pad moves an outline, Cross presses what it is on, and Circle goes back to
  // Fight. Left and right change a slider or a list: one push is one step, holding it goes faster. The name and the room code are left out, as typing needs a keyboard.
  let spot = null, held1 = '', again = 0, outlined = false; // the outlined control, the way being pushed, when it repeats
  const spots = () => [...$(picking ? 'chooser' : 'frame').querySelectorAll('button, a, select, input, summary')].filter((e) => !e.matches('#name, .join *') && !e.disabled && e.getClientRects().length);
  function here() {
    if (spot && !spot.isConnected) spot = spot.dataset.level ? $('levels').querySelector(`[data-level="${spot.dataset.level}"]`) : null; // the cards were redrawn
    if (!spot || !spot.getClientRects().length) spot = picking ? choice.here() : $('go');
    return spot;
  }
  function outline(on) {
    outlined = on; const e = on ? here() : null;
    for (const x of document.querySelectorAll('.picked')) if (x !== e) x.classList.remove('picked');
    e?.classList.add('picked');
  }
  const tells = (e, ...kinds) => { for (const k of kinds) e.dispatchEvent(new Event(k, { bubbles: true })); };
  function choose() {
    const e = here(); outline(true);
    if (e.id === 'go') padOn();
    else if (e.tagName === 'SELECT') { e.selectedIndex = (e.selectedIndex + 1) % e.options.length; tells(e, 'change'); }
    else if (e.type !== 'range') e.click();
  }
  function steer(way, fresh) {
    const e = here(), side = way === 'left' ? -1 : way === 'right' ? 1 : 0;
    if (!outlined) { outline(true); return; } // the first push only shows where you are
    if (side && e.tagName === 'SELECT') { const i = e.selectedIndex + side; if (e.options[i]) { e.selectedIndex = i; tells(e, 'change'); } return; }
    if (side && e.type === 'range') { const v = e.value, n = fresh ? 1 : Math.max(1, Math.round((e.max - e.min) / e.step / 20)); if (side > 0) e.stepUp(n); else e.stepDown(n); if (e.value !== v) tells(e, 'input', 'change'); return; }
    // the nearest control that way, where being out of line counts double
    const a = e.getBoundingClientRect(), tall = !side, sign = side || (way === 'down' ? 1 : -1);
    let best = null, least = Infinity;
    for (const x of spots()) {
      if (x === e) continue;
      const r = x.getBoundingClientRect(), [lo, hi, from, to] = tall ? [r.top, r.bottom, a.top, a.bottom] : [r.left, r.right, a.left, a.right];
      const gap = sign > 0 ? lo - to : from - hi; if (gap < -4) continue;
      const off = tall ? Math.max(0, r.left - a.right, a.left - r.right) : Math.max(0, r.top - a.bottom, a.top - r.bottom);
      const far = gap + off * 2 + (tall ? Math.abs(r.left - a.left) : Math.abs(r.top - a.top)) / 100;
      if (far < least) { least = far; best = x; }
    }
    if (!best && way === 'up' && !picking) best = $('go'); // above the top setting is the way out
    if (best) { spot = best; outline(true); best.scrollIntoView({ block: 'nearest' }); }
  }
  function menuPad(now) {
    const way = Math.max(Math.abs(hand.f), Math.abs(hand.s)) < 0.5 ? '' : Math.abs(hand.f) >= Math.abs(hand.s) ? (hand.f > 0 ? 'up' : 'down') : hand.s > 0 ? 'right' : 'left';
    const fresh = way !== held1; held1 = way;
    if (poll.open && way && (fresh || now > again)) { again = now + (fresh ? 400 : 200); poll.steer(way); }
    if (locked()) { outline(false); return; } // a stick still pushed when the menu opens is not a move
    if (way && (fresh || now > again)) { again = now + (fresh ? 400 : 130); steer(way, fresh); }
    if (outlined) outline(true);
  }
  const TURN = 3.4, TILT = 2.2; // radians a second with the stick pushed fully, at aim speed 1
  function readPad(dt) {
    if (watching) return;
    if (locked() && hand.prompt()) hand.learn(); // playing ends the button setup
    hand.poll(); menuPad(performance.now()); if (!locked() || lessons.hold === 'view') return;
    const k = dt * sens / 0.0022 / zoom, bend = Math.hypot(hand.x, hand.y); // gentle near the middle, for fine aim
    yaw -= hand.x * bend * TURN * k; pitch = Math.max(-1.55, Math.min(1.55, pitch + hand.y * bend * TILT * k));
  }
  // Sound needs a click or key first. A phone counts a finger lifting, not one going down, and an iPhone calls sound it has stopped 'interrupted'.
  for (const k of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(k, () => { if (ac && ac.state !== 'running') ac.resume().catch(() => {}); }, { signal, capture: true });
  addEventListener('pointerdown', () => { if (locked()) eyes.next(); }, { signal }); // out of a firefight: the next teammate's eyes
  addEventListener('pointerdown', () => { spot = null; outline(false); }, { signal }); // a finger or the mouse took over
  function touchOff() { if (touching) { touching = false; changed(); } }
  $('touch').querySelector('[data-do=crouch]').setAttribute('aria-pressed', crouching());
  showMenu(); tellPause(); drawChat(); if (draft !== null) openChat(draft); // still typing when a new version arrived
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) onPad = false; changed(); }, { signal });
  document.addEventListener('fullscreenchange', () => {
    due = false; showWide(); if (document.fullscreenElement) return;
    if (!locked() && performance.now() - freed > 500) wide = false; // left from the menu, so it is no longer wanted
    touchOff(); // the phone's back gesture
  }, { signal });
  addEventListener('pointerdown', (e) => { if (byTouch !== (e.pointerType === 'touch')) { byTouch = !byTouch; showMenu(); showSettings(); resize(); } }, { signal, capture: true });
  document.addEventListener('mousemove', (e) => {
    if (!locked() || (onPad && !document.pointerLockElement)) return;
    if (poll.open) return poll.move(e.movementX, e.movementY); if (lessons.hold === 'view') return;
    const fine = sens / zoom;
    yaw -= e.movementX * fine; pitch = Math.max(-1.55, Math.min(1.55, pitch - e.movementY * fine));
  }, { signal });
  document.addEventListener('mousedown', (e) => { if (chatting && !touching) e.preventDefault(); if (onPad && !document.pointerLockElement) { grab(); return; } if (poll.open && !touching && e.button === 0) return poll.choose(); if (locked() && e.button === 0) firing = true; if (locked() && e.button === 2) scopeKey(true); }, { signal }); // a shot does not end the typing
  document.addEventListener('mouseup', (e) => { if (e.button === 0) firing = false; if (e.button === 2) scopeKey(false); }, { signal });
  // Two fingers holding the scope open on a trackpad also scroll as they aim, and the scroll runs on after they lift. None of that changes gun.
  let drift = -1e9; // when a scroll was last ignored for that
  document.addEventListener('wheel', (e) => {
    if (zooming || e.buttons & 2 || e.timeStamp - drift < 250) drift = e.timeStamp; else if (locked() && swap()) drift = e.timeStamp; // the rest of a scroll that took a new gun does not take it away again
  }, { passive: true, signal });
  document.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  // switching away pauses at once, without waiting for the browser to give the mouse back
  const leave = () => { if (joined && !watching) tell({ t: 'pause', on: true }); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { leave(); if (onPad) stopPlaying(); touchOff(); setLoose(false); } }, { signal });
  addEventListener('blur', () => { leave(); if (onPad) stopPlaying(); touchOff(); setLoose(false); if (locked()) document.exitPointerLock(); firing = false; for (const k in keys) keys[k] = false; }, { signal });
  // guns without ammo are everyone's; the rest have to be found on the map
  const usable = (k) => sick() ? k === SICK_GUN : !!S.WEAPONS[k] && (!S.WEAPONS[k].ammo || ammo[k] > 0);
  const starter = () => (sick() ? SICK_GUN : Object.keys(S.WEAPONS).find(usable));
  function swap(to) { // without `to`: the change-gun button, the wheel too. Says whether that took a gun just picked up.
    if (sick()) to = SICK_GUN;
    const fresh = to ? null : picks.press(performance.now(), weapon, usable); if (fresh) { to = fresh; big(S.WEAPONS[to].name, 1100); }
    const all = Object.keys(S.WEAPONS).filter((k) => k === weapon || usable(k));
    const next = to || all[(all.indexOf(weapon) + 1) % all.length];
    if (next !== weapon) { unload(); zooming = 0; unzoomed = -1e9; } // the scope does not stay open through a change of gun
    weapon = next; return !!fresh;
  }
  swap(usable(weapon) ? weapon : starter());
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' && e.target !== typing) return;
    if (locked() || watching) e.preventDefault();
    if (poll.open && !watching && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && poll.key(e.code)) return;
    if (!e.repeat || !keys[e.code]) keys[e.code] = performance.now();
    if (e.repeat) return;
    if (locked() && crouchToggles() && ['ShiftLeft', 'ShiftRight', 'KeyC'].includes(e.code)) keys.low = !keys.low;
    if (locked() && (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'KeyT') && !e.ctrlKey && !e.metaKey && !e.altKey) return openChat();
    const pick = Object.keys(S.WEAPONS)[PICKS.findIndex(([code]) => code === e.code)]; if (pick) { if (usable(pick)) swap(pick); else if (!sick()) big(`Find the ${S.WEAPONS[pick].name} on the map`, 1200); } if (e.code === 'KeyQ') swap(); if (e.code === 'KeyE') askRide();
    if (e.code === 'KeyN' && locked() && !e.ctrlKey && !e.metaKey && !e.altKey) lessons.skip();
    if (e.code === 'KeyB') setGlow(!bloom.enabled); if (e.code === 'KeyM') setMuted(!muted);
    if (e.code === 'KeyV' && !e.ctrlKey && !e.metaKey && !e.altKey) otherCamera();
    if (e.code === 'KeyG' && !e.ctrlKey && !e.metaKey && !e.altKey) setGraphics('all', !gfx.allOn());
  }, { signal });
  document.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    // macOS never reports keys released while Cmd is down
    if (e.key === 'Meta') for (const k in keys) if (k !== 'low') keys[k] = false;
  }, { signal });
  const PICKS = [...[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => [`Digit${n}`, n]), ['Minus', 'The minus key'], ['Equal', 'The equals key']]; // the key for each gun, in order
  // The most recently pressed direction wins, so a key that seems stuck cannot cancel its opposite.
  const held = (...codes) => Math.max(...codes.map((c) => +keys[c] || 0));
  const axis = (a, b) => Math.sign(a - b);

  const report = () => tell(wheel ? { t: 'd', e: epoch, p: wheel.p, v: wheel.v, h: wheel.yaw, yaw, pitch, b: +!!wheel.boosting } : { t: 'm', e: epoch, p: me.p, v: me.v, yaw, pitch, c: +!!me.low, j: +!!me.thrust, w: weapon, ...(me.dash && { q: 1 }) });
  // Puts a charge away unfired: dying, changing gun and the menu all do. It costs no shot.
  function unload() { if (charging) { charging = null; tell({ t: 'charge' }); } }
  function shoot() {
    const now = performance.now(), pressed = firing || (touching && pad.firing(now)) || hand.fire || autoFires(now);
    if (wheel) { if (pressed && alive && !over) { pad.fired(); shootCar(now); } return; }
    if (charging ? pressed : !pressed) return; // a gun being charged fires when it is let go
    if (!alive || over || now < ready) return;
    pad.fired();
    if (!usable(weapon)) swap(starter());
    if (now < (cool[weapon] ?? 0)) return; // a gun with `swap` cools on its own, whatever else was fired since
    const w = S.WEAPONS[weapon]; const k = me.haste ? 0.5 : 1; // overdrive halves every wait
    if (ride && w.kind === 'dash') return; // not out of a seat
    if (w.charge && !charging) { charging = { w: weapon, k: 0, at: now }; report(); return tell({ t: 'charge', w: weapon }); }
    const power = charging ? S.chargeUp(w, charging, now, k).k : 0; charging = null;
    if (w.burst) { // drained: nothing until the bar is full
      if (S.charge(w, bars[weapon], now, k).dry) return;
      bars[weapon] = S.drain(w, bars[weapon], now, k); if (bars[weapon].dry) sfx.empty();
    }
    finger.fired(w); ready = now + (w.swap ?? w.reload) * k; reloadStart = now; kick = w.swap ? 2.5 : w.burst ? 0.35 : w.charge ? 0.6 + 2.2 * power : w.kind === 'dash' ? 0 : 1;
    if (w.swap) { coolFor[weapon] = w.reload * k; cool[weapon] = now + coolFor[weapon]; }
    if (w.spray) volley[weapon] = S.wander(w, volley[weapon], now, k);
    report();
    const { o, d } = aimed();
    tell({ t: 'fire', w: weapon, d, seen: serverNow() - DELAY });
    if (w.kind === 'cone') beams.fire(myId, w, d, undefined, hum); else sfx.shot(w, undefined, power);
    if (w.burst && w.kind === 'beam' && !third()) muzzles.mine();
    if (w.kind === 'dash') { S.dash(me, w, d); const [x, , z] = me.dash.d, l = Math.hypot(x, z); dashes.start(myId, w, me.dash.d, l > 0.01 ? [-z / l, 0, x / l] : [Math.cos(yaw), 0, -Math.sin(yaw)]); }
    if (w.ammo && !w.burst && !sick() && --ammo[weapon] <= 0) swap(starter()); // empty: back to a gun that never runs out
    const box = S.switches.length && struck(S, o, d); if (box) openChoice(box.menu);
  }

  // ---------- screen text ----------
  let bigEnd = 0;
  function big(text, ms = 2200, look = false, sub = '') { // look: true for small, 'count' for a number that lands; sub: written under it
    const e = $('big'); e.textContent = text; e.dataset.sub = sub; e.classList.toggle('small', look === true); e.classList.toggle('count', look === 'count'); e.style.opacity = text ? 1 : 0; bigEnd = performance.now() + ms;
    if (look === 'count' && !matchMedia('(prefers-reduced-motion: reduce)').matches) e.animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 180, easing: 'ease-out' });
  }
  // How to use a gun just picked up: bottom right, for 8 s from when that gun is first in hand.
  function drawLesson() {
    if (lesson && (!usable(lesson.gun) || (lesson.since && performance.now() - lesson.since > 8000))) lesson = null;
    const show = lesson && alive && !over && !wheel && lesson.gun === weapon, w = S.WEAPONS[weapon];
    $('how').style.display = show ? '' : 'none'; if (!show) return;
    lesson.since ||= performance.now();
    $('how').firstElementChild.textContent = (touching && !byPad() && fires.way === 'auto' && auto.covers(weapon, w) ? 'Fires by itself with an enemy on the crosshair. ' : '') + (w.how ?? 'Left-click to fire.').replace('Left-click', byPad() ? 'Press fire' : touching ? sides.tap : 'Left-click')
      + (lesson.gun === 'sniper' ? ` ${scopeHint()}` : '');
    const pickKey = PICKS[Object.keys(S.WEAPONS).indexOf(weapon)];
    const shots = w.burst || sick() ? 'Never runs out' : `${ammo[weapon]} shots`;
    $('how').lastElementChild.textContent = byPad() ? `${shots}  ·  the change-gun button switches` : touching ? `${shots}  ·  GUN changes gun` : `${shots}  ·  ${pickKey ? `${pickKey[1]} picks this gun  ·  ` : ''}Q changes gun`;
  }
  // whoever has paused or left is off everyone else's scores at once
  const ranking = () => [...people.values()].filter((w) => !w.dummy && !w.flyer && !w.wander && !w.beast && !w.board && (!w.paused || w.id === myId)).sort((a, b) => pointsOf(b.id) - pointsOf(a.id) || b.frags - a.frags || a.deaths - b.deaths);
  const pointsOf = (id) => gm?.pts?.find(([k]) => k === id)?.[1] ?? 0; // in a mode that has points
  const tagOf = (w) => (w.bot ? ' (bot)' : w.paused ? ' (paused)' : '');
  const hex = (c) => `#${new THREE.Color(c).getHexString()}`;
  const panel = scorePanel($('board'), { open: () => joined && (keys.Tab || hand.scores || over || watching || (fallen && locked())), corner: () => (over ? '' : watching ? '24px' : eyes.id !== null && !keys.Tab && !hand.scores ? 'min(150px, 22vh)' : ''), down: () => fallen && !over, lift(top) { document.body.classList.toggle('fallen', top !== null); document.body.style.setProperty('--board', `${top}px`); }, fill() {
    const rows = ranking().map((w) => ({ ...w, name: w.name + tagOf(w), colour: hex(w.c), points: pointsText(mode, pointsOf(w.id)) }));
    return over && fireEnd ? fireBoard(document, fireEnd, rows, myId) : score ? teamBoard(rows, score) : plainBoard(document, rows, !!gm?.pts);
  } });
  if (watching) {
    for (const id of ['cross', 'hp', 'gun', 'speed']) $(id).style.display = 'none';
    if (!keep.connected()) keep.connect('');
    addEventListener('pointerdown', startAudio, { signal });
  }
  const whereAmI = mapPosition($('where')); // the map coordinates, a room setting
  const bar = compass($('compass')); // the compass bar, a room setting
  const myTeam = teamCorner($('team')); // its name in the corner, in a team match
  const scoreClock = lastTen($('score')), roundClock = lastTen($('goalline')); // the last ten seconds of a match or a round
  const hud = setInterval(() => {
    if (lostAt && performance.now() - lostAt > 1500) big('Reconnecting…', 1000);
    if (watching) return;
    drawLesson(); if (!locked()) drawPad();
    $('hp').textContent = alive ? `+${Math.max(0, hp)}` : ''; $('hp').style.color = hp < 35 ? '#ff5050' : hp > 100 ? '#6fb0ff' : '#fff';
    $('gun').classList.toggle('none', !!wheel && !S.carGuns);
    if (wheel) $('gun').firstElementChild.textContent = S.carGuns ? VH.GUNS[drives().gun].name : noVehicleGuns(keep.level.kit);
    else $('gun').firstElementChild.textContent = S.WEAPONS[weapon].name + (S.WEAPONS[weapon].ammo && !S.WEAPONS[weapon].burst && !sick() ? ` ${ammo[weapon] ?? 0}` : '')
      + (S.WEAPONS[weapon].swap ? (cool[weapon] > performance.now() ? `  ·  ${Math.ceil((cool[weapon] - performance.now()) / 1000)} s` : '  ·  ready') : '');
    const mine = people.get(myId), top = ranking().find((w) => w.id !== myId);
    const text = gm && !over ? status(mode, gm, nameOf, myId, mine?.side) : '', clock = gm?.pts && !score ? MODES[mode].own ? pointsLine(mode, gm, myId, nameOf) : clockText(gm.left) : ''; // the clock of a mode with points, or the wave
    myTeam(mine?.team);
    const ends = mine && bar.ends ? split({ mode, score, pts: gm?.pts, mine, top, name: nameOf, limit: S.FRAG_LIMIT }) : null, [first, second] = bar.lines(ends, text, clock, mode); // the scores beside the compass bar
    if (lessons.on) { delete $('score').dataset.said; $('score').textContent = ''; } // nobody wins anything in a hall
    else if (ends) scoreClock(first, clock ? gm.left ?? (gm.rest || null) : null, over);
    else if (mine && score) put($('score'), scoreLine(mode, score, mine, S.FRAG_LIMIT));
    else if (mine && gm?.pts) scoreClock(pointsLine(mode, gm, myId, nameOf), gm.left ?? (gm.rest || null), over);
    else { delete $('score').dataset.said; $('score').textContent = mine ? `You ${mine.frags}  ·  ${top ? `${top.name} ${top.frags}` : ''}  ·  first to ${S.FRAG_LIMIT}` : ''; }
    document.body.classList.toggle('goalled', !!(text && vein && mode === 'firefight' ? lifeLine($('goalline'), gm, myId, vein.long, eyes.id !== null && nameOf(eyes.id)) : roundClock(second, text ? goalClock(mode, gm) : null)));
    document.body.classList.toggle('in', !!mine); // shows health and gun; an iPhone can miss a CSS :has() rule changing
    $('speed').textContent = alive ? `${Math.hypot(me.v[0], me.v[2]).toFixed(1)} m/s` : '';
    whereAmI(alive && keep.level.dials?.coords ? me.p : null);
  }, 100);

  // ---------- frame ----------
  let { last = performance.now(), sent = 0, acc = 0, duck = 0 } = was; const STEP = 1 / 125;
  const lerp = (a, b, k) => a + (b - a) * k;
  const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  // The name over someone's head would give them away behind a low wall: while they crouch it shows only if their head does.
  function shown(p, low) {
    if (low < 0.5) return true;
    const o = camera.position.toArray(), d = [p[0] - o[0], p[1] + 0.94 * S.SIZE - tuck(p) - o[1], p[2] - o[2]], far = Math.hypot(...d);
    return far < 0.5 || S.rayWorld(o, d.map((v) => v / far)) > far - 0.05;
  }
  function drawPeople(dt) {
    const t = serverNow() - DELAY;
    for (const [id, w] of people) {
      if (!w.mesh) continue;
      const mine = id === myId && !wheel; // me in third person: drawn from what this page knows, not from what the server says
      const s = mine ? [{ p: [me.p[0], eyeAt[1] - S.eyeUp(me, lerp(S.EYE, S.LOW_EYE, duck)), me.p[2]], yaw, pitch, low: +!!me.low }] : w.snaps;
      w.mesh.visible = mine ? third() && alive && apart : !w.dead && s.length > 0;
      if (!w.mesh.visible && !(w.board && s.length)) continue; // a board that is down lies there
      let i = s.length - 1; while (i > 0 && s[i].t > t) i--;
      const a = s[i], b = s[i + 1] || a, k = b === a ? 0 : Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t)));
      const p = a.p.map((x, j) => lerp(x, b.p[j], k)), u = w.mesh.userData;
      const sp = Math.hypot(p[0] - w.mesh.position.x, p[2] - w.mesh.position.z) / Math.max(dt, 0.001);
      w.mesh.position.set(...p); w.mesh.scale.setScalar(goals.size(id) * S.SIZE); w.mesh.rotation.y = id === myId ? yaw : turn(a.yaw, b.yaw, k);
      if (w.board) { targets.see(id, w.board, p, w.mesh.rotation.y, lerp(a.pitch, b.pitch, k), w.hp, 0.92 * Math.max(0, Math.min(1, (280 - (performance.now() - (w.hurtAt ?? -1e9))) / 180))); continue; }
      if (w.beast) { w.mesh.scale.setScalar(1); beasts.see(id, w.beast, p, w.mesh.rotation.y, 0.92 * Math.max(0, Math.min(1, (280 - (performance.now() - (w.hurtAt ?? -1e9))) / 180)), dt, +(a.pitch === 1), Math.max(0, a.pitch - 1)); calls.see(id, w.beast, p, a.pitch === 1, dt); continue; }
      const seated = cars.riding(id); if (seated) cars.sit(seated.c, seated.seat, w.mesh.position); // in a vehicle: they go where it does, and sit still in it
      w.pitch = lerp(a.pitch, b.pitch, k);
      // hurt: solid red for a tenth of a second, then fading out by 0.28 s; a new hit starts it again
      (u.body || u).flash(0.92 * Math.max(0, Math.min(1, (280 - (performance.now() - (w.hurtAt ?? -1e9))) / 180)));
      const holds = mine ? weapon : w.holds; (u.body || u.held).show(holds, S.WEAPONS[holds]?.colour, seated?.seat === 0);
      const [jet, boost, thrust, speed] = (mine ? [+!!me.jet, +!!me.haste, me.thrust, +!!me.swift] : w.pw) || [0, 0, 0];
      if (!mine) feet.step(id, speed > 0, w.mesh.position, dt);
      const gear = () => { wear(w.mesh, jet > 0, !!thrust, boost > 0, u.low, performance.now()); haul(guns, w.mesh, holds, S.WEAPONS[holds]?.colour); }; // once the body stands as it will be drawn, as it goes on its back
      if (thrust && !mine && !roar(id, p) && performance.now() - (w.puffed || 0) > 120) { w.puffed = performance.now(); sfx.jet(p); }
      if (w.dummy && u.said !== 1e6 - w.hp && w.hp > 0) {
        u.said = 1e6 - w.hp;
        for (const x of [...u.tag.children]) { u.tag.remove(x); x.material.map.dispose(); x.material.dispose(); }
        if (u.said) { const s = label(String(u.said), '#ffd21f'); s.position.y = 0; u.tag.add(s); } else u.body.whole();
      }
      if (u.body) {
        const c = u.low = lerp(u.low, lerp(a.low || 0, b.low || 0, k), 1 - Math.exp(-20 * dt));
        const ladder = S.ladders.length && !seated ? onLadder(S.ladders, p) : null; if (!mine && passed(rungs, id, ladder && p[1])) sfx.rung(p);
        u.tuck = lerp(u.tuck || 0, c > 0.01 && !seated ? tuck(p) : 0, 1 - Math.exp(-20 * dt));
        u.body.update(dt, seated ? [0, 0, 0] : p, w.mesh.rotation.y, lerp(a.pitch, b.pitch, k), c, !seated && !ladder && S.rayWorld([p[0], p[1] + 0.3, p[2]], [0, -1, 0]) > 0.9 && !S.onLeaves(p), mine, ladder, u.tuck);
        if (c > 0.01 && !seated) { // crouched against a thin wall: drawn a little back, so that the head does not come out of its far side
          const to = drawnBack(p, w.mesh.rotation.y), was = u.back ??= [0, 0], soft = 1 - Math.exp(-20 * dt);
          for (const j of [0, 1]) { was[j] += (to[j] - was[j]) * soft; w.mesh.position[j ? 'z' : 'x'] += was[j] * c; }
        } else u.back = null;
        gear();
        u.tag.position.y = lerp(2.35, 1.55, c); u.tag.visible = id !== myId && shown(p, c); continue; // whoever drives does not see their own name
      }
      u.head.rotation.x = u.arm.rotation.x = lerp(a.pitch, b.pitch, k);
      u.walk += Math.min(sp, 14) * dt * 1.6; const swing = Math.sin(u.walk) * Math.min(1, sp / 5) * 0.8;
      // crouched: hips down, one leg forward and one back, everything within the lower hit box
      const c = u.low = lerp(u.low, lerp(a.low || 0, b.low || 0, k), 1 - Math.exp(-20 * dt));
      u.torso.position.y = lerp(1.08, 0.57, c); u.torso.scale.y = lerp(1, 0.7, c); u.worn.position.y = u.torso.position.y + 0.14; gear();
      u.head.position.y = lerp(1.6, 0.83, c); u.arm.position.y = lerp(1.2, 0.62, c); u.tag.position.y = lerp(2.35, 1.55, c); u.tag.visible = id !== myId && shown(p, c);
      u.legs.forEach((l, j) => { const way = j ? -1 : 1; l.position.y = lerp(0.76, 0.35, c); l.rotation.x = way * lerp(swing, 1.08 + swing * 0.25, c); });
    }
  }
  function powerHud(now) {
    const left = (end) => Math.ceil((end - now) / 1000), jet = alive && me.jet, boost = alive && me.haste && boostEnd > now;
    $('jet').style.display = jet ? 'block' : 'none'; $('boost').style.display = boost ? 'block' : 'none'; $('aura').style.display = boost ? 'block' : 'none';
    if (boost) $('boost').textContent = `OVERDRIVE · reload 2× · ${left(boostEnd)} s`;
    if (jet) { $('jet').firstElementChild.textContent = `JETPACK ${Math.max(0, left(jetEnd))} s`; $('fuel').firstElementChild.style.width = `${100 * (me.fuel ?? 1)}%`; }
    const button = $('touch').querySelector('[data-do=jump]'), word = jet ? 'FLY' : 'JUMP';
    if (button.textContent !== word) button.textContent = word;
    const swift = alive && me.swift && speedEnd > now;
    $('rush').style.display = swift ? 'block' : 'none'; $('swift').style.display = swift ? 'block' : 'none';
    if (swift) { $('swift').textContent = `SPEED · ${left(speedEnd)} s`; $('swift').classList.toggle('ending', speedEnd - now < 4000); }
    $('slowed').classList.toggle('on', alive && !ride && !over && slowEnd > now);
    if (alive && me.thrust && !over && locked() && !roar(myId) && now - puffed > 90) { puffed = now; sfx.jet(); }
  }
  // Wading: a splash with every stride, louder on landing in the water, and a ring that spreads on it. `now` in ms.
  const strides = new Map(), rippleGeo = new THREE.RingGeometry(0.86, 1, 28).rotateX(-Math.PI / 2);
  function wading(id, p, now) {
    const was = strides.get(id), inIt = S.wet(p), moved = was ? Math.hypot(p[0] - was.p[0], p[2] - was.p[2]) : 0;
    if (!inIt) { strides.delete(id); return; }
    if (was && (moved < 1.9 || now - was.at < 200)) return;
    strides.set(id, { p: [...p], at: now }); sfx.wade(id === myId ? undefined : p, was ? 1 : 2);
    if (S.murk && Math.hypot(p[0] - camera.position.x, p[2] - camera.position.z) > S.fog.far) return;
    const ring = new THREE.Mesh(rippleGeo, new THREE.MeshBasicMaterial({ color: 0xb9ccc0, transparent: true, depthWrite: false })); ring.position.set(p[0], S.waterAt(p) + 0.03, p[2]);
    effect(ring, 0.9, (k) => { ring.scale.setScalar(0.4 + k * (was ? 1.3 : 2.4)); ring.material.opacity = 0.4 * (1 - k); });
  }
  const clouds = gfx.guarded('dust', () => dust(scene, gfx.phone()), { mesh: {}, frame() {} }), ochre = new THREE.Color();
  function throwDust(dt, now) {
    if (!gfx.use.dust) { clouds.mesh.visible = false; return; }
    ochre.set(S.LAND?.floor ?? 0x8a93a3).lerp(new THREE.Color(0xffffff), 0.3).multiplyScalar(0.92);
    clouds.frame(cars.cars.values(), (c) => c.look.g.position.distanceTo(camera.position) > 90 ? [] : VH.trailing(c), dt, now / 1000, ochre, renderer.domElement.height);
  }
  // Turns one of the graphics techniques on or off, at once; 'all': all of them. In the menu that one clears the way to the level for a moment, to see what it does.
  let peeking = 0;
  function setGraphics(key, on) {
    if (noEffects()) return;
    gfx.choose(key, on); showGraphics(); const all = key === 'all';
    techniques(all ? undefined : [key]);
    if (!all) return;
    if (locked()) return big(on ? 'Effects on' : 'Effects off', 1100);
    clearTimeout(peeking); $('menu').classList.add('peek'); peeking = setTimeout(() => $('menu').classList.remove('peek'), 2500);
  }
  const pace = perf.timer();
  let pivotY = 0, beyond = 1; // beyond: how much smaller the gun's rings are in third person
  const up = new THREE.Vector3(0, 1, 0);
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now; muzzles.frame(dt); darts.frame(dt);
    readPad(dt); panel.frame(now);
    if (ride && !wheel) { const c = cars.cars.get(ride.id); if (c) { me.p = cars.sit(c, ride.seat, new THREE.Vector3()).toArray(); me.v = [...c.v]; me.low = true; me.ground = false; } }
    if (light && perf.mode.news && alive && locked()) { perf.mode.news = false; big('Performance mode is on', 2500); note('This device draws slowly, so Performance mode is on. Settings turns it off.'); }
    if (!light && pace.tick(now, keepId, !watching && joined && alive && !over && locked() && !document.hidden, S.look === 'ice' && !world.userData.lit)) { perf.byItself(); keep.restart?.(); }
    if (alive && !over && locked()) {
      const input = { f: axis(held('KeyW', 'ArrowUp'), held('KeyS', 'ArrowDown')), s: axis(held('KeyD', 'ArrowRight'), held('KeyA', 'ArrowLeft')), jump: !!keys.Space, crouch: crouching(), yaw, leaves: true, edges: true, climb: true };
      if (touching && (pad.f || pad.s)) { input.f = pad.f; input.s = pad.s; }
      if (hand.f || hand.s) { input.f = hand.f; input.s = hand.s; }
      input.jump ||= hand.jump; if (!crouchToggles()) input.crouch ||= hand.crouch; if (lessons.hold === 'feet') Object.assign(input, { f: 0, s: 0, jump: false });
      if (crouchToggles() || !input.crouch) stale = false; else if (stale) input.crouch = false;
      // fixed steps, so jump height and strafe speed do not depend on frame rate
      const dashing = !!me.dash; if (now >= slowEnd) me.slowed = sick() ? RUN : 1;
      acc += dt; const bump = wheel && cars.others(ride.id), onFoot = !ride && [...cars.cars.values()];
      while (acc >= STEP) {
        acc -= STEP;
        if (wheel) { const hard = driveHelped(wheel, input, STEP, bump, keep.level.dials?.vehicleassist, () => rivals(people, myId, mate)); if (hard > 5 && now - bumped > 250) { bumped = now; sound({ noise: true, from: 900, to: 70, time: 0.3, vol: Math.min(0.6, hard * 0.03) }); sound({ from: 120, to: 40, time: 0.2, vol: Math.min(0.5, hard * 0.025) }); } }
        else if (!ride) { const ev = S.move(me, input, STEP); if (ev) sfx[ev](); if (passed(rungs, myId, me.rung ? me.p[1] : null)) sfx.rung(); if (onFoot.length) VH.shove(me, onFoot); }
      }
      if (wheel) { me.p = VH.seat(wheel, 0); me.v = [...wheel.v]; me.low = true; me.ground = false; }
      if (dashing && !me.dash) { sent = now; report(); } // it is over: say at once where it ended
      shoot();
      if (now - sent > 30) { sent = now; report(); }
    } else unload();
    if (charging && S.WEAPONS[charging.w]?.charge) charging = S.chargeUp(S.WEAPONS[charging.w], charging, now, me.haste ? 0.5 : 1);
    const lent = eyes.of(gm?.down?.includes(myId) && !alive && !over && joined && !watching ? [...people].filter(([id, w]) => id !== myId && !w.beast && !w.board && !w.dummy && !w.flyer && !w.wander && !w.dead && w.mesh && w.snaps.length > 1 && !cars.riding(id)) : null, now)?.[1]; if (lent && !eyes.told) { eyes.told = true; tellEvent(OUT); }
    if (keep.view?.(camera)) { /* a replay has put it where it belongs (replay/page/) */ } else if (watching || !joined) {
      const a = now / 9000, [mx, my, mz] = S.LAND?.middle ?? [0, 0, 0]; const far = mx ? 62 : S.bounds.max[0] > 100 ? S.bounds.max[0] * 0.8 : Math.min(48, Math.max(30, S.bounds.max[0] * 1.3)); const roof = S.boxes.find((b) => b.roof);
      if (roof) camera.position.set(Math.cos(a) * (roof.max[0] - 5), roof.min[1] - 3, Math.sin(a) * (roof.max[2] - 5)); // closed in: circle inside
      else if (S.murk) camera.position.set(Math.cos(a) * 58, 44, Math.sin(a) * 58); // above the trunks
      else camera.position.set(mx + Math.cos(a) * far, my + far / 2, mz + Math.sin(a) * far);
      camera.lookAt(mx, my, mz); // `middle`: of a level that does not lie round 0, 0
    } else if (wheel && alive) { // behind and above the vehicle, nearer when there is rock in the way
      const [back, up] = drives().eye, look = S.dir(yaw, pitch), pivot = [wheel.p[0], wheel.p[1] + 1.7, wheel.p[2]];
      pivotY = Math.abs(pivotY - pivot[1]) > 4 ? pivot[1] : lerp(pivotY, pivot[1], 1 - Math.exp(-14 * dt)); pivot[1] = pivotY;
      const way = [-look[0] * back, -look[1] * back + (up - 1.7), -look[2] * back], far = Math.hypot(...way), d = way.map((x) => x / far), room = Math.max(1.2, Math.min(far, S.rayWorld(pivot, d) - 0.35));
      camera.position.set(...pivot.map((x, i) => x + d[i] * room)); camera.rotation.set(pitch, yaw, 0);
    } else if (lent) { // out of a firefight until the wave ends: a teammate's eyes
      const { mesh } = lent, p = mesh.position; camera.position.set(p.x, eyes.height(p.y + lerp(S.EYE, S.LOW_EYE, mesh.userData.low || 0) * S.SIZE, dt), p.z); camera.rotation.set(lent.pitch ?? 0, mesh.rotation.y, 0);
    } else {
      // smooth the camera over stairs
      duck = lerp(duck, me.low ? 1 : 0, 1 - Math.exp(-18 * dt));
      const behind = third(), up = alive || behind ? S.eyeUp(me, lerp(S.EYE, S.LOW_EYE, duck)) : 0.4, target = me.p[1] + up, y = eyeAt[1], roof = alive && S.SIZE > 1 && up < lerp(S.EYE, S.LOW_EYE, duck) * S.SIZE; // roof: a low ceiling keeps a big one's eyes down
      const near = Math.hypot(eyeAt[0] - me.p[0], eyeAt[2] - me.p[2]) < 2;
      eyeAt = [me.p[0], near && me.ground && Math.abs(target - y) < 1.2 ? lerp(roof ? Math.min(y, target) : y, target, 1 - Math.exp(-25 * dt)) : target, me.p[2]];
      if (behind) { // over the shoulder: at once closer when something is behind me, and gently back
        const s = stood(eyeAt); ({ room: back, back: room } = ease(back, s, s.open, dt));
        camera.position.set(...s.from.map((x, i) => x - s.d[i] * room)); const off = camera.position.distanceTo(V(eyeAt)) / S.SIZE; apart = s.k > 0 ? off > (apart ? NEAR - 0.1 : NEAR + 0.05) : off > NEAR; // in a low tunnel not to and fro at the very limit
      } else camera.position.set(...eyeAt);
      camera.rotation.set(pitch, yaw, alive || behind ? 0 : 0.5);
    }
    document.body.classList.toggle('behind', camBy === 'third' && !wheel && joined);
    kick *= Math.exp(-10 * dt); const hold = S.WEAPONS[lent?.holds] ? lent.holds : weapon; gun.visible = lent ? true : alive && !wheel && !third(); gun.show(inView(hold), S.WEAPONS[hold].colour);
    arms.show(hold, armColour(people.get(myId)?.team, TEAMS));
    { const own = coolFor[weapon] ?? S.WEAPONS[weapon].reload, left = (cool[weapon] ?? 0) - now; // the strips on the gun show its reload
      charged(left > 0 ? chargeAt(own - left, own) : ready > now ? chargeAt(now - reloadStart, ready - reloadStart) : 1);
      if (charging) charged(charging.k); }
    const under = me.ground && S.beltAt(me.p)?.v, bob = me.ground ? Math.min(1, Math.hypot(me.v[0] - (under?.[0] ?? 0), me.v[2] - (under?.[1] ?? 0)) / 10) : 0; // carried along by a belt is not walking
    gun.position.set(0.28 + Math.sin(now / 110) * 0.008 * bob, -0.23 + Math.abs(Math.cos(now / 110)) * 0.012 * bob, -0.42 + kick * 0.1);
    const fist = S.WEAPONS[weapon].kind === 'dash'; gun.rotation.x = fist ? 0.1 : 0; if (fist) gun.position.set(gun.position.x - 0.28, gun.position.y + 0.02, -0.5); // the dash beam: in the middle, pointing where you look
    const inHand = wheel ? VH.GUNS[drives().gun] : S.WEAPONS[weapon], auto = inHand.burst && S.charge(inHand, bars[wheel ? drives().gun : weapon], now, me.haste ? 0.5 : 1);
    if (auto) charged(auto.left / inHand.burst);
    if (me.dash) charged(1); // lit all through a dash
    if (charging) { const shake = 0.0035 * charging.k; gun.position.x += (Math.random() - 0.5) * shake; gun.position.y += (Math.random() - 0.5) * shake; }
    const filled = charging ? charging.k : auto ? auto.left / inHand.burst : !wheel && cool[weapon] > now ? 1 - (cool[weapon] - now) / (coolFor[weapon] ?? S.WEAPONS[weapon].reload) : ready > now ? (now - reloadStart) / (ready - reloadStart) : 1;
    const states = { charge: charging ? charging.k : null, dry: !!auto?.dry && !inHand.open, boost: alive && me.haste && boostEnd > now };
    paintReload($('reload'), inHand, filled, states);
    cooling({ third: third() && alive && !over && joined, filled, held: !!auto, whole: cool[weapon] > now ? coolFor[weapon] ?? S.WEAPONS[weapon].reload : ready - reloadStart }, inHand, states, now);
    powerHud(now); rideHud(now); pickBar(now, picks.choice === 'next', alive && !over ? picks.waiting(now, weapon, usable) : null, S.WEAPONS, gunButton);
    feet.step(myId, alive && !!me.swift && speedEnd > now, { x: me.p[0], y: me.p[1], z: me.p[2] }, dt); feet.update(dt); // my own too: seen on looking back or down
    if (padScope && !hand.zoom) { scopeKey(false); padScope = false; } // the controller's button was let go
    if (!canScope()) { zooming = 0; padScope = false; } // death, another gun or the menu closes it, and it stays closed
    zoom += ((zooming > 1 ? S.WEAPONS[weapon].closer : zooming ? S.WEAPONS[weapon].zoom : 1) - zoom) * (1 - Math.exp(-14 * dt));
    if (!watching) {
      const wide = Math.min(THREE.MathUtils.degToRad(50), Math.atan(Math.tan(THREE.MathUtils.degToRad(50)) / camera.aspect)); // half the view, as resize sets it
      const fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(wide) / zoom));
      if (Math.abs(fov - camera.fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
      const scoped = zooming && weapon === 'sniper' && zoom > 1.6;
      if (scoped || zoom > 2.2) gun.visible = false; // the sniper is out of the way of the view through its scope
      document.body.classList.toggle('scoped', scoped);
      const button = $('touch').querySelector('[data-do=scope]');
      button.hidden = !canScope(); button.setAttribute('aria-pressed', zooming > 0);
      const label = weapon === 'sniper' ? 'SCOPE' : 'ZOOM'; if (button.textContent !== label) button.textContent = label;
      // Zooming does not make the gun look closer, but the rail comes up to the eye, so you look along the top of its barrel.
      const lean = weapon === 'rail' ? Math.min(1, Math.max(0, (zoom - 1) / (S.WEAPONS.rail.zoom - 1))) : 0, size = lerp(1 / zoom, 0.7, lean);
      gun.position.set(lerp(gun.position.x / zoom, 0, lean), lerp(gun.position.y / zoom, -0.114, lean), gun.position.z - kick * 0.05 * lean);
      gun.scale.set(size, size, 1);
    }
    edges.frame(now); scan.frame(now); homeward(S.storm, alive && joined && !over && !watching ? { p: me.p, yaw } : null);
    for (const id of ['mark', 'pain']) { const s = $(id).style; if (+s.opacity > 0) s.opacity = Math.max(0, s.opacity - dt * 3); }
    if (bigEnd && now > bigEnd && !over) { $('big').style.opacity = 0; bigEnd = 0; }

    cars.frame(serverNow() - DELAY, dt, now, wheel && { id: ride.id, car: wheel, yaw, pitch }, (id) => { const w = people.get(id); return w?.mesh ? [w.mesh.rotation.y, w.pitch ?? 0] : null; });
    { const w = people.get(myId); const seen = wheel || (camBy === 'third' && !watching); if (w) { if (seen && !w.mesh) { w.mesh = fighter(w); w.mesh.userData.tag.visible = false; } else if (!seen && w.mesh) { dispose(w.mesh); w.mesh = null; } } } // whoever drives sees themselves, and in third person everyone does
    drawPeople(dt); names.frame(now); if (lent) lent.mesh.visible = false; targets.frame(); beasts.frame(dt, camera); calls.frame(dt); vein?.frame(mode === 'firefight' ? gm : null, dt, now); throwDust(dt, now);
    teach(now); drawVote(); jets?.frame(); goals.frame(now, joined && !over && (alive || watching || !!gm));
    bar.frame(joined && !watching && !lessons.on && keep.level.dials?.compass ? { yaw: lent ? lent.mesh.rotation.y : yaw, eye: camera.position.toArray(), marks: goals.seen() } : null);
    stepMusic();
    if (S.bogs.length || S.deathBog) { if (alive) wading(myId, me.p, now); for (const [id, w] of people) if (w.mesh?.visible) wading(id, w.mesh.position.toArray(), now); }
    const wide = wheel ? null : S.WEAPONS[weapon];
    if ((wide?.kind === 'cone' || wide?.lock || wide?.spray) && alive && !over && joined && !watching) {
      const others = []; for (const [id, w] of people) if (id !== myId && w.mesh?.visible && !w.paused && !mate(w)) others.push({ p: w.mesh.position.toArray(), low: (w.mesh.userData.low || 0) > 0.5, ...sizeOf(w) });
      // in third person the camera is further off than the gun, so what the gun covers looks smaller
      const { o: eye, d: aim, far } = aimed(); beyond = lerp(beyond, third() ? far / (far + room) : 1, 1 - Math.exp(-12 * dt));
      const half = THREE.MathUtils.degToRad(camera.fov / 2), px = (angle) => beyond * Math.tan(angle) / Math.tan(half) * innerHeight / 2;
      if (wide.spray) circle.show(circleOf(S.wander(wide, volley[weapon], now, me.haste ? 0.5 : 1).spread, half, innerHeight, beyond)); else circle.hide();
      if (wide.spray) { rings.hide(); sight.hide(); }
      else if (wide.lock) { sight.hide(); rings.show(wide.lock.rings.map(px), lockOn(wide.lock, eye, aim, others)?.ring ?? -1, charging ? charging.k : null, now); }
      else { rings.hide(); sight.show(reachOf(eye, aim, wide, others, assist * S.ASSIST), px(wide.angle), `#${new THREE.Color(wide.colour).getHexString()}`, third()); }
    } else { rings.hide(); sight.hide(); circle.hide(); }
    for (const [id, r] of flying) {
      if (r.off && r.age < r.ease) r.mesh.position.addScaledVector(r.off, -Math.min(dt, r.ease - r.age) / r.ease);
      r.age += dt; r.v.y -= r.drop * dt; r.mesh.position.addScaledVector(r.v, dt);
      if (r.size) r.mesh.material.uniforms.t.value = r.age; else r.mesh.quaternion.setFromUnitVectors(up, r.v.clone().normalize());
      if (r.mesh.userData.spin) darts.spin(r.mesh, dt);
      if (r.trail) { r.trail.material.uniforms.t.value = r.age; r.mesh.rotateY(r.age * 5); r.mesh.visible = r.mesh.position.distanceToSquared(camera.position) > 2; }
      else if (!r.size && !gunFor(r.w)?.bolt && (r.smoke += dt) > (light ? 0.1 : 0.035)) {
        r.smoke = 0; const puff = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: r.c, transparent: true }));
        puff.position.copy(r.mesh.position); effect(puff, 0.4, (k) => { puff.scale.setScalar(1.6 + k * 2); puff.material.opacity = 0.6 * (1 - k); });
      }
      if (r.age > 6.5) { land(r); flying.delete(id); }
    }
    for (let i = effects.length - 1; i >= 0; i--) {
      const e = effects[i]; e.age += dt;
      if (e.age >= e.life) {
        scene.remove(e.obj); e.obj.material.dispose(); e.obj.dispose?.();
        if (![sparkGeo, ballGeo, rippleGeo, swarm.geo, trail.geo, missile.geo, sniper.geo].includes(e.obj.geometry)) e.obj.geometry.dispose();
        effects.splice(i, 1);
      } else e.step(e.age / e.life, dt);
    }
    beams.frame(dt, now / 1000, beamFrom);
    if (charging) glows.show(myId, charging.k, climb);
    for (const [id, w] of people) if (id !== myId && w.pw?.[4] > 0) glows.show(id, w.pw[4], climb);
    glows.frame(dt, now / 1000, beamFrom, camera.position, third() ? 0 : myId);
    dashes.frame(dt, (id) => {
      const w = people.get(id), u = w?.mesh?.userData, held = u && (u.body?.held ?? u.held), k = me.dash ? 1 - me.dash.left / me.dash.all : null;
      if (id === myId) return !alive ? null : !third() ? { held: gun, k } : held ? { held, k, at: new THREE.Vector3(...me.p), up: lerp(1.08, 0.6, duck) } : null;
      return !held || w.dead || w.paused ? null : { held, at: w.mesh.position, up: lerp(1.08, 0.6, u.low || 0) };
    });
    { const w = S.WEAPONS[weapon], set = w.kind === 'dash' && alive && !over && joined && !watching && !ride && !me.dash && usable(weapon) && now >= ready && now >= (cool[weapon] ?? 0); // the floor mark of the Dash Beam
      dashTo.frame(dt, set ? { me, w, d: aimed().d, yaw, eye: camera.position.toArray() } : null); }
    for (const l of lights) l.intensity *= Math.exp(-8 * dt);
    blasts.frame(dt);
    itemMeshes.forEach((m, i) => { m.userData.gun?.show(S.items[i].gun, S.WEAPONS[S.items[i].gun]?.colour); m.rotation.y = now / 700; m.position.y = S.items[i].p[1] + 0.8 + Math.sin(now / 400 + i) * 0.12; });
    turnStands(now); crates.update(dt, camera); drawCranes(camera);
    padRings.forEach((r, i) => { const k = (now / 900) % 1; r.position.y = S.pads[i].p[1] + 0.1 + k * 1.2; r.scale.setScalar(1 - k * 0.5); });
    clockU.value = now / 1000; space.position.copy(camera.position); if (space.userData.cloud) space.userData.cloud.rotation.y = now / 260000;
    if (reading()) manual.draw(renderer, now);
    mist(); if (lame.length) { const keys = lame; lame = []; techniques(keys); showGraphics(); }
    try { behind.render([gun, people.get(myId)?.mesh]); } catch (e) { const keys = gfx.allFail(e); if (!keys.length) throw e; techniques(keys); showGraphics(); } // without them the next picture may work
  }

  const came = tutorial.started(); if (came) { if (came.pad) padOn(); else fight(); } // they came here by a button that says play

  return {
    frame, note,
    message(m) { fallen = fell(fallen, m, myId); on[m.t]?.(m); scan.heard(m); },
    // Stop listening and hand everything the next version needs to carry on.
    stop() {
      off.abort(); clearInterval(hud); storm?.quiet(); goals.clear(); flags.clear(); voice.clear(); cars.clear(); beams.clear(); glows.clear(); dashes.clear(); jets?.clear(); music?.stop(); draft = chatting ? $('say').value : null; chatting = false;
      return { lines, draft, ac, tune: song.tune, muted, noiseBuf, bloom: light ? glowing : bloom.enabled, myId, epoch, alive, fallen, joined, clock, over, touching, loose, onPad, byTouch, yaw, pitch, hp, lostAt, ammo, bars, volley, lesson, ride, wheel, rideAt, bumped, cars: carsSaid, me, keys, firing, zooming, zoom, unzoomed, padScope, weapon, ready, cool, coolFor, jetEnd, boostEnd, speedEnd, slowEnd,
        tab, wide, course: lessons.on ? lessons.kept() : null, used: used.by, guideAt: manual.at, wish, skill, skillWish, bots, botsWish, assist, assistWish, driving, drivingWish, mode, modeWish, kit, kitWish, dialWish: dials.wish, score, gm, vt, won, hostId, hostName, pending, reloadStart, kick, charging, lastKill, chain, bloodDrawn, last, sent, acc, duck,
        people: [...people.values()].map(({ mesh, ...w }) => w),
        flying: [...flying.values()].map(({ mesh, trail, smoke, v, p, ...r }) => ({ ...r, v: v.toArray(), p: mesh.position.toArray() })) };
    },
    // The same for going to another room: only what is the player's own goes along (rooms.js).
    leave() { const own = personal(this.stop()); voice.hush(); shut(ac, master); return own; },
    playing: () => joined && locked(),
    dispose() { typing.remove(); dispose(scene); behind.dispose(); composer.dispose(); bloom.dispose(); },
  };
}
