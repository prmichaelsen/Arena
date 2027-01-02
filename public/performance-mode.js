// @scry.entry
// id: code.arena-performance-mode~11292d96
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arena", "arena", "topic:performance-mode", "performance-mode", "topic:graphics", "graphics", "topic:frame-rate", "frame-rate", "topic:settings", "settings", "tablet"]
// summary: >
//   ArenaCraft's Performance mode, one switch in Settings for slow phones and tablets: whether it is on, how it is kept, when it comes on by itself and how many points of a picture are
//   worked out. What it turns down stands beside what is turned down: look for `mode.on`. Also: performance-mode.js, arena-performance, set-performance, low power device, weak tablet,
//   laggy, lag, fps, frame time, pixel ratio, render resolution, lower resolution, deviceMemory, hardwareConcurrency, auto detect, 28 frames a second, keep.restart.
// rationale: >
//   The originator's cheap tablet lagged on the ice level, and nobody finds ten switches while they are being shot at.
// applies: >
//   adding anything to ArenaCraft's picture that is only for show, hearing that the game lags on a phone or tablet, changing when Performance mode turns itself on
// seeded_questions:
//   - "What does ArenaCraft's Performance mode turn off?"
//   - "When does Performance mode come on by itself?"
//   - "How do I leave a new effect out of Performance mode?"
//   - "arena lag tablet low resolution setting"
// @scry.entry.end
// The mode is read while a level is built, so a change starts the game's page part anew (keep.restart in main.js), as a new version of the game does.
// Something new that is only for show asks `mode.on` and stays away. What people aim at, stand on, pick up or are warned by is always drawn.
import { local } from './local.js';

const KEY = 'arena-performance'; // '1' and '0': the player has said so. 'auto': it came on by itself. Nothing: neither
export const mode = { on: false, news: false }; // news: it has just come on by itself, and the player has not been told yet

const said = () => local.getItem(KEY);
// A browser run by a script draws without a graphics card. Its pictures are of the whole game.
const scripted = () => !!globalThis.navigator?.webdriver;
const finger = () => globalThis.matchMedia?.('(pointer: coarse)').matches ?? false;
// A phone or tablet that says it has little in it. Apple's say nothing of their memory, and a number of processors that is not true, so they are only timed.
export const weak = (nav = navigator, touch = finger()) => touch && nav.deviceMemory !== undefined && (nav.deviceMemory <= 2 || nav.hardwareConcurrency <= 4);

// Call it when the game starts. watching: the big screen, where nobody is asked and nothing comes on by itself
export function begin(watching, isWeak = weak) {
  if (said() === null && !watching && !scripted() && isWeak()) byItself();
  mode.on = said() === '1' || said() === 'auto'; return mode.on;
}
export function byItself() { local.setItem(KEY, 'auto'); mode.news = true; }
export function choose(on) { local.setItem(KEY, on ? '1' : '0'); mode.news = false; }

// How many points of the picture there are to one of the page's, each way. In the mode a picture has up to MANY points, and never fewer than 0.6 each way,
// or somebody at the far end of a level would be a smudge.
const MANY = 600000;
export const ratio = (width, height, screen = devicePixelRatio) => Math.min(screen, mode.on ? Math.max(0.6, Math.min(1, Math.sqrt(MANY / (width * height)))) : 1.5);

// Times the pictures at the beginning of a level. tick() is true, once, when they came slower than SLOW for two spells on end.
// 36 ms is less than 28 a second: a phone that saves its battery draws 30, and the mode would not change that.
const SLOW = 36, BUSY = 50, SPELL = 4000, SETTLE = 3000, LONG = 45000; // BUSY: the same while the light of a level is still being worked out
export function timer() {
  let level = null, start = 0, last = 0, from = 0, n = 0, slow = 0;
  return {
    // playing: somebody is in the fight and sees it. busy: the page still works on the level
    tick(now, id, playing, busy) {
      const gap = now - last; last = now;
      if (id !== level) { level = id; start = 0; slow = 0; }
      if (!playing || gap > 1000 || gap <= 0) { n = 0; slow = 0; return false; } // the page was away
      start ||= now; if (now - start < SETTLE || now - start > LONG || mode.on || said() !== null || scripted()) { n = 0; return false; }
      if (!n++) { from = now; return false; }
      if (now - from < SPELL) return false;
      slow = (now - from) / (n - 1) > (busy ? BUSY : SLOW) ? slow + 1 : 0; n = 0; return slow === 2;
    },
  };
}
