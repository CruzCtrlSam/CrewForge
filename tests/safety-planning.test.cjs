const test = require("node:test");
const assert = require("node:assert/strict");
const { monthlySafetyTopics, walkthroughChecks, walkthroughStatus, walkthroughResultRows } = require("../safety-planning.js");

test("monthly calendar tracks all 12 requested topics in order", () => {
  assert.equal(monthlySafetyTopics.length, 12);
  assert.equal(monthlySafetyTopics[0][0], "January");
  assert.match(monthlySafetyTopics[1][2], /Personal Protective Equipment/);
  assert.match(monthlySafetyTopics[8][2], /as needed/);
  assert.match(monthlySafetyTopics[9][2], /authorized, affected and other/);
  assert.match(monthlySafetyTopics[11][2], /hot work/);
});

test("walkthrough retains all seven categories and separates open, overdue and closed actions", () => {
  assert.equal(walkthroughChecks.length, 7);
  const check = { id:"fire", answer:"issue", finding:"Sample finding", action:"Sample action", owner:"Sample owner", due:"2027-01-10" };
  assert.equal(walkthroughStatus([check], "2027-01-10"), "Open actions");
  assert.equal(walkthroughStatus([check], "2027-01-11"), "Overdue actions");
  const closed = { ...check, closedAt:"2027-01-11", closedBy:"Sample inspector", resolution:"Resolved" };
  assert.equal(walkthroughStatus([closed], "2027-01-11"), "Actions closed");
  assert.match(walkthroughResultRows({ walkthrough:{ checks:[closed] } })[0][1], /Sample finding.*Sample action.*Resolved/);
});
