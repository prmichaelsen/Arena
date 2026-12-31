// Two looks for the light of the Dash Beam, to compare while playing: Settings, or the L key. Each player picks one, the server passes it on
// (`look` in the list of who is here), and everyone sees it on that player's gun. What the gun does is the same in both.
// How they are drawn: launcher.js for the blades, dash.js for what they leave behind.
export const LOOKS = { light: 'Blue-white light', dark: 'Black, glows white' }, USUAL = 'light';
export const lookOf = (x) => (typeof x === 'string' && Object.hasOwn(LOOKS, x) ? x : USUAL);
export const isDark = (x) => x === 'dark';

// My own pick. select: the row in Settings; tell(message) to the server; said(name): it was changed with the key.
export function dashLook({ select, tell, said, kept = localStorage }) {
  let mine = lookOf(kept.getItem('arena-dash-look'));
  const set = (x) => { mine = lookOf(x); kept.setItem('arena-dash-look', mine); select.value = mine; send(); }, send = () => tell({ t: 'look', dash: mine });
  select.replaceChildren(...Object.entries(LOOKS).map(([id, name]) => new Option(name, id))); select.value = mine; select.onchange = () => set(select.value);
  return { send, get dark() { return isDark(mine); }, other() { set(isDark(mine) ? 'light' : 'dark'); said(LOOKS[mine]); } };
}
