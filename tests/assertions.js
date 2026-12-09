/* Shared checks for the Agent Trio planner.
   Runs in Node (tests/planner.test.js) and in the browser
   (tests/run-tests.html) from the same code, so both agree. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.TrioAssertions = factory();
}(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var TODAY = new Date("2026-12-09T00:00:00");
  function fest(budget, guests, date) {
    return { type: "college-fest", name: "", date: date || "2026-12-20", budget: budget, guests: guests };
  }
  function run(Planner, assert) {
    var checks = [];
    function check(name, fn) {
      try { fn(); checks.push({ name: name, pass: true }); }
      catch (e) { checks.push({ name: name, pass: false, error: String(e && e.message || e) }); }
    }

    /* 1. Budget split sums exactly to the entered budget */
    check("budget sums exactly: fest 50000, 200 guests", function () {
      var p = Planner.buildPlan(fest(50000, 200), TODAY);
      assert.strictEqual(p.totalCheck, 50000);
      assert.strictEqual(p.budgetOk, true);
      assert.deepStrictEqual(p.cats.map(function (c) { return c.amount; }), [9000, 8000, 16500, 7000, 1500, 3000, 5000]);
    });
    check("budget sums exactly: tiny budget 1000, 5 guests", function () {
      var p = Planner.buildPlan(fest(1000, 5), TODAY);
      assert.strictEqual(p.totalCheck, 1000);
      assert.ok(p.cats.every(function (c) { return c.amount >= 0; }));
    });
    check("budget sums exactly: odd budget 33333, 17 guests", function () {
      var p = Planner.buildPlan(fest(33333, 17), TODAY);
      assert.strictEqual(p.totalCheck, 33333);
    });
    check("budget sums exactly: large budget 1000000, 5000 guests", function () {
      var p = Planner.buildPlan(fest(1000000, 5000), TODAY);
      assert.strictEqual(p.totalCheck, 1000000);
    });
    check("budget sums exactly for every event type", function () {
      Object.keys(Planner.TEMPLATES).forEach(function (t) {
        var p = Planner.buildPlan({ type: t, name: "", date: "2026-12-20", budget: 77777, guests: 123 }, TODAY);
        assert.strictEqual(p.totalCheck, 77777, t);
      });
    });
    check("template budget shares add to 100 for every event type", function () {
      Object.keys(Planner.TEMPLATES).forEach(function (t) {
        var sum = Planner.TEMPLATES[t].budget.reduce(function (s, b) { return s + b[2]; }, 0);
        assert.strictEqual(sum, 100, t);
      });
    });

    /* 2. Schedule: chronological, no overlaps, for every event type */
    check("schedule has no overlaps for every event type", function () {
      Object.keys(Planner.TEMPLATES).forEach(function (t) {
        var r = Planner.verifySchedule(Planner.TEMPLATES[t].schedule);
        assert.strictEqual(r.ok, true, t + ": " + r.problems.join("; "));
      });
    });
    check("fest schedule runs 9 AM to 6 PM in 11 blocks", function () {
      var p = Planner.buildPlan(fest(50000, 200), TODAY);
      assert.strictEqual(p.schedule.length, 11);
      assert.strictEqual(Planner.timeLabel(p.schedule[0][0]), "9:00 AM");
      assert.strictEqual(Planner.timeLabel(p.schedule[10][0] + p.schedule[10][1]), "6:00 PM");
      assert.strictEqual(p.scheduleOk, true);
    });
    check("verifySchedule catches an overlap", function () {
      var r = Planner.verifySchedule([[540, 60, "A", "", "W"], [570, 30, "B", "", "W"]]);
      assert.strictEqual(r.ok, false);
      assert.ok(r.problems.length >= 1);
    });

    /* 3. Checklist: every item has an owner and a due date */
    check("checklist items all have owner and due date", function () {
      var p = Planner.buildPlan(fest(50000, 200), TODAY);
      assert.ok(p.checks.length >= 11);
      p.checks.forEach(function (c) {
        assert.ok(c.owner && c.owner.length > 0);
        assert.ok(c.due instanceof Date && !isNaN(c.due.getTime()));
        assert.ok(c.due <= p.evDate);
      });
    });
    check("checklist is sorted earliest due date first", function () {
      var p = Planner.buildPlan(fest(50000, 200), TODAY);
      for (var i = 1; i < p.checks.length; i++) assert.ok(p.checks[i].due >= p.checks[i - 1].due);
    });

    /* 4. Devil's Advocate: fixes actually change the plan */
    check("Devils Advocate moves money when per guest budget is low", function () {
      var p = Planner.buildPlan(fest(50000, 200), TODAY); // 250 per guest
      assert.strictEqual(p.perHead, 250);
      assert.ok(p.fixes.length >= 1);
      var food = p.cats.filter(function (c) { return /food/i.test(c.name); })[0];
      var draftFood = p.draftCats.filter(function (c) { return /food/i.test(c.name); })[0];
      assert.ok(food.amount > draftFood.amount, "food must rise after the fix");
      assert.strictEqual(food.adjusted, true);
      assert.strictEqual(p.totalCheck, 50000, "total must stay exact after the fix");
    });
    check("Devils Advocate leaves food alone when budget is comfortable", function () {
      var p = Planner.buildPlan(fest(200000, 200), TODAY); // 1000 per guest
      assert.strictEqual(p.fixes.length, 0);
    });
    check("every risk has a fix, and risks are found", function () {
      var p = Planner.buildPlan(fest(50000, 200), TODAY);
      assert.ok(p.risks.length >= 4);
      p.risks.forEach(function (r) {
        assert.ok(r.title && r.detail && r.fix);
        assert.ok(r.sev === "high" || r.sev === "med");
      });
    });
    check("large crowd adds a crowd risk", function () {
      var p = Planner.buildPlan(fest(200000, 500), TODAY);
      assert.ok(p.risks.some(function (r) { return /crowd/i.test(r.title); }));
    });
    check("short lead time adds a lead time risk", function () {
      var p = Planner.buildPlan(fest(50000, 200, "2026-12-11"), TODAY);
      assert.ok(p.risks.some(function (r) { return /lead time/i.test(r.title); }));
    });

    /* 5. Input validation rejects bad input */
    check("validation rejects past date", function () {
      assert.ok(Planner.validateInput(fest(50000, 200, "2026-12-01"), TODAY).length >= 1);
    });
    check("validation accepts today as the date", function () {
      assert.deepStrictEqual(Planner.validateInput(fest(50000, 200, "2026-12-09"), TODAY), []);
    });
    check("validation rejects budget below 1000 and above the cap", function () {
      assert.ok(Planner.validateInput(fest(999, 200), TODAY).length >= 1);
      assert.ok(Planner.validateInput(fest(10000001, 200), TODAY).length >= 1);
    });
    check("validation rejects guests below 5 and above 5000", function () {
      assert.ok(Planner.validateInput(fest(50000, 4), TODAY).length >= 1);
      assert.ok(Planner.validateInput(fest(50000, 5001), TODAY).length >= 1);
    });
    check("validation rejects non whole budget and guests", function () {
      assert.ok(Planner.validateInput(fest(50000.5, 200), TODAY).length >= 1);
      assert.ok(Planner.validateInput(fest(50000, 200.5), TODAY).length >= 1);
    });
    check("validation rejects unknown event type", function () {
      assert.ok(Planner.validateInput({ type: "space-party", name: "", date: "2026-12-20", budget: 50000, guests: 200 }, TODAY).length >= 1);
    });
    check("buildPlan throws on invalid input", function () {
      assert.throws(function () { Planner.buildPlan(fest(10, 200), TODAY); });
    });
    check("validation accepts the edges: 1000 budget, 5 guests, 5000 guests", function () {
      assert.deepStrictEqual(Planner.validateInput(fest(1000, 5), TODAY), []);
      assert.deepStrictEqual(Planner.validateInput(fest(1000, 5000), TODAY), []);
    });

    /* 6. Security: user text is escaped, never raw HTML */
    check("escapeHtml escapes script tags and quotes", function () {
      var out = Planner.escapeHtml('<script>alert("x")</script>');
      assert.ok(out.indexOf("<script>") === -1);
      assert.ok(out.indexOf("&lt;script&gt;") === 0);
    });

    /* 7. Mastermind steps are present and named */
    check("Mastermind steps name all three agents roles", function () {
      var p = Planner.buildPlan(fest(50000, 200), TODAY);
      assert.ok(p.steps.length >= 3);
      assert.ok(p.steps.every(function (s) { return s.agent === "Mastermind" && s.title && s.detail; }));
    });

    return checks;
  }
  return { run: run, TODAY: TODAY };
}));
