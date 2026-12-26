// Companies page: filter by when the company was created and by its integrations.
const DAY = 24 * 60 * 60 * 1000;

export const CREATED_FILTERS = [
  { key: "all", label: "Any time" },
  { key: "today", label: "Today" },
  { key: "7d", label: "Last 7 days" },
  { key: "30d", label: "Last 30 days" },
  { key: "90d", label: "Last 90 days" },
];

function startOfToday(now) {
  const day = new Date(now);
  day.setHours(0, 0, 0, 0);
  return day.getTime();
}

export function createdSince(key, now = Date.now()) {
  if (key === "today") return startOfToday(now);
  const days = { "7d": 7, "30d": 30, "90d": 90 }[key];
  return days ? now - days * DAY : null;
}

/** integration: all | none | any | <provider id> */
export function matchesCompanyFilters(row, { created = "all", integration = "all" } = {}, now = Date.now()) {
  const since = createdSince(created, now);
  if (since != null) {
    const at = Date.parse(row?.created_at || "");
    if (!Number.isFinite(at) || at < since) return false;
  }
  const count = Number(row?.integrationsCount) || 0;
  const providers = Array.isArray(row?.integrationProviders) ? row.integrationProviders : [];
  if (integration === "none") return count === 0;
  if (integration === "any") return count > 0;
  if (integration !== "all") return providers.includes(integration);
  return true;
}

/** Providers that appear on at least one company, for the integrations filter. */
export function integrationProviderOptions(rows) {
  const set = new Set();
  for (const row of Array.isArray(rows) ? rows : []) {
    for (const provider of row?.integrationProviders || []) set.add(provider);
  }
  return [...set].sort();
}
