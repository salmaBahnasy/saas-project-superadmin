import { test } from "node:test";
import assert from "node:assert/strict";
import { followUpDue, matchesFollowupFilter, optionLabel, RESPONSE_OPTIONS } from "./companyFollowup.js";

const NOW = new Date(2026, 11, 30, 13, 0, 0);

test("follow-up date is overdue, today or upcoming", () => {
  assert.equal(followUpDue({ followUpOn: "2026-12-29" }, NOW), "overdue");
  assert.equal(followUpDue({ followUpOn: "2026-12-30" }, NOW), "today");
  assert.equal(followUpDue({ followUpOn: "2027-01-02" }, NOW), "upcoming");
  assert.equal(followUpDue({}, NOW), null);
});

test("follow-up filters", () => {
  const due = { followup: { followUpOn: "2026-12-30", response: "needs_demo" } };
  const fresh = { followup: {} };
  assert.equal(matchesFollowupFilter(due, "due", NOW), true);
  assert.equal(matchesFollowupFilter(fresh, "due", NOW), false);
  assert.equal(matchesFollowupFilter(fresh, "none", NOW), true);
  assert.equal(matchesFollowupFilter(due, "response:needs_demo", NOW), true);
  assert.equal(matchesFollowupFilter(due, "registration:trial", NOW), false);
  assert.equal(optionLabel(RESPONSE_OPTIONS, "integrated"), "تم الربط والانتجريشن");
});
