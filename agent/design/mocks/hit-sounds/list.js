// The candidates, by family. `file` is <file>.wav in this folder. `made`: how it was made.
// The recorded ones (originals/generate.py) go in front of the synthesised ones once they exist.
export const FAMILIES = [
  { id: 'ballistic', name: 'Ballistic', guns: 'Assault rifle, shotgun, railgun, sniper', feel: 'A hard tick or thwack.', scene: 'five shots of the assault rifle, three of them hits', sounds: [
    ['ballistic-1', 'Armour crack', 'A dry crack with a tight thwack under it.'],
    ['ballistic-2', 'Steel tick', 'A short, bright tick off a metal plate.'],
    ['ballistic-3', 'Mousetrap', 'A woody snap with a small knock.']] },
  { id: 'energy', name: 'Energy', guns: 'Plasma gun, energy laser, the hover bike\'s bolts', feel: 'A sizzle or a zap.', scene: 'five bolts of the plasma gun, three of them hits', sounds: [
    ['energy-1', 'Sizzle', 'A quick electric sizzle that spits and dies.'],
    ['energy-2', 'Spark', 'A buzzing zap that drops fast in pitch.'],
    ['energy-3', 'Glass shield', 'A glassy chirp with a fizz on top.']] },
  { id: 'beam', name: 'Beam', guns: 'Range Beam', feel: 'A soft tick, at most four a second while the beam stays on someone.', scene: 'the Range Beam held on someone for a second and a half', sounds: [
    ['beam-1', 'Geiger tick', 'A small, round, dry click.'],
    ['beam-2', 'Droplet', 'A clean little blip that rises.'],
    ['beam-3', 'Relay', 'A short, muted buzz.']] },
  { id: 'explosive', name: 'Explosive', guns: 'Rocket, grenades, Seismic Pulse, exploding crates, the buggy\'s cannon', feel: 'A deep thud.', scene: 'a rocket going off, with a hit', sounds: [
    ['explosive-1', 'Chest thud', 'One deep thump.'],
    ['explosive-2', 'Boom and debris', 'A thump with crumbs falling after it.'],
    ['explosive-3', 'Stopped drum', 'A big drum, struck once and held still.']] },
  { id: 'impact', name: 'Impact', guns: 'Dash beam, gravity gun, being run over', feel: 'A heavy body slam.', scene: 'a dash that ends in a hit', sounds: [
    ['impact-1', 'Body slam', 'A heavy smack, then a short crunch.'],
    ['impact-2', 'Metal fist', 'A hollow clang on top of a thump.'],
    ['impact-3', 'Magnets', 'Two hard clunks, close together.']] },
];
export const made = (file) => /-r\d$/.test(file) ? 'Recorded: Stable Audio 2.5' : 'Synthesised';
