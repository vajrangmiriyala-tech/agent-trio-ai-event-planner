/* Browser test page runner for the Agent Trio app v4.
   No inline script: this file is loaded by tests/run-tests.html.
   Runs the same shared checks as npm test and the live runner in the
   app, from tests/assertions.js, against the same planner.js. */
(function () {
  "use strict";
  var assert = {
    strictEqual: function (a, b, m) { if (a !== b) throw new Error((m || "") + " expected " + b + ", got " + a); },
    deepStrictEqual: function (a, b, m) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || "") + " values differ"); },
    ok: function (v, m) { if (!v) throw new Error(m || "expected a true value"); },
    throws: function (fn) { var threw = false; try { fn(); } catch (e) { threw = true; } if (!threw) throw new Error("expected a throw"); }
  };
  var checks = TrioAssertions.run(Planner, assert);
  var passed = checks.filter(function (c) { return c.pass; }).length;
  document.getElementById("summary").textContent = passed + " of " + checks.length + " tests passed.";
  document.getElementById("summary").setAttribute("role", "status");
  var ul = document.getElementById("results");
  checks.forEach(function (c) {
    var li = document.createElement("li");
    li.className = c.pass ? "pass" : "fail";
    li.textContent = (c.pass ? "PASS " : "FAIL ") + c.name + (c.pass ? "" : " - " + c.error);
    ul.appendChild(li);
  });
})();
