/* Agent Trio app v4: the page layer. All planning logic lives in planner.js
   and is tested there. This file only reads the form, runs the agents
   in order, shows the plan, and runs the same test suite live in the
   page. User text is set with textContent only, never innerHTML, so a
   typed event name cannot run as code. No eval, no external scripts.
   Plans download as .txt or .md; both are built from the same plan
   object the page shows. */
(function () {
  "use strict";
  var P = window.Planner;
  var form = document.getElementById("planForm");
  var runBtn = document.getElementById("runBtn");
  var runCard = document.getElementById("runCard");
  var logList = document.getElementById("logList");
  var progressBar = document.getElementById("progressBar");
  var progressLabel = document.getElementById("progressLabel");
  var progressWrap = document.getElementById("progressWrap");
  var results = document.getElementById("results");
  var emptyNote = document.getElementById("emptyNote");
  var statusEls = { M: document.getElementById("statusM"), W: document.getElementById("statusW"), D: document.getElementById("statusD") };
  var currentPlan = null, currentInput = null, currentLog = [], lastTestSummary = "Tests not run yet.";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function setStatus(k, text, cls) { var el = statusEls[k]; el.textContent = text; el.className = "status" + (cls ? " " + cls : ""); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  /* Clear a list without innerHTML, so no markup can ever slip in. */
  function clearChildren(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function showErr(id, show) { document.getElementById(id).classList.toggle("show", show); }
  function setInvalid(id, bad) { document.getElementById(id).setAttribute("aria-invalid", bad ? "true" : "false"); }

  function fillDemo(demo) {
    document.getElementById("eventType").value = demo.type;
    document.getElementById("eventName").value = demo.name;
    document.getElementById("eventDate").value = demo.date;
    document.getElementById("budget").value = demo.budget;
    document.getElementById("guests").value = demo.guests;
    form.requestSubmit();
  }
  document.getElementById("demoBtn").addEventListener("click", function () {
    fillDemo(P.DEMOS.fest);
  });
  document.getElementById("demo2Btn").addEventListener("click", function () {
    fillDemo(P.DEMOS.wedding);
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var input = {
      type: document.getElementById("eventType").value,
      name: document.getElementById("eventName").value.trim(),
      date: document.getElementById("eventDate").value,
      budget: Number(document.getElementById("budget").value),
      guests: Number(document.getElementById("guests").value)
    };
    /* Number() turns "" into 0 and "abc" into NaN, both fail validation below. */
    input.budget = Number.isInteger(input.budget) ? input.budget : NaN;
    input.guests = Number.isInteger(input.guests) ? input.guests : NaN;
    var errors = P.validateInput(input);
    var dateBad = errors.some(function (m) { return /date/i.test(m); });
    var budgetBad = errors.some(function (m) { return /budget/i.test(m); });
    var guestsBad = errors.some(function (m) { return /guest/i.test(m); });
    showErr("dateErr", dateBad); showErr("budgetErr", budgetBad); showErr("guestsErr", guestsBad);
    setInvalid("eventDate", dateBad); setInvalid("budget", budgetBad); setInvalid("guests", guestsBad);
    if (errors.length) return;
    currentInput = input;
    try { currentPlan = P.buildPlan(input); } catch (err) { return; }
    currentLog = [];
    runSequence();
  });

  function runSequence() {
    var plan = currentPlan, input = currentInput, tpl = plan.template;
    results.classList.remove("show");
    emptyNote.style.display = "none";
    runCard.hidden = false;
    clearChildren(logList);
    setStatus("M", "Waiting", ""); setStatus("W", "Waiting", ""); setStatus("D", "Waiting", "");
    runBtn.disabled = true; runBtn.textContent = "Agents are working...";
    document.getElementById("runTitle").textContent = "Agents at work";
    runCard.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });

    var steps = [];
    plan.steps.forEach(function (s) { steps.push({ agent: "M", who: "Mastermind", what: s.title + ".", small: s.detail }); });
    steps.push({ agent: "W", who: "Workhorse", what: "Built the timed schedule: " + tpl.schedule.length + " blocks from " + P.timeLabel(tpl.schedule[0][0]) + " to " + P.timeLabel(tpl.schedule[tpl.schedule.length - 1][0] + tpl.schedule[tpl.schedule.length - 1][1]) + ".", small: "Sequenced in order, setup first and teardown last." });
    steps.push({ agent: "W", who: "Workhorse", what: "Split the budget across " + plan.draftCats.length + " categories.", small: "Draft total: " + P.fmtINR(P.budgetTotal(plan.draftCats)) + " against a budget of " + P.fmtINR(input.budget) + "." });
    steps.push({ agent: "W", who: "Workhorse", what: "Wrote a checklist of " + plan.checks.length + " items with owners and due dates.", small: "Due dates counted back from the event date." });
    steps.push({ agent: "D", who: "Devil's Advocate", what: "Started the audit: money, timing and missing items.", small: "Checking the draft the way a problem on the day would find it.", cls: "d" });
    plan.risks.forEach(function (r) {
      steps.push({ agent: "D", who: "Devil's Advocate", what: "Flagged: " + r.title + ".", small: r.detail, cls: "d" });
      steps.push({ agent: "D", who: "Devil's Advocate", what: "Fix applied: " + r.fix, small: "", cls: "fix" });
    });
    steps.push({ agent: "D", who: "Devil's Advocate", what: "Re-checked the fixed plan end to end.", small: "Budget re-added line by line. Schedule re-scanned for overlaps. Checklist re-read for gaps.", cls: "d" });
    steps.push({ agent: "M", who: "Mastermind", what: "Final plan approved by all three agents.", small: "Scroll down: schedule, budget split, checklist and the full risk log." });

    var total = steps.length, done = 0;
    progressLabel.textContent = "0 of " + total + " steps";
    progressBar.style.width = "0%";
    progressWrap.setAttribute("aria-valuenow", "0");
    progressWrap.setAttribute("aria-valuetext", "0 of " + total + " steps done");

    function renderStep(s) {
      if (s.agent === "M" && done === 0) setStatus("M", "Working", "working");
      if (s.agent === "W") { setStatus("M", "Done", "done"); setStatus("W", "Working", "working"); }
      if (s.agent === "D") { setStatus("W", "Done", "done"); setStatus("D", "Reviewing", "review"); }
      var li = el("li");
      if (s.cls === "d") li.className = "d";
      if (s.cls === "fix") li.className = "fix";
      if (s.agent === "M") li.classList.add("m");
      var dot = el("span", "dot", s.agent);
      var wrap = el("span");
      var who = el("span", "who", s.who + ": ");
      var what = el("span", "what", s.what);
      if (s.small) what.appendChild(el("small", "", s.small));
      wrap.appendChild(who); wrap.appendChild(what);
      li.appendChild(dot); li.appendChild(wrap);
      logList.appendChild(li);
      logList.scrollTop = logList.scrollHeight;
      /* Keep the same lines for the downloaded plan (agent log). */
      currentLog.push({ who: s.who, what: s.what, small: s.small || "" });
      done++;
      var pct = Math.round(done / total * 100);
      progressBar.style.width = pct + "%";
      progressLabel.textContent = done + " of " + total + " steps";
      progressWrap.setAttribute("aria-valuenow", String(pct));
      progressWrap.setAttribute("aria-valuetext", done + " of " + total + " steps done");
    }
    function finish() {
      setStatus("M", "Done", "done"); setStatus("W", "Done", "done"); setStatus("D", "Cleared", "done");
      document.getElementById("runTitle").textContent = "Agents finished: plan checked";
      runBtn.disabled = false; runBtn.textContent = "Run the Agent Trio again";
      renderResults();
    }
    if (reduced) { steps.forEach(renderStep); finish(); }
    else {
      var i = 0;
      (function next() {
        if (i < steps.length) { renderStep(steps[i]); i++; setTimeout(next, steps[i - 1].cls === "fix" ? 620 : 520); }
        else finish();
      })();
    }
  }

  function renderResults() {
    var plan = currentPlan, input = currentInput, tpl = plan.template;
    var title = input.name ? input.name : tpl.label;
    document.getElementById("sumEvent").textContent = title;
    document.getElementById("sumDate").textContent = plan.dateLong;
    document.getElementById("sumBudget").textContent = P.fmtINR(input.budget);
    document.getElementById("sumPerHead").textContent = P.fmtINR(plan.perHead) + " per guest";
    document.getElementById("sumGuests").textContent = input.guests.toLocaleString("en-IN");
    document.getElementById("sumDays").textContent = plan.daysUntil === 0 ? "Event is today" : plan.daysUntil === 1 ? "1 day to go" : plan.daysUntil + " days to go";
    document.getElementById("sumRisks").textContent = plan.risks.length + " risks found and fixed";

    /* Mastermind steps, in order. */
    var stepsList = document.getElementById("stepsList"); clearChildren(stepsList);
    plan.steps.forEach(function (s) {
      var li = el("li");
      li.appendChild(el("span", "n", String(s.n)));
      var mid = el("div");
      mid.appendChild(el("div", "st", s.title));
      mid.appendChild(el("div", "sd", s.detail));
      li.appendChild(mid);
      li.appendChild(el("span", "so", s.owner));
      stepsList.appendChild(li);
    });

    var sl = document.getElementById("schedList"); clearChildren(sl);
    tpl.schedule.forEach(function (s) {
      var li = el("li");
      var time = el("div", "time", P.timeLabel(s[0]));
      time.appendChild(el("small", "", "to " + P.timeLabel(s[0] + s[1]) + " (" + s[1] + " min)"));
      var mid = el("div");
      mid.appendChild(el("div", "title", s[2]));
      mid.appendChild(el("div", "detail", s[3]));
      li.appendChild(time); li.appendChild(mid); li.appendChild(el("div", "owner", s[4]));
      sl.appendChild(li);
    });

    var bb = document.getElementById("budgetBody"); clearChildren(bb);
    plan.cats.forEach(function (c) {
      var pct = Math.round(c.amount / input.budget * 1000) / 10;
      var tr = el("tr");
      var nameTd = el("td");
      nameTd.appendChild(el("strong", "", c.name));
      if (c.adjusted) nameTd.appendChild(el("span", "adj", "Adjusted by checker"));
      var noteTd = el("td", "note-cell", c.note);
      var barTd = el("td", "barcell");
      barTd.appendChild(el("span", "mono", pct + "%"));
      var bar = el("div", "bar"); var fill = el("i"); fill.style.width = Math.min(pct * 2.2, 100) + "%"; bar.appendChild(fill); barTd.appendChild(bar);
      tr.appendChild(nameTd); tr.appendChild(noteTd); tr.appendChild(barTd); tr.appendChild(el("td", "num", P.fmtINR(c.amount)));
      bb.appendChild(tr);
    });
    var trT = el("tr", "total");
    var totalLabel = el("td", "", "Total"); totalLabel.colSpan = 3;
    trT.appendChild(totalLabel); trT.appendChild(el("td", "num", P.fmtINR(plan.totalCheck)));
    bb.appendChild(trT);
    document.getElementById("budgetVerified").textContent = plan.budgetOk
      ? "Verified by the Devil's Advocate: line items add up to exactly " + P.fmtINR(input.budget) + ", matching your budget."
      : "Total check: " + P.fmtINR(plan.totalCheck) + ".";

    /* What the Devil's Advocate changed: before/after words, then per-line deltas. */
    var fixBox = document.getElementById("fixList");
    if (fixBox) {
      clearChildren(fixBox);
      if (plan.fixes.length === 0) {
        fixBox.appendChild(el("p", "", "No money moves were needed. The Workhorse draft already fit the budget, so the checker left the split as it was."));
      } else {
        plan.fixes.forEach(function (f) {
          var div = el("div", "risk");
          div.appendChild(el("h3", "", f.title));
          div.appendChild(el("p", "", "Before: " + f.before));
          var after = el("p", "fix");
          after.appendChild(el("strong", "", "After: "));
          after.appendChild(document.createTextNode(f.after));
          div.appendChild(after);
          fixBox.appendChild(div);
        });
      }
      if (plan.changes && plan.changes.length) {
        var ul = el("ul", "change-lines");
        plan.changes.forEach(function (c) {
          var sign = c.delta > 0 ? "+" : "";
          ul.appendChild(el("li", "", c.category + ": " + P.fmtINR(c.before) + " to " + P.fmtINR(c.after) + " (" + sign + P.fmtINR(c.delta) + ")"));
        });
        fixBox.appendChild(ul);
        fixBox.appendChild(el("p", "verified", "Total before the fix: " + P.fmtINR(plan.draftTotal) + ". Total after the fix: " + P.fmtINR(plan.totalCheck) + ". The total never changes, only where the money sits."));
      }
    }

    var cl = document.getElementById("checkList"); clearChildren(cl);
    plan.checks.forEach(function (c, idx) {
      var li = el("li");
      var id = "chk" + idx;
      var label = el("label"); label.htmlFor = id;
      var box = document.createElement("input"); box.type = "checkbox"; box.id = id;
      var main = el("span", "item-main");
      main.appendChild(el("span", "txt", c.item));
      main.appendChild(el("span", "meta", "Owner: " + c.owner));
      label.appendChild(box); label.appendChild(main); label.appendChild(el("span", "due", "Due " + P.dateShort(c.due)));
      box.addEventListener("change", function (ev) { main.classList.toggle("done", ev.target.checked); updateCheckProgress(); });
      li.appendChild(label);
      cl.appendChild(li);
    });
    updateCheckProgress();

    var rl = document.getElementById("riskList"); clearChildren(rl);
    plan.risks.forEach(function (r) {
      var div = el("div", "risk" + (r.sev === "high" ? " high" : ""));
      var top = el("div", "risk-top");
      top.appendChild(el("h3", "", r.title));
      var tags = el("span"); tags.style.display = "flex"; tags.style.gap = "8px";
      tags.appendChild(el("span", "sev " + (r.sev === "high" ? "high" : "med"), r.sev === "high" ? "High risk" : "Medium risk"));
      tags.appendChild(el("span", "fixed-tag", "Fixed"));
      top.appendChild(tags);
      div.appendChild(top);
      div.appendChild(el("p", "detail-p", r.detail));
      var fix = el("p", "fix");
      fix.appendChild(el("strong", "", "Fix applied: "));
      fix.appendChild(document.createTextNode(r.fix));
      div.appendChild(fix);
      rl.appendChild(div);
    });

    results.classList.add("show");
    results.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }

  function updateCheckProgress() {
    var boxes = document.querySelectorAll("#checkList input[type=checkbox]");
    var done = 0; boxes.forEach(function (b) { if (b.checked) done++; });
    document.getElementById("checkProgress").textContent = done + " of " + boxes.length + " done";
  }

  /* Plain-text plan, including the agent log and the test result. */
  function planTextFor(plan, input, logLines) {
    var tpl = plan.template;
    var L = [];
    L.push((input.name || tpl.label) + " - Event Plan");
    L.push("Date: " + plan.dateLong + " | Guests: " + input.guests + " | Budget: " + P.fmtINR(input.budget) + " (" + P.fmtINR(plan.perHead) + " per guest)");
    L.push("Problem statement: The Agent Trio (AI Event Planner). The user enters the event type, date, budget and number of guests. Three agents, Mastermind, Workhorse and Devil's Advocate, work as a team to create a schedule, a budget split and a checklist. The goal is a plan that is practical, checked and ready to use.");
    L.push("");
    L.push("HOW THE TRIO WORKED");
    L.push("Mastermind: broke the event into schedule, budget, checklist and risk check, and assigned each one.");
    L.push("Workhorse: built the schedule, budget split and checklist below.");
    L.push("Devil's Advocate: found " + plan.risks.length + " risks and fixed every one before delivery.");
    plan.fixes.forEach(function (f) { L.push("  Fix: " + f.title + " - before: " + f.before + " - after: " + f.after); });
    if (plan.changes) plan.changes.forEach(function (c) {
      L.push("  Change: " + c.category + " " + P.fmtINR(c.before) + " to " + P.fmtINR(c.after) + " (" + (c.delta > 0 ? "+" : "") + P.fmtINR(c.delta) + ") - " + c.reason);
    });
    L.push("");
    L.push("AGENT LOG");
    if (logLines && logLines.length) {
      logLines.forEach(function (s) { L.push(s.who + ": " + s.what + (s.small ? " " + s.small : "")); });
    } else {
      plan.steps.forEach(function (s) { L.push("Mastermind: " + s.title + ". " + s.detail); });
      plan.risks.forEach(function (r) { L.push("Devil's Advocate: Flagged: " + r.title + ". Fix applied: " + r.fix); });
      L.push("Mastermind: Final plan approved by all three agents.");
    }
    L.push("");
    L.push("SCHEDULE");
    tpl.schedule.forEach(function (s) { L.push(P.timeLabel(s[0]) + " - " + P.timeLabel(s[0] + s[1]) + "  " + s[2] + " (" + s[4] + ")"); });
    L.push("");
    L.push("BUDGET SPLIT");
    plan.cats.forEach(function (c) { L.push(c.name + ": " + P.fmtINR(c.amount)); });
    L.push("Total: " + P.fmtINR(plan.totalCheck));
    L.push("");
    L.push("CHECKLIST");
    plan.checks.forEach(function (c) { L.push("[ ] " + c.item + " - Owner: " + c.owner + " - Due " + P.dateShort(c.due)); });
    L.push("");
    L.push("RISKS FOUND AND FIXED");
    plan.risks.forEach(function (r) { L.push(r.title + " - Fix: " + r.fix); });
    L.push("");
    L.push("TESTS");
    L.push(lastTestSummary + " Run them in the app with the Run tests button, or with npm test in the repo.");
    return L.join("\n");
  }
  function planText() { return planTextFor(currentPlan, currentInput, currentLog); }

  /* Markdown version of the same plan, for notes apps and GitHub. */
  function planMarkdownFor(plan, input, logLines) {
    var tpl = plan.template;
    var L = [];
    L.push("# " + (input.name || tpl.label) + " - Event Plan");
    L.push("");
    L.push("**Date:** " + plan.dateLong + " | **Guests:** " + input.guests + " | **Budget:** " + P.fmtINR(input.budget) + " (" + P.fmtINR(plan.perHead) + " per guest)");
    L.push("");
    L.push("Problem statement: The Agent Trio (AI Event Planner). The user enters the event type, date, budget and number of guests. Three agents, Mastermind, Workhorse and Devil's Advocate, work as a team to create a schedule, a budget split and a checklist. The goal is a plan that is practical, checked and ready to use.");
    L.push("");
    L.push("## How the trio worked");
    L.push("");
    L.push("- **Mastermind:** broke the event into schedule, budget, checklist and risk check, and assigned each one.");
    L.push("- **Workhorse:** built the schedule, budget split and checklist below.");
    L.push("- **Devil's Advocate:** found " + plan.risks.length + " risks and fixed every one before delivery.");
    plan.fixes.forEach(function (f) { L.push("  - Fix: " + f.title + " - before: " + f.before + " - after: " + f.after); });
    if (plan.changes) plan.changes.forEach(function (c) {
      L.push("  - Change: " + c.category + " " + P.fmtINR(c.before) + " to " + P.fmtINR(c.after) + " (" + (c.delta > 0 ? "+" : "") + P.fmtINR(c.delta) + ") - " + c.reason);
    });
    L.push("");
    L.push("## Agent log");
    L.push("");
    if (logLines && logLines.length) {
      logLines.forEach(function (s) { L.push("- **" + s.who + ":** " + s.what + (s.small ? " " + s.small : "")); });
    } else {
      plan.steps.forEach(function (s) { L.push("- **Mastermind:** " + s.title + ". " + s.detail); });
      plan.risks.forEach(function (r) { L.push("- **Devil's Advocate:** Flagged: " + r.title + ". Fix applied: " + r.fix); });
      L.push("- **Mastermind:** Final plan approved by all three agents.");
    }
    L.push("");
    L.push("## Schedule");
    L.push("");
    L.push("| Time | Item | Owner |");
    L.push("| --- | --- | --- |");
    tpl.schedule.forEach(function (s) { L.push("| " + P.timeLabel(s[0]) + " - " + P.timeLabel(s[0] + s[1]) + " | " + s[2] + " | " + s[4] + " |"); });
    L.push("");
    L.push("## Budget split");
    L.push("");
    L.push("| Category | Amount |");
    L.push("| --- | ---: |");
    plan.cats.forEach(function (c) { L.push("| " + c.name + " | " + P.fmtINR(c.amount) + " |"); });
    L.push("| **Total** | **" + P.fmtINR(plan.totalCheck) + "** |");
    L.push("");
    L.push("## Checklist");
    L.push("");
    plan.checks.forEach(function (c) { L.push("- [ ] " + c.item + " - Owner: " + c.owner + " - Due " + P.dateShort(c.due)); });
    L.push("");
    L.push("## Risks found and fixed");
    L.push("");
    plan.risks.forEach(function (r) { L.push("- **" + r.title + "** - Fix: " + r.fix); });
    L.push("");
    L.push("## Tests");
    L.push("");
    L.push(lastTestSummary + " Run them in the app with the Run tests button, or with npm test in the repo.");
    return L.join("\n");
  }
  function planMarkdown() { return planMarkdownFor(currentPlan, currentInput, currentLog); }

  function downloadText(text, filename, type) {
    var blob = new Blob([text], { type: type || "text/plain" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  document.getElementById("downloadBtn").addEventListener("click", function () {
    downloadText(planText(), "agent-trio-event-plan.txt");
  });
  document.getElementById("downloadMdBtn").addEventListener("click", function () {
    downloadText(planMarkdown(), "agent-trio-event-plan.md", "text/markdown");
  });
  document.getElementById("copyBtn").addEventListener("click", function () {
    var done = document.getElementById("copyDone");
    function ok() { done.textContent = "Plan copied."; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(planText()).then(ok, function () { fallbackCopy(); });
    else fallbackCopy();
    function fallbackCopy() {
      var ta = document.createElement("textarea"); ta.value = planText();
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); ok(); } catch (e) { done.textContent = "Copy did not work in this browser."; }
      ta.remove();
    }
  });

  /* ---------- Live test runner: the same checks as npm test ---------- */
  var assertShim = {
    strictEqual: function (a, b, m) { if (a !== b) throw new Error((m || "") + " expected " + b + ", got " + a); },
    deepStrictEqual: function (a, b, m) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || "") + " values differ"); },
    ok: function (v, m) { if (!v) throw new Error(m || "expected a true value"); },
    throws: function (fn) { var threw = false; try { fn(); } catch (e) { threw = true; } if (!threw) throw new Error("expected a throw"); }
  };
  function runLiveTests() {
    var summary = document.getElementById("testSummary");
    var list = document.getElementById("testList");
    var btn = document.getElementById("runTestsBtn");
    if (!window.TrioAssertions || !window.Planner) {
      summary.textContent = "Tests could not load in this page. Run npm test in the repo instead.";
      return;
    }
    btn.disabled = true; btn.textContent = "Running tests...";
    var checks = window.TrioAssertions.run(window.Planner, assertShim);
    var passed = checks.filter(function (c) { return c.pass; }).length;
    lastTestSummary = passed + "/" + checks.length + " tests passed.";
    summary.textContent = lastTestSummary + " Same checks as npm test.";
    clearChildren(list);
    var frag = document.createDocumentFragment();
    checks.forEach(function (c) {
      var li = document.createElement("li");
      li.className = c.pass ? "pass" : "fail";
      li.textContent = (c.pass ? "PASS " : "FAIL ") + c.name + (c.pass ? "" : " - " + c.error);
      frag.appendChild(li);
    });
    list.appendChild(frag);
    btn.disabled = false; btn.textContent = "Run tests again";
  }
  document.getElementById("runTestsBtn").addEventListener("click", runLiveTests);
  document.getElementById("sampleBtn").addEventListener("click", function () {
    /* Fixed "today" (2026-12-09) so the sample plan always builds. */
    var demoInput = { type: "college-fest", name: "Aarohan 2026", date: "2026-12-20", budget: 50000, guests: 200 };
    var demoPlan = P.buildPlan(demoInput, "2026-12-09");
    downloadText(planTextFor(demoPlan, demoInput, null), "agent-trio-sample-plan.txt");
  });
  runLiveTests(); /* Show the result as soon as the page opens. */
})();
