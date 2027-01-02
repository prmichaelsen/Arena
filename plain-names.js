// @scry.entry
// id: code.arena-plain-names~470b0172
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:loading", "loading", "topic:ad-blocker", "ad-blocker"]
// summary: >
//   Gives ArenaCraft's page files names that say nothing, for a page whose first try to load them failed. /v/<n>-<k>/ serves
//   the same frozen version as /v/<n>/, with beacon.js called f626561636f6e.js and the imports inside written to match. So no
//   address of the first try is used again, and nothing that goes by a file's name can refuse one. Used by server.js. Also:
//   plain-names.js, plain(), named(), written(), ad blocker, tracker blocker, EasyPrivacy, bad cached copy, cache busting.
// rationale: >
//   One file that a browser refuses, or holds a bad copy of, stops the whole game, and a reload asks for the same address.
// applies: >
//   changing how the page's files are served, writing an import in public/ in another style, the game's files do not arrive
// seeded_questions:
//   - "What is /v/<n>-1/ on the Arena server?"
//   - "How does ArenaCraft load when an ad blocker refuses a file?"
//   - "arena neutral file names retry"
// @scry.entry.end
//
// server.js loads this once: a change here only counts after the server has been started again.
export const plain = (name) => `f${Buffer.from(name.replace(/\.js$/, '')).toString('hex')}.js`;
// the file's own name; one that is not plain stays as it is
export const named = (name) => (/^f(?:[0-9a-f]{2})+\.js$/.test(name) ? `${Buffer.from(name.slice(1, -3), 'hex')}.js` : name);
// a file's text with the plain names of what it imports from beside it
export const written = (text) => text.replace(/(\bfrom\s*|\bimport\s*\(?\s*)(['"])\.\/([\w.-]+\.js)\2/g, (_, before, q, name) => `${before}${q}./${plain(name)}${q}`);
