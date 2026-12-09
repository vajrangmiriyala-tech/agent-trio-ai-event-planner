/* Shared checks for the Agent Trio planner v4.
   Runs in Node (tests/planner.test.js, via `npm test`) and in the browser
   (tests/run-tests.html, and live inside the app itself) from the same
   code, so all three agree. Fixed "today" is 2026-12-09, so date maths
   never depends on the clock of the machine running them. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.TrioAssertions = factory();
}(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var TODAY = new Date("2026-12-09T00:00:00");
  var DEMO = { type: "college-fest", name: "", date: "2026-12-20", budget: 50000, guests: 200 };
  var WEDDING = { type: "wedding", name: "", date: "2027-01-15", budget: 200000, guests: 300 };
  function fest(budget, guests, date) {
    return { type: "college-fest", name: "", date: date || "2026-12-20", budget: budget, guests: guests };
  }
  function input(type, budget, guests, date) {
    return { type: type, name: "", date: date || "2026-12-20", budget: budget, guests: guests };
  }
  function byName(cats, pattern) {
    return cats.filter(function (c) { return pattern.test(c.name); })[0];
  }
  function run(Planner, assert) {
    var checks = [];
    function check(name, fn) {
      try { fn(); checks.push({ name: name, pass: true }); }
      catch (e) { checks.push({ name: name, pass: false, error: String(e && e.message || e) }); }
    }

    /* 1. Budget split sums exactly to the entered budget (12 checks) */
    check("budget: demo lines are exactly 9000, 8000, 16500, 7000, 1500, 3000, 5000", function () {
      var p = Planner.buildPlan(DEMO, TODAY);
      assert.deepStrictEqual(p.cats.map(function (c) { return c.amount; }), [9000, 8000, 16500, 7000, 1500, 3000, 5000]);
    });
    check("budget: demo sums exactly to Rs. 50,000", function () {
      var p = Planner.buildPlan(DEMO, TODAY);
      assert.strictEqual(p.totalCheck, 50000);
      assert.strictEqual(p.budgetOk, true);
      assert.strictEqual(p.draftTotal, 50000);
    });
    check("budget: tiny budget Rs. 1,000 sums exactly", function () {
      var p = Planner.buildPlan(fest(1000, 5), TODAY);
      assert.strictEqual(p.totalCheck, 1000);
      assert.ok(p.cats.every(function (c) { return c.amount >= 0; }));
    });
    check("budget: odd budget Rs. 33,333 sums exactly", function () {
      var p = Planner.buildPlan(fest(33333, 17), TODAY);
      assert.strictEqual(p.totalCheck, 33333);
    });
    check("budget: large budget Rs. 10,00,000 sums exactly", function () {
      var p = Planner.buildPlan(fest(1000000, 5000), TODAY);
      assert.strictEqual(p.totalCheck, 1000000);
    });
    check("budget: maximum budget Rs. 1,00,00,000 sums exactly", function () {
      var p = Planner.buildPlan(fest(10000000, 5000), TODAY);
      assert.strictEqual(p.totalCheck, 10000000);
    });
    check("budget: sums exactly for every event type at Rs. 77,777", function () {
      Object.keys(Planner.TEMPLATES).forEach(function (t) {
        var p = Planner.buildPlan(input(t, 77777, 123), TODAY);
        assert.strictEqual(p.totalCheck, 77777, t);
      });
    });
    check("budget: template shares add to 100 for every event type", function () {
      Object.keys(Planner.TEMPLATES).forEach(function (t) {
        var sum = Planner.TEMPLATES[t].budget.reduce(function (s, b) { return s + b[2]; }, 0);
        assert.strictEqual(sum, 100, t);
      });
    });
    check("budget: odd amounts 1001, 1003, 1013, 9999, 10007 all sum exactly", function () {
      [1001, 1003, 1013, 9999, 10007].forEach(function (b) {
        assert.strictEqual(Planner.buildPlan(fest(b, 50), TODAY).totalCheck, b, "budget " + b);
      });
    });
    check("budget: last category takes the exact remainder", function () {
      var cats = Planner.splitBudget(Planner.TEMPLATES["college-fest"], 1001);
      var rest = cats.slice(0, -1).reduce(function (s, c) { return s + c.amount; }, 0);
      assert.strictEqual(cats[cats.length - 1].amount, 1001 - rest);
      assert.strictEqual(Planner.budgetTotal(cats), 1001);
      assert.strictEqual(Planner.verifyBudget(cats, 1001), true);
    });
    check("budget: minimum budget has no negative line for any event type", function () {
      Object.keys(Planner.TEMPLATES).forEach(function (t) {
        var p = Planner.buildPlan(input(t, 1000, 5), TODAY);
        assert.strictEqual(p.totalCheck, 1000, t);
        assert.ok(p.cats.every(function (c) { return c.amount >= 0; }), t);
      });
    });
    check("budget: per guest cost is floored (250 for demo, 1960 for 33333/17)", function () {
      assert.strictEqual(Planner.buildPlan(DEMO, TODAY).perHead, 250);
      assert.strictEqual(Planner.buildPlan(fest(33333, 17), TODAY).perHead, 1960);
      assert.strictEqual(Planner.buildPlan(fest(1000, 5000), TODAY).perHead, 0);
    });

    /* 2. Schedule: chronological, no overlaps, for every event type (10 checks) */
    check("schedule: no overlaps for every event type", function () {
      Object.keys(Planner.TEMPLATES).forEach(function (t) {
        var r = Planner.verifySchedule(Planner.TEMPLATES[t].schedule);
        assert.strictEqual(r.ok, true, t + ": " + r.problems.join("; "));
      });
    });
    check("schedule: demo runs 9 AM to 6 PM in 11 blocks", function () {
      var p = Planner.buildPlan(DEMO, TODAY);
      assert.strictEqual(p.schedule.length, 11);
      assert.strictEqual(Planner.timeLabel(p.schedule[0][0]), "9:00 AM");
      assert.strictEqual(Planner.timeLabel(p.schedule[10][0] + p.schedule[10][1]), "6:00 PM");
      assert.strictEqual(p.scheduleOk, true);
    });
    check("schedule: verifySchedule catches an overlap", function () {
      var r = Planner.verifySchedule([[540, 60, "A", "", "W"], [570, 30, "B", "", "W"]]);
      assert.strictEqual(r.ok, false);
      assert.ok(r.problems.length >= 1);
    });
    check("schedule: verifySchedule catches out-of-order blocks", function () {
      var r = Planner.verifySchedule([[600, 30, "B", "", "W"], [540, 30, "A", "", "W"]]);
      assert.strictEqual(r.ok, false);
    });
    check("schedule: verifySchedule catches a zero-length block", function () {
      var r = Planner.verifySchedule([[540, 0, "A", "", "W"], [600, 30, "B", "", "W"]]);
      assert.strictEqual(r.ok, false);
    });
    check("schedule: every event type has a buffer block", function () {
      Object.keys(Planner.TEMPLATES).forEach(function (t) {
        var hasBuffer = Planner.TEMPLATES[t].schedule.some(function (b) { return /buffer/i.test(b[2]); });
        assert.ok(hasBuffer, t + " has no buffer block");
      });
    });
    check("schedule: every block has a positive length and ends after it starts", function () {
      Object.keys(Planner.TEMPLATES).forEach(function (t) {
        Planner.TEMPLATES[t].schedule.forEach(function (b) {
          assert.ok(b[1] > 0, t + " block has no length");
          assert.ok(b[0] + b[1] > b[0], t);
        });
      });
    });
    check("schedule: hackathon has its own 10-block schedule, budget and checklist", function () {
      var tpl = Planner.TEMPLATES["hackathon"];
      assert.strictEqual(tpl.schedule.length, 10);
      assert.ok(tpl.budget.length >= 6);
      assert.ok(tpl.checklist.length >= 9);
      assert.strictEqual(Planner.verifySchedule(tpl.schedule).ok, true);
    });
    check("schedule: fundraiser has its own 9-block schedule, budget and checklist", function () {
      var tpl = Planner.TEMPLATES["fundraiser"];
      assert.strictEqual(tpl.schedule.length, 9);
      assert.ok(tpl.budget.length >= 6);
      assert.ok(tpl.checklist.length >= 9);
      assert.strictEqual(Planner.verifySchedule(tpl.schedule).ok, true);
    });
    check("schedule: demo starts with setup and ends with teardown", function () {
      var p = Planner.buildPlan(DEMO, TODAY);
      assert.ok(/setup/i.test(p.schedule[0][2]), "first block is not setup");
      assert.ok(/teardown/i.test(p.schedule[p.schedule.length - 1][2]), "last block is not teardown");
    });

    /* 3. Checklist: owner and due date on every item (7 checks) */
    check("checklist: demo has 11 items, each with owner and due date", function () {
      var p = Planner.buildPlan(DEMO, TODAY);
      assert.strictEqual(p.checks.length, 11);
      p.checks.forEach(function (c) {
        assert.ok(c.owner && c.owner.length > 0);
        assert.ok(c.due instanceof Date && !isNaN(c.due.getTime()));
        assert.ok(c.due <= p.evDate);
      });
    });
    check("checklist: sorted earliest due date first", function () {
      var p = Planner.buildPlan(DEMO, TODAY);
      for (var i = 1; i < p.checks.length; i++) assert.ok(p.checks[i].due >= p.checks[i - 1].due);
    });
    check("checklist: every due date is on or before the event, for every type", function () {
      Object.keys(Planner.TEMPLATES).forEach(function (t) {
        var p = Planner.buildPlan(input(t, 50000, 200), TODAY);
        p.checks.forEach(function (c) { assert.ok(c.due <= p.evDate, t + ": " + c.item); });
      });
    });
    check("checklist: safety item (water and first aid) is due 1 day before", function () {
      var p = Planner.buildPlan(DEMO, TODAY);
      var safety = p.checks.filter(function (c) { return /drinking water backup/i.test(c.item); })[0];
      assert.ok(safety, "safety item missing");
      assert.strictEqual(safety.owner, "Devil's Advocate");
      assert.strictEqual(safety.due.getTime(), new Date("2026-12-19T00:00:00").getTime());
    });
    check("checklist: every owner is one of the three agents, for every type", function () {
      var owners = ["Mastermind", "Workhorse", "Devil's Advocate"];
      Object.keys(Planner.TEMPLATES).forEach(function (t) {
        var p = Planner.buildPlan(input(t, 50000, 200), TODAY);
        p.checks.forEach(function (c) { assert.ok(owners.indexOf(c.owner) >= 0, t + ": " + c.owner); });
      });
    });
    check("checklist: daysBefore is never negative and due dates are real dates", function () {
      var p = Planner.buildPlan(DEMO, TODAY);
      p.checks.forEach(function (c) {
        assert.ok(c.daysBefore >= 0);
        assert.ok(!isNaN(c.due.getTime()));
      });
    });
    check("checklist: at least 10 items for every event type", function () {
      Object.keys(Planner.TEMPLATES).forEach(function (t) {
        var p = Planner.buildPlan(input(t, 50000, 200), TODAY);
        assert.ok(p.checks.length >= 10, t);
      });
    });

    /* 4. Devil's Advocate: fixes actually change the plan (11 checks) */
    check("checker: moves money from decor to food when per guest budget is low", function () {
      var p = Planner.buildPlan(DEMO, TODAY); // 250 per guest
      assert.strictEqual(p.perHead, 250);
      assert.ok(p.fixes.length >= 1);
      var food = byName(p.cats, /food/i), draftFood = byName(p.draftCats, /food/i);
      var decor = byName(p.cats, /decor/i), draftDecor = byName(p.draftCats, /decor/i);
      assert.strictEqual(draftFood.amount, 14000);
      assert.strictEqual(food.amount, 16500);
      assert.strictEqual(draftDecor.amount, 4000);
      assert.strictEqual(decor.amount, 1500);
      assert.ok(food.amount > draftFood.amount, "food must rise after the fix");
      assert.ok(decor.amount < draftDecor.amount, "decor must fall after the fix");
      assert.strictEqual(food.adjusted, true);
      assert.strictEqual(p.totalCheck, 50000, "total must stay exact after the fix");
    });
    check("checker: money moves are recorded with before, after and delta that add to zero", function () {
      var p = Planner.buildPlan(DEMO, TODAY);
      assert.strictEqual(p.changes.length, 2);
      var deltaSum = 0;
      p.changes.forEach(function (c) {
        assert.strictEqual(c.after - c.before, c.delta);
        assert.ok(c.reason && c.reason.length > 5);
        deltaSum += c.delta;
      });
      assert.strictEqual(deltaSum, 0);
      assert.strictEqual(p.changes[0].delta, 2500);
      assert.strictEqual(p.changes[1].delta, -2500);
    });
    check("checker: leaves food alone when budget is comfortable (1000 per guest)", function () {
      var p = Planner.buildPlan(fest(200000, 200), TODAY);
      assert.strictEqual(p.fixes.length, 0);
      assert.strictEqual(p.changes.length, 0);
    });
    check("checker: no money move at the 600 per guest boundary", function () {
      var p = Planner.buildPlan(fest(120000, 200), TODAY); // exactly 600 per guest
      assert.strictEqual(p.perHead, 600);
      assert.strictEqual(p.fixes.length, 0);
    });
    check("checker: demo has exactly 4 risks, every risk has a fix", function () {
      var p = Planner.buildPlan(DEMO, TODAY);
      assert.strictEqual(p.risks.length, 4);
      p.risks.forEach(function (r) {
        assert.ok(r.title && r.detail && r.fix);
        assert.ok(r.fix.length > 10, "fix too short: " + r.title);
        assert.ok(r.sev === "high" || r.sev === "med");
      });
    });
    check("checker: large crowd adds a crowd risk at 301 guests, none at 300", function () {
      assert.ok(Planner.buildPlan(fest(200000, 301), TODAY).risks.some(function (r) { return /crowd/i.test(r.title); }));
      assert.ok(!Planner.buildPlan(fest(200000, 300), TODAY).risks.some(function (r) { return /crowd/i.test(r.title); }));
    });
    check("checker: lead time risk is high at 0-6 days, medium at 7-13, absent at 14", function () {
      var today = Planner.buildPlan(fest(50000, 200, "2026-12-09"), TODAY);
      assert.ok(today.risks.some(function (r) { return /very little lead time/i.test(r.title) && r.sev === "high"; }));
      var twoDays = Planner.buildPlan(fest(50000, 200, "2026-12-11"), TODAY);
      assert.ok(twoDays.risks.some(function (r) { return /very little lead time/i.test(r.title); }));
      var week = Planner.buildPlan(fest(50000, 200, "2026-12-16"), TODAY);
      assert.ok(week.risks.some(function (r) { return /lead time is short/i.test(r.title) && r.sev === "med"; }));
      var fortnight = Planner.buildPlan(fest(50000, 200, "2026-12-23"), TODAY);
      assert.ok(!fortnight.risks.some(function (r) { return /lead time/i.test(r.title); }));
    });
    check("checker: large budget adds a spending gate at Rs. 2,00,000, none at 1,99,999", function () {
      assert.ok(Planner.buildPlan(fest(200000, 200), TODAY).risks.some(function (r) { return /spending gate|large budget/i.test(r.title); }));
      assert.ok(!Planner.buildPlan(fest(199999, 200), TODAY).risks.some(function (r) { return /spending gate|large budget/i.test(r.title); }));
    });
    check("checker: short lead time compresses checklist due dates", function () {
      var p = Planner.buildPlan(fest(50000, 200, "2026-12-11"), TODAY); // 2 days to go
      assert.strictEqual(p.daysUntil, 2);
      p.checks.forEach(function (c) { assert.ok(c.due <= p.evDate && c.due >= new Date("2026-12-09T00:00:00")); });
    });
    check("checker: re-check passes after fixes (budget exact, schedule clean)", function () {
      var p = Planner.buildPlan(DEMO, TODAY);
      assert.strictEqual(p.budgetOk, true);
      assert.strictEqual(p.scheduleOk, true);
      assert.strictEqual(Planner.verifyBudget(p.cats, 50000), true);
      assert.strictEqual(Planner.verifySchedule(p.schedule).ok, true);
    });
    check("checker: verifyBudget catches a tampered total", function () {
      var cats = Planner.splitBudget(Planner.TEMPLATES["college-fest"], 50000);
      cats[0].amount += 100;
      assert.strictEqual(Planner.verifyBudget(cats, 50000), false);
      assert.strictEqual(Planner.budgetTotal(cats), 50100);
    });

    /* 5. Input validation rejects bad input (14 checks) */
    check("validation: rejects past date", function () {
      assert.ok(Planner.validateInput(fest(50000, 200, "2026-12-01"), TODAY).length >= 1);
    });
    check("validation: accepts today as the date", function () {
      assert.deepStrictEqual(Planner.validateInput(fest(50000, 200, "2026-12-09"), TODAY), []);
    });
    check("validation: rejects budget below 1000 and above the cap", function () {
      assert.ok(Planner.validateInput(fest(999, 200), TODAY).length >= 1);
      assert.ok(Planner.validateInput(fest(10000001, 200), TODAY).length >= 1);
    });
    check("validation: rejects guests below 5 and above 5000", function () {
      assert.ok(Planner.validateInput(fest(50000, 4), TODAY).length >= 1);
      assert.ok(Planner.validateInput(fest(50000, 5001), TODAY).length >= 1);
    });
    check("validation: rejects non-whole budget and guests", function () {
      assert.ok(Planner.validateInput(fest(50000.5, 200), TODAY).length >= 1);
      assert.ok(Planner.validateInput(fest(50000, 200.5), TODAY).length >= 1);
    });
    check("validation: rejects unknown event type", function () {
      assert.ok(Planner.validateInput({ type: "space-party", name: "", date: "2026-12-20", budget: 50000, guests: 200 }, TODAY).length >= 1);
    });
    check("validation: buildPlan throws on invalid input", function () {
      assert.throws(function () { Planner.buildPlan(fest(10, 200), TODAY); });
      assert.throws(function () { Planner.buildPlan(fest(50000, 200, "2026-12-01"), TODAY); });
    });
    check("validation: accepts the edges (1000, 5 guests, 5000 guests, 1 crore)", function () {
      assert.deepStrictEqual(Planner.validateInput(fest(1000, 5), TODAY), []);
      assert.deepStrictEqual(Planner.validateInput(fest(1000, 5000), TODAY), []);
      assert.deepStrictEqual(Planner.validateInput(fest(10000000, 5000), TODAY), []);
    });
    check("validation: rejects missing or null input", function () {
      assert.ok(Planner.validateInput(null, TODAY).length >= 1);
      assert.ok(Planner.validateInput(undefined, TODAY).length >= 1);
      assert.ok(Planner.validateInput({}, TODAY).length >= 1);
    });
    check("validation: rejects empty, wrong-format and impossible dates", function () {
      // Build the empty-date input by hand: the fest() helper treats "" as "use the default date".
      assert.ok(Planner.validateInput({ type: "college-fest", name: "", date: "", budget: 50000, guests: 200 }, TODAY).length >= 1);
      assert.ok(Planner.validateInput(fest(50000, 200, "20-12-2026"), TODAY).length >= 1);
      assert.ok(Planner.validateInput(fest(50000, 200, "2026-13-40"), TODAY).length >= 1);
      assert.ok(Planner.validateInput(fest(50000, 200, "2026-02-30"), TODAY).length >= 1);
    });
    check("validation: rejects NaN, string and Infinity budget and guests", function () {
      assert.ok(Planner.validateInput(fest(NaN, 200), TODAY).length >= 1);
      assert.ok(Planner.validateInput(fest("50000", 200), TODAY).length >= 1);
      assert.ok(Planner.validateInput(fest(Infinity, 200), TODAY).length >= 1);
      assert.ok(Planner.validateInput(fest(50000, NaN), TODAY).length >= 1);
      assert.ok(Planner.validateInput(fest(50000, "200"), TODAY).length >= 1);
    });
    check("validation: rejects zero and negative budget and guests", function () {
      assert.ok(Planner.validateInput(fest(0, 200), TODAY).length >= 1);
      assert.ok(Planner.validateInput(fest(-5000, 200), TODAY).length >= 1);
      assert.ok(Planner.validateInput(fest(50000, 0), TODAY).length >= 1);
      assert.ok(Planner.validateInput(fest(50000, -10), TODAY).length >= 1);
    });
    check("validation: rejects a 61-character event name, accepts 60", function () {
      var long = new Array(62).join("x"); // 61 chars
      var ok = new Array(61).join("x"); // 60 chars
      assert.ok(Planner.validateInput({ type: "college-fest", name: long, date: "2026-12-20", budget: 50000, guests: 200 }, TODAY).length >= 1);
      assert.deepStrictEqual(Planner.validateInput({ type: "college-fest", name: ok, date: "2026-12-20", budget: 50000, guests: 200 }, TODAY), []);
      assert.ok(Planner.validateInput({ type: "college-fest", name: 123, date: "2026-12-20", budget: 50000, guests: 200 }, TODAY).length >= 1);
    });
    check("validation: demo input passes every check", function () {
      assert.deepStrictEqual(Planner.validateInput(DEMO, TODAY), []);
    });

    /* 6. Security: user text is escaped, never raw HTML (5 checks) */
    check("security: escapeHtml escapes script tags and quotes", function () {
      var out = Planner.escapeHtml('<script>alert("x")</script>');
      assert.ok(out.indexOf("<script>") === -1);
      assert.ok(out.indexOf("&lt;script&gt;") === 0);
      assert.ok(out.indexOf("&quot;") >= 0);
    });
    check("security: escapeHtml escapes img onerror, ampersand and single quotes", function () {
      var out = Planner.escapeHtml('<img src=x onerror=alert(1)> Tom & Jerry\'s');
      assert.ok(out.indexOf("<img") === -1);
      assert.ok(out.indexOf("&lt;img") === 0);
      assert.ok(out.indexOf("&amp;") >= 0);
      assert.ok(out.indexOf("&#39;") >= 0);
    });
    check("security: escapeHtml leaves plain text unchanged", function () {
      assert.strictEqual(Planner.escapeHtml("Aarohan 2026"), "Aarohan 2026");
      assert.strictEqual(Planner.escapeHtml(""), "");
    });
    check("security: escapeHtml turns null and undefined into an empty string", function () {
      assert.strictEqual(Planner.escapeHtml(null), "");
      assert.strictEqual(Planner.escapeHtml(undefined), "");
    });
    check("security: an event name with a script tag stays harmless text", function () {
      var name = '<script>alert("x")</script>';
      var p = Planner.buildPlan({ type: "college-fest", name: name, date: "2026-12-20", budget: 50000, guests: 200 }, TODAY);
      assert.strictEqual(p.totalCheck, 50000);
      var out = Planner.escapeHtml(name);
      assert.ok(out.indexOf("<script>") === -1);
    });

    /* 7. Helpers, API surface and determinism (7 checks) */
    check("api: exactly 8 event types, including hackathon and fundraiser", function () {
      assert.strictEqual(Planner.EVENT_TYPES.length, 8);
      assert.ok(Planner.EVENT_TYPES.indexOf("hackathon") >= 0);
      assert.ok(Planner.EVENT_TYPES.indexOf("fundraiser") >= 0);
      assert.strictEqual(Object.keys(Planner.TEMPLATES).length, 8);
    });
    check("helpers: fmtINR formats Indian rupees (50,000 and 1,000)", function () {
      assert.ok(Planner.fmtINR(50000).indexOf("50,000") >= 0);
      assert.ok(Planner.fmtINR(1000).indexOf("1,000") >= 0);
      assert.ok(Planner.fmtINR(10000000).indexOf("1,00,00,000") >= 0);
    });
    check("helpers: timeLabel handles midnight, noon, 9 AM and 6 PM", function () {
      assert.strictEqual(Planner.timeLabel(0), "12:00 AM");
      assert.strictEqual(Planner.timeLabel(720), "12:00 PM");
      assert.strictEqual(Planner.timeLabel(540), "9:00 AM");
      assert.strictEqual(Planner.timeLabel(1080), "6:00 PM");
    });
    check("helpers: minsToTime gives 24-hour times", function () {
      assert.strictEqual(Planner.minsToTime(540), "09:00");
      assert.strictEqual(Planner.minsToTime(1080), "18:00");
      assert.strictEqual(Planner.minsToTime(0), "00:00");
    });
    check("helpers: dateShort and todayString format dates", function () {
      assert.strictEqual(Planner.dateShort(new Date("2026-12-19T00:00:00")), "19 Dec");
      assert.strictEqual(Planner.todayString(new Date("2026-12-09T00:00:00")), "2026-12-09");
    });
    check("agents: Mastermind steps are 6, numbered, named, with title, detail and owner", function () {
      var p = Planner.buildPlan(DEMO, TODAY);
      assert.strictEqual(p.steps.length, 6);
      p.steps.forEach(function (s, i) {
        assert.strictEqual(s.n, i + 1);
        assert.strictEqual(s.agent, "Mastermind");
        assert.ok(s.title && s.title.length > 3);
        assert.ok(s.detail && s.detail.length > 10);
        assert.strictEqual(s.owner, "Mastermind");
      });
    });
    check("determinism: same input twice gives the same plan, templates untouched", function () {
      var a = Planner.buildPlan(DEMO, TODAY);
      var b = Planner.buildPlan(DEMO, TODAY);
      assert.strictEqual(JSON.stringify(a), JSON.stringify(b));
      var shares = Planner.TEMPLATES["college-fest"].budget.reduce(function (s, x) { return s + x[2]; }, 0);
      assert.strictEqual(shares, 100);
      assert.strictEqual(Planner.TEMPLATES["college-fest"].schedule[0][0], 540);
    });

    /* 8. Second demo: wedding, 2027-01-15, Rs. 2,00,000, 300 guests (5 checks) */
    check("demo2: wedding budget lines are exactly 48000, 64000, 28000, 20000, 12000, 12000, 16000", function () {
      var p = Planner.buildPlan(WEDDING, TODAY);
      assert.deepStrictEqual(p.cats.map(function (c) { return c.amount; }), [48000, 64000, 28000, 20000, 12000, 12000, 16000]);
      assert.strictEqual(p.totalCheck, 200000);
      assert.strictEqual(p.budgetOk, true);
      assert.strictEqual(p.draftTotal, 200000);
    });
    check("demo2: wedding sums exactly to Rs. 2,00,000 with Rs. 666 per guest", function () {
      var p = Planner.buildPlan(WEDDING, TODAY);
      assert.strictEqual(p.perHead, 666);
      assert.strictEqual(p.daysUntil, 37);
      assert.strictEqual(Planner.verifyBudget(p.cats, 200000), true);
    });
    check("demo2: wedding runs 7 AM to 4 PM in 11 blocks, no overlaps", function () {
      var p = Planner.buildPlan(WEDDING, TODAY);
      assert.strictEqual(p.schedule.length, 11);
      assert.strictEqual(Planner.timeLabel(p.schedule[0][0]), "7:00 AM");
      assert.strictEqual(Planner.timeLabel(p.schedule[10][0] + p.schedule[10][1]), "4:00 PM");
      assert.strictEqual(p.scheduleOk, true);
      assert.strictEqual(Planner.verifySchedule(p.schedule).ok, true);
      assert.ok(/setup/i.test(p.schedule[0][2]), "first block is not setup");
    });
    check("demo2: wedding has 11 checklist items and 3 risks, all with fixes", function () {
      var p = Planner.buildPlan(WEDDING, TODAY);
      assert.strictEqual(p.checks.length, 11);
      assert.strictEqual(p.risks.length, 3);
      assert.ok(p.risks.some(function (r) { return /spending gate|large budget/i.test(r.title); }));
      assert.ok(!p.risks.some(function (r) { return /crowd/i.test(r.title); }), "300 guests is not over the crowd limit");
      p.risks.forEach(function (r) { assert.ok(r.fix && r.fix.length > 10); });
    });
    check("demo2: wedding needs no money move and matches the shared DEMOS record", function () {
      var p = Planner.buildPlan(WEDDING, TODAY);
      assert.strictEqual(p.fixes.length, 0);
      assert.strictEqual(p.changes.length, 0);
      assert.deepStrictEqual(Planner.DEMOS.wedding, WEDDING);
      assert.deepStrictEqual(Planner.DEMOS.fest, DEMO);
    });

    return checks;
  }
  return { run: run, TODAY: TODAY };
}));
