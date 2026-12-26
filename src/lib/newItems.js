// "New since you last looked" for the sidebar badges (Companies, Incomplete signups).
// Last visit is kept per platform admin in this browser.
const KEY = "platform.lastSeen.v1";
export const NEW_ITEMS_EVENT = "platform:last-seen";
const DAY = 24 * 60 * 60 * 1000;

function storageKey(userId) {
  return `${KEY}:${userId || "me"}`;
}

function readAll(userId) {
  try {
    return JSON.parse(localStorage.getItem(storageKey(userId)) || "{}") || {};
  } catch {
    return {};
  }
}

/** When the admin last opened this section; the first time counts the last 24 hours as new. */
export function getLastSeen(section, userId, now = Date.now()) {
  const value = Date.parse(readAll(userId)[section] || "");
  return Number.isFinite(value) ? value : now - DAY;
}

export function markSeen(section, userId, at = Date.now()) {
  try {
    const all = readAll(userId);
    all[section] = new Date(at).toISOString();
    localStorage.setItem(storageKey(userId), JSON.stringify(all));
  } catch { /* private mode: badges just stay */ }
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(NEW_ITEMS_EVENT, { detail: { section } }));
}

export function isNewSince(row, since, field = "created_at") {
  const value = Date.parse(row?.[field] || row?.createdAt || "");
  return Number.isFinite(value) && value > since;
}

export function countNewSince(rows, since, field = "created_at") {
  return (Array.isArray(rows) ? rows : []).filter((row) => isNewSince(row, since, field)).length;
}
