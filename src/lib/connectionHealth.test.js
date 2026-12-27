import test from "node:test";
import assert from "node:assert/strict";
import { brokenIntegrationsBadge, brokenReason } from "./connectionHealth.js";

test("broken connection reason and list badge", () => {
  assert.match(brokenReason({ status: "broken", code: "SHOPIFY_CREDENTIALS_INVALID" }), /شوبيفاي رفض/);
  assert.equal(brokenReason({ status: "broken", code: "X", detail: "boom" }), "boom");
  assert.equal(brokenReason({ status: "ok" }), null);
  assert.equal(brokenIntegrationsBadge(["shopify"]), "ربط شوبيفاي واقف");
  assert.equal(brokenIntegrationsBadge(["shopify", "bosta"]), "2 ربط واقفين");
  assert.equal(brokenIntegrationsBadge([]), null);
});
