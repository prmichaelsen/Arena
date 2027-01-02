// @scry.entry
// id: code.arena-pickup-choice~c2d46283
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:settings", "settings", "topic:pickups", "pickups", "pickup-choice"]
// summary: >
//   What happens in ArenaCraft when you pick up a gun you did not have, by the player's own setting "When you pick up a gun": Switch at once,
//   Switch on next press (the next press of Y, Q, GUN or the wheel within 1 second takes that gun; after that it cycles again) or Don't switch.
//   Also names the button on a controller, by its make, for the hint. Also: pickup-choice.js, arena-switch, auto switch, swap, WINDOW,
//   set-switch, change gun, press Y to use it, Triangle, buttonName.
// rationale: >
//   Cycling through several guns to reach the one just picked up takes too long in a fight, and switching by itself can take the wrong gun away.
// applies: >
//   changing what a pickup does to the gun in hand, changing the change-gun button, naming a controller's button in a hint
// seeded_questions:
//   - "How long do I have to switch to the gun I just picked up in ArenaCraft?"
//   - "Where is the setting for switching to a gun on pickup kept?"
//   - "arena pickup switch next press window"
// @scry.entry.end

export const WINDOW = 1000; // ms after a pickup in which the next press takes that gun

// The setting, kept as `arena-switch`. It was a tick box before, 1 or 0, so those two still mean what they meant.
const KEPT = { now: '1', next: 'next', never: '0' };
export const keptAs = (choice) => KEPT[choice] ?? KEPT.now;
export const chosen = (kept) => (kept === KEPT.never ? 'never' : kept === KEPT.next ? 'next' : 'now');

export function pickupChoice(choice) {
  let fresh = null, until = 0; // the gun that the next press takes, and when that ends
  return {
    get choice() { return choice; },
    set choice(to) { choice = to; fresh = null; },
    // A gun you did not have. Says what to do with it: 'now', 'next' or 'never'. A newer gun starts the time again.
    got(gun, now) { fresh = choice === 'next' ? gun : null; until = now + WINDOW; return choice; },
    // The gun that a press at `now` takes and how much of its time is left, 1 to 0, or null when a press goes on to the next one as usual. What the
    // screen shows (pickup-bar.js) and what the press does are both asked here, so they end at the same moment.
    waiting(now, inHand, usable) { return fresh && now <= until && fresh !== inHand && usable(fresh) ? { gun: fresh, left: Math.min(1, (until - now) / WINDOW) } : null; },
    // The change-gun button was pressed: the gun it takes, or null. Works once.
    press(now, inHand, usable) { const got = this.waiting(now, inHand, usable); fresh = null; return got?.gun ?? null; },
  };
}

// What is printed on a controller's button, for the makes whose buttons we know; '' for the others. The numbers are the browser's standard ones.
const PRINTED = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT'],
  sony: ['Cross', 'Circle', 'Square', 'Triangle', 'L1', 'R1', 'L2', 'R2'],
  nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR'],
};
export function buttonName(id, standard, on) {
  const [kind, i] = on?.[0] ?? [], make = /xbox|xinput|045e/i.test(id) ? 'xbox' : /dualsense|dualshock|playstation|054c/i.test(id) ? 'sony' : /nintendo|joy-con|057e/i.test(id) ? 'nintendo' : '';
  return (standard && kind === 'b' && PRINTED[make]?.[i]) || '';
}
