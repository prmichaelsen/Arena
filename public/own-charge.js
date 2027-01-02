// How full your own gun is, on every gun that shows it to you: the one in front of you in first person, and in third person the one in
// your soldier's hands, with the machine on their back if the gun has one (haul in guns.js). Only for yourself: nobody else's gun changes.
// gun: a holder of guns.js. mine(): the userData of your own soldier, which is there only while you are seen.
export function ownCharge(gun, mine) {
  return (v) => { const u = mine(); for (const h of [gun, u?.body?.held ?? u?.held, u?.rig]) h?.charge(v); };
}
