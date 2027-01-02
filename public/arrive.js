// @scry.entry
// id: code.arena-arrive~c4571587
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arena", "arena", "topic:loading", "loading", "topic:ad-blocker", "ad-blocker", "topic:cache", "cache"]
// summary: >
//   Fetches the game's code for ArenaCraft's page. When a file of a version does not arrive, it asks at once for the same
//   version under other addresses and plain file names (/v/<n>-<k>/, plain-names.js), with a new k after each time that fails
//   too, and can say which files are missing. main.js uses it for the first load and for updates. Also: arrive.js, arrive(),
//   missing(), Failed to fetch dynamically imported module, the game's files did not arrive, retry import, arena-try.
// rationale: >
//   A browser does not ask twice for a module that failed, and its message names game.js whichever file it was. On
//   2027-01-02 an address refused by name kept the game away through every reload.
// applies: >
//   changing how the page loads the game, a player's page says the files did not arrive, adding a retry to an import
// seeded_questions:
//   - "What does ArenaCraft's page do when one of its files does not load?"
//   - "Why does a private window work and the main browser not?"
//   - "arena failed to fetch dynamically imported module retry"
// @scry.entry.end
// No imports in here: it has to work when other files do not arrive.
const FIRST = 'f67616d65.js'; // game.js, as plain-names.js writes it
let count = 1; // which other address is next; kept in the tab, so that a reload does not ask for one that failed
const next = () => { try { return +sessionStorage.getItem('arena-try') || count; } catch { return count; } };
const skip = (k) => { count = k + 1; try { sessionStorage.setItem('arena-try', count); } catch { /* blocked: counted until the page is loaded again */ } };

export async function arrive(v, get = (url) => import(url)) {
  try { return await get(`/v/${v}/game.js`); } catch (e) {
    const k = next(); console.warn('a file of the game did not arrive, so all are asked for again under other names', e);
    try { return await get(`/v/${v}-${k}/${FIRST}`); } catch (e2) { skip(k); throw e2; }
  }
}

// The files of a version that do not come, by name. The browser's own message only ever names game.js.
export async function missing(v, ask = (url) => fetch(url)) {
  const seen = new Set(), lost = [];
  const look = async (url) => {
    if (seen.has(url)) return; seen.add(url);
    let text; try { const r = await ask(url); if (!r.ok) throw new Error(r.status); text = await r.text(); } catch { lost.push(url.split('/').at(-1)); return; }
    await Promise.all([...text.matchAll(/\bfrom\s*['"](\.\.?\/[^'"]+|three|three\/addons\/[^'"]+)['"]/g)].map(([, f]) => look(f === 'three' ? '/three/build/three.module.js'
      : f.startsWith('three/') ? f.replace('three/addons/', '/three/examples/jsm/') : new URL(f, `http://x${url}`).pathname)));
  };
  await look(`/v/${v}/game.js`); return lost.sort();
}
