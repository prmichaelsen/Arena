// @scry.entry
// id: code.arena-weapon-kits~b73dccce
// kind: code
// status: active
// weight: 0.65
// tags: ["topic:arena", "arena", "topic:weapon-kits", "weapon-kits", "topic:match-modes", "match-modes", "shotty-snipers", "instagib"]
// summary: >
//   The Weapons setting of an ArenaCraft match, which goes with any match mode and any level: Normal, Shotty Snipers (everyone has the shotgun and the
//   sniper rifle, and nothing else lies on the map) and Instagib (everyone has the railgun, one hit kills, no health on the map). A kit
//   changes the level that server and page play on: its guns, its pickups and whether vehicles shoot. noVehicleGuns() is the line that tells a
//   driver why theirs does not ("No vehicle guns in Instagib"). Also: NO GUN, buggy will not fire, weapons modifier, kits.js, KITS,
//   outfit(), Railgun Insta-kill (the old name of Instagib), insta, shoddy snipers, one-hit kill, loadout, no health packs, no other weapons, set-kit.
// rationale: >
//   Both sides read guns and pickups from the level, so a changed level is enough for the menu, the keys, the guide, the bots and the rules.
// applies: >
//   adding a set of weapons for a match, changing what people start with, changing what lies on the map in Shotty Snipers or Instagib,
//   a buggy or hover bike does not fire
// seeded_questions:
//   - "How do I add another weapons modifier to ArenaCraft?"
//   - "What is left on the map in Instagib?"
//   - "Do vehicles shoot in Shotty Snipers?"
//   - "Why does the buggy not fire in my match?"
//   - "arena shotty snipers instagib kits"
// @scry.entry.end
import { SICK_GUN } from './modes.js';

// The guns a match is played with, beside its mode and its level. `guns`: what everyone has from the start, in the order of their keys,
// with endless shots; no gun lies on the map then, and vehicles only drive. `health: false`: no health on the map either.
// `kills`: one hit with that gun kills, whatever anyone's health, a Titan too. Power-ups stay. What bots make of it is in bot-kit.js.
export const KITS = {
  normal: { name: 'Normal', about: 'Every gun and pickup the level has.' },
  shotty: { name: 'Shotty Snipers', guns: ['shotgun', 'sniper'], about: 'Everyone has the shotgun and the sniper rifle, with endless shots. There are no other guns.' },
  insta: { name: 'Instagib', guns: ['rail'], kills: 'rail', health: false, about: 'Everyone has the railgun and nothing else. One hit kills, and there are no health packs.' },
};
// Why vehicles do not shoot in this match, for the place on the screen where the name of their gun would stand.
export const noVehicleGuns = (id) => (isKit(id) && KITS[id].guns ? `No vehicle guns in ${KITS[id].name}` : 'No vehicle guns on this level');
export const isKit = (id) => typeof id === 'string' && Object.hasOwn(KITS, id);

// A level as it is played with a kit. With Normal it is the level itself.
export function outfit(level, id) {
  const kit = KITS[id]; if (!kit?.guns) return level;
  const gun = (k) => { const { ammo, ...w } = level.weapons[k]; return k === kit.kills ? { ...w, damage: 1000, kills: true, how: 'Left-click to fire. One hit kills, at any distance.' } : w; };
  return { ...level, carGuns: false, unlisted: { [SICK_GUN]: level.weapons[SICK_GUN] }, weapons: Object.fromEntries(kit.guns.map((k) => [k, gun(k)])), items: level.items.filter((it) => it.power || (!it.gun && kit.health !== false)) };
}
