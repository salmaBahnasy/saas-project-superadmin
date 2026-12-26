import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { matchesCompanyFilters, integrationProviderOptions, createdSince } from "./lib/companyFilters.js";
import { countNewSince, isNewSince } from "./lib/newItems.js";

const NOW = Date.parse("2026-12-26T18:00:00.000Z");
const rows = [
  { id: "a", created_at: "2026-12-26T10:00:00.000Z", integrationsCount: 0, integrationProviders: [] },
  { id: "b", created_at: "2026-12-20T10:00:00.000Z", integrationsCount: 2, integrationProviders: ["bosta", "shopify"] },
  { id: "c", created_at: "2026-10-01T10:00:00.000Z", integrationsCount: 1, integrationProviders: ["easyorders"] },
];

describe("companies filters and new badges", () => {
  it("filters by created period", () => {
    assert.deepEqual(rows.filter((r) => matchesCompanyFilters(r, { created: "7d" }, NOW)).map((r) => r.id), ["a", "b"]);
    assert.deepEqual(rows.filter((r) => matchesCompanyFilters(r, { created: "all" }, NOW)).length, 3);
    assert.equal(createdSince("all", NOW), null);
  });

  it("filters by integrations", () => {
    assert.deepEqual(rows.filter((r) => matchesCompanyFilters(r, { integration: "none" }, NOW)).map((r) => r.id), ["a"]);
    assert.deepEqual(rows.filter((r) => matchesCompanyFilters(r, { integration: "any" }, NOW)).map((r) => r.id), ["b", "c"]);
    assert.deepEqual(rows.filter((r) => matchesCompanyFilters(r, { integration: "shopify" }, NOW)).map((r) => r.id), ["b"]);
    assert.deepEqual(integrationProviderOptions(rows), ["bosta", "easyorders", "shopify"]);
  });

  it("counts companies and signups created after the last visit", () => {
    const since = Date.parse("2026-12-25T00:00:00.000Z");
    assert.equal(countNewSince(rows, since), 1);
    assert.equal(isNewSince({ createdAt: "2026-12-26T00:00:00.000Z" }, since), true);
  });
});
