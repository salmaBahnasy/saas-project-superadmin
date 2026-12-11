import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { filterCompanies, normalizeProduct, productLabel, summarizeCompanies } from "./products.js";

const rows = [
  { name: "Enaya", slug: "enaya", product: "modeer", account_status: "active" },
  { name: "Nova", slug: "nova", product: "whatsapp", account_status: "pending" },
  { name: "Old", slug: "old", is_active: false },
];

describe("super admin products", () => {
  it("defaults unknown products to Modeer", () => {
    assert.equal(normalizeProduct(undefined), "modeer");
    assert.equal(productLabel("whatsapp"), "Modeer WhatsApp");
  });

  it("counts companies by product and status", () => {
    assert.deepEqual(summarizeCompanies(rows), {
      total: 3, modeer: 2, whatsapp: 1, active: 1, pending: 1, suspended: 1,
    });
  });

  it("filters by product, status and search", () => {
    assert.deepEqual(filterCompanies(rows, { product: "whatsapp" }).map((r) => r.slug), ["nova"]);
    assert.deepEqual(filterCompanies(rows, { status: "suspended" }).map((r) => r.slug), ["old"]);
    assert.deepEqual(filterCompanies(rows, { product: "modeer", query: "ENA" }).map((r) => r.slug), ["enaya"]);
  });
});
