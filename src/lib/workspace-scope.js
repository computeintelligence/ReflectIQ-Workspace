// Which workspace the app is currently speaking for. The menu selector sets it,
// and every list of files, documents and chats reads it, so switching workspace
// shows that workspace's work. It is a module value rather than a React context
// because the data layer (`src/api/backend.js`) is not a component: it is called
// from editors, dialogs and plain functions that have no hook in reach.

let activeId = null;
let markReady;
let ready = new Promise((resolve) => {
  markReady = resolve;
});
const listeners = new Set();

export function getActiveWorkspaceId() {
  return activeId;
}

export function setActiveWorkspaceId(id) {
  const next = id || null;
  if (next === activeId) return;
  activeId = next;
  if (next) markReady(next);
  for (const listener of listeners) listener(next);
}

export function onWorkspaceChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// The first list of files can load before the workspace query has answered. It
// waits for the answer rather than showing everything the person owns, and gives
// up after a moment so a workspace that never resolves can't hang a page.
export async function whenWorkspaceId() {
  if (activeId) return activeId;
  const fallback = new Promise((resolve) => setTimeout(() => resolve(null), 2500));
  return (await Promise.race([ready, fallback])) || getActiveWorkspaceId();
}
