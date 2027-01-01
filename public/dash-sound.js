// On the dev copy only: a setting to pick what your own Dash Beam sounds like, to choose the game's sound by. Everywhere else the
// setting is not there, no file is fetched, and the dash sounds as it always did. Other people's dashes keep the present sound.
// The files are in assets/dash/, cut to a dash and equally loud; how they were made is in agent/design/mocks/dash-sounds/originals.
export const PRESENT = 'present'; // the synthesised one: sfx.dash in game.js
export const DASHES = [
  { id: PRESENT, name: 'Present sound' },
  { id: 'blade', name: 'Blade rush' }, // blade, void, crossbow and flare: ElevenLabs sound effects
  { id: 'void', name: 'Void snap' },
  { id: 'crossbow', name: 'Crossbow' },
  { id: 'flare', name: 'White flare' },
  { id: 'glass', name: 'Black glass' }, // glass, phase, rip and comet: Stable Audio 2.5 on Replicate
  { id: 'phase', name: 'Phase zap' },
  { id: 'rip', name: 'Silk rip' },
  { id: 'comet', name: 'Comet' },
];
export const dashFile = (id) => `/assets/dash/${id}.wav`;
export const onTrial = (host) => ['dev.arena.us.org', 'localhost', '127.0.0.1'].includes(host);

// beside: the row of Settings it comes after. get(id, url): fetches one, a promise. clip(id): plays one, false if it is not here.
// hear(): a dash of your own, to hear a pick by.
export function dashSound({ beside, get, clip, hear, host = location.hostname, kept = localStorage }) {
  beside.ownerDocument.getElementById('set-dash-sound')?.closest('label').remove(); // from before the code was swapped
  if (!onTrial(host)) return { load() {}, play: () => false };
  const known = (x) => (DASHES.some((s) => s.id === x) ? x : PRESENT), asked = new Map();
  let mine = known(kept.getItem('arena-dash-sound'));
  const load = async (id = mine) => {
    if (id === PRESENT) return;
    if (!asked.has(id)) asked.set(id, get(id, dashFile(id)).catch((e) => { asked.delete(id); console.error(`dash sound ${id} not loaded`, e); }));
    await asked.get(id);
  };
  const doc = beside.ownerDocument, row = doc.createElement('label'), name = doc.createElement('span'), small = doc.createElement('small'), select = doc.createElement('select');
  small.textContent = '(your own; only on dev)'; name.append('Dash Beam sound ', small); select.id = 'set-dash-sound';
  select.append(...DASHES.map((s) => { const o = doc.createElement('option'); o.value = s.id; o.textContent = s.name; return o; })); select.value = mine;
  select.onchange = async () => { const id = mine = known(select.value); kept.setItem('arena-dash-sound', id); await load(id); if (id === mine) hear(); };
  row.append(name, select); beside.after(row);
  return { load, play: () => mine !== PRESENT && clip(mine) }; // false: the caller plays the present sound
}
