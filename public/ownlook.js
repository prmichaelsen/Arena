// The page keeps its own colours. Dark Reader and extensions like it repaint a page's light backgrounds dark, and the crosshair
// is one: it came out rgb(24,26,27) with black edges, whatever white we gave it (2026-12-31). They leave a page alone that
// carries this mark. index.html has it from the start; this gives it to a page that was already open when the game updated.
export function ownLook(doc = document) {
  if (doc.querySelector('meta[name="darkreader-lock"]')) return;
  const lock = doc.createElement('meta'); lock.name = 'darkreader-lock'; doc.head.append(lock);
}
