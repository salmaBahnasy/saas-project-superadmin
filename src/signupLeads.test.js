import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { leadStageLabel, whatsappLink } from "./lib/signupLeads.js";

describe("incomplete signups", () => {
  it("names where the person stopped", () => {
    assert.equal(leadStageLabel({ stage: "contact" }), "Stopped after name + phone");
    assert.equal(leadStageLabel({ stage: "account" }), "Stopped at company details");
    assert.equal(leadStageLabel({ stage: "account", completedAt: "2026-12-13" }), "Signed up");
  });

  it("opens WhatsApp on the Egyptian number with its country code", () => {
    assert.equal(whatsappLink("01012345678"), "https://wa.me/201012345678");
    assert.equal(whatsappLink("+201012345678"), "https://wa.me/201012345678");
    assert.equal(whatsappLink(""), "");
  });
});
