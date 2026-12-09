/* Node test suite for the Agent Trio planner. No dependencies.
   Run: npm test   (or: node --test tests/) */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const Planner = require("../planner.js");
const TrioAssertions = require("./assertions.js");

const checks = TrioAssertions.run(Planner, assert);
for (const c of checks) {
  test(c.name, () => {
    if (!c.pass) throw new Error(c.error || "check failed");
  });
}
