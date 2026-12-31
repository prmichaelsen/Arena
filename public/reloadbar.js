// The reload bar under the gun's name, at the bottom of the screen. It has the colour of the gun you hold, from the gun's
// own `colour` in the weapon data. Three states go on top of it, the first that holds:
//   charge   a gun being charged: every colour, and at full it flashes (the .rainbow rules in index.html)
//   dry      an automatic gun that ran empty and can't fire until its bar is full: red with dark stripes, pulsing.
//            The stripes tell it from a red gun, such as the sniper, whose bar is plain red.
//   boost    Overdrive: gold with a glow round the bar. The glow tells it from a yellow gun, such as the shotgun.
export const PLAIN = 0x00e5ff, RED = '#ff5050', GOLD = '#ffc21f'; // PLAIN: a gun without a colour
export const css = (n) => `#${n.toString(16).padStart(6, '0')}`;

export function look(gun, { charge = null, dry = false, boost = false } = {}) {
  if (charge !== null) return { state: charge >= 1 ? 'rainbow full' : 'rainbow', colour: css(gun?.colour ?? PLAIN) };
  if (dry) return { state: 'dry', colour: RED };
  if (boost) return { state: 'boost', colour: GOLD };
  return { state: '', colour: css(gun?.colour ?? PLAIN) };
}

// `fill`: how full the bar is, 0 to 1
export function paint(el, gun, fill, states) {
  const { state, colour } = look(gun, states), bar = el.firstElementChild.style;
  if (el.className !== state) el.className = state;
  el.style.setProperty('--fill', colour);
  if (states?.charge != null) el.style.setProperty('--whole', `${100 / Math.max(0.01, states.charge)}%`); // the colours span the whole bar, not only the part that is filled
  bar.width = `${100 * fill}%`;
}
