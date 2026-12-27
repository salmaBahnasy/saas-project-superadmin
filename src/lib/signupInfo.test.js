import test from "node:test";
import assert from "node:assert/strict";
import { freeTrialInfo, signupAgeLabel, signupDeviceLabel, signupNetworkLabel } from "./signupInfo.js";

const now = Date.parse("2026-12-27T20:00:00Z");
const ago = (days) => new Date(now - days * 86400000).toISOString();

test("signup age reads like «يوم … شهرين و 5 أيام»", () => {
  assert.equal(signupAgeLabel(ago(0), now), "النهارده");
  assert.equal(signupAgeLabel(ago(1), now), "يوم");
  assert.equal(signupAgeLabel(ago(2), now), "يومين");
  assert.equal(signupAgeLabel(ago(5), now), "5 أيام");
  assert.equal(signupAgeLabel(ago(12), now), "12 يوم");
  assert.equal(signupAgeLabel(ago(30), now), "شهر");
  assert.equal(signupAgeLabel(ago(32), now), "شهر و يومين");
  assert.equal(signupAgeLabel(ago(65), now), "شهرين و 5 أيام");
  assert.equal(signupAgeLabel(ago(83), now), "شهرين و 23 يوم");
  assert.equal(signupAgeLabel(ago(120), now), "4 شهور");
  assert.equal(signupAgeLabel(ago(400), now), "سنة و شهر و 10 أيام");
  assert.equal(signupAgeLabel("nope", now), "—");
});

test("free trial is the first 14 days", () => {
  assert.equal(freeTrialInfo(ago(0), now).label, "فترة تجريبية · فاضل 14 يوم");
  assert.equal(freeTrialInfo(ago(12), now).label, "فترة تجريبية · فاضل يومين");
  assert.equal(freeTrialInfo(ago(13), now).daysLeft, 1);
  assert.equal(freeTrialInfo(ago(14), now), null);
});

test("device and network labels", () => {
  assert.equal(signupDeviceLabel({ device: { kind: "mobile", os: "android", inApp: "facebook" } }), "موبايل · أندرويد · من فيسبوك");
  assert.equal(signupDeviceLabel({ device: { kind: "desktop", os: "windows", inApp: null } }), "كمبيوتر · Windows");
  assert.equal(signupDeviceLabel(null), "—");
  assert.equal(signupNetworkLabel({ ip: "48.45.185.2", country: "US", network: null }), "48.45.185.2 · US");
});
