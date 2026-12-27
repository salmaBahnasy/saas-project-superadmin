import test from "node:test";
import assert from "node:assert/strict";
import { signupAgeLabel, signupDeviceLabel, signupNetworkLabel } from "./signupInfo.js";

const now = Date.parse("2026-12-27T20:00:00Z");
const ago = (days) => new Date(now - days * 86400000).toISOString();

test("signup age reads like «1 يوم … شهر و 2 يوم … 2 شهر»", () => {
  assert.equal(signupAgeLabel(ago(0), now), "النهارده");
  assert.equal(signupAgeLabel(ago(1), now), "1 يوم");
  assert.equal(signupAgeLabel(ago(14), now), "14 يوم");
  assert.equal(signupAgeLabel(ago(30), now), "شهر");
  assert.equal(signupAgeLabel(ago(32), now), "شهر و 2 يوم");
  assert.equal(signupAgeLabel(ago(60), now), "2 شهر");
  assert.equal(signupAgeLabel(ago(375), now), "سنة و 15 يوم");
  assert.equal(signupAgeLabel(ago(400), now), "سنة و شهر و 10 يوم");
  assert.equal(signupAgeLabel("nope", now), "—");
});

test("device and network labels", () => {
  assert.equal(signupDeviceLabel({ device: { kind: "mobile", os: "android", inApp: "facebook" } }), "موبايل · أندرويد · من فيسبوك");
  assert.equal(signupDeviceLabel({ device: { kind: "desktop", os: "windows", inApp: null } }), "كمبيوتر · Windows");
  assert.equal(signupDeviceLabel(null), "—");
  assert.equal(signupNetworkLabel({ ip: "48.45.185.2", country: "US", network: null }), "48.45.185.2 · US");
});
