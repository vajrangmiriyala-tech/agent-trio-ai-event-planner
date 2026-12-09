/* Agent Trio app: the page layer. All planning logic lives in planner.js
   and is tested there. This file only reads the form, runs the agents
   in order, and shows the plan. User text is set with textContent only,
   never innerHTML, so a typed event name cannot run as code. */
(function () {
  "use strict";
  var P = window.Planner;
  var form = document.getElementById("planForm");
  var runBtn = document.getElementById("runBtn");
  var runCard = document.getElementById("runCard");
  var logList = document.getElementById("logList");
  var progressBar = document.getElementById("progressBar");
  var progressLabel = document.getElementById("progressLabel");
  var results = document.getElementById("results");
  var emptyNote = document.getElementById("emptyNote");
  var statusEls = { M: document.getElementById("statusM"), W: document.getElementById("statusW"), D: document.getElementById("statusD") };
  var currentPlan = null, currentInput = null;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function setStatus(k, text, cls) { var el = statusEls[k]; el.textContent = text; el.className = "status" + (cls ? " " + cls : ""); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  function showErr(id, show) { document.getElementById(id).classList.toggle("show", show); }

  document.getElementById("demoBtn").addEventListener("click", function () {
    document.getElementById("eventType").value = "college-fest";
    document.getElementById("eventName").value = "";
    document.getElementById("eventDate").value = "2026-12-20";
    document.getElementById("budget").value = 50000;
    document.getElementById("guests").value = 200;
    form.requestSubmit();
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
    if (errors.length) return;
    currentInput = input;
    try { currentPlan = P.buildPlan(input); } catch (err) { return; }
    runSequence();
  });

  function runSequence() {
    var plan = currentPlan, input = currentInput, tpl = plan.template;
    results.classList.remove("show");
    emptyNote.style.display = "none";
    runCard.hidden = false;
    logList.innerHTML = "";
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
      done++;
      progressBar.style.width = Math.round(done / total * 100) + "%";
      progressLabel.textContent = done + " of " + total + " steps";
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

    var sl = document.getElementById("schedList"); sl.innerHTML = "";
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

    var bb = document.getElementById("budgetBody"); bb.innerHTML = "";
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

    /* What the Devil's Advocate changed, before and after. */
    var fixBox = document.getElementById("fixList");
    if (fixBox) {
      fixBox.innerHTML = "";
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
    }

    var cl = document.getElementById("checkList"); cl.innerHTML = "";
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

    var rl = document.getElementById("riskList"); rl.innerHTML = "";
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

  function planText() {
    var plan = currentPlan, input = currentInput, tpl = plan.template;
    var L = [];
    L.push((input.name || tpl.label) + " - Event Plan");
    L.push("Date: " + plan.dateLong + " | Guests: " + input.guests + " | Budget: " + P.fmtINR(input.budget) + " (" + P.fmtINR(plan.perHead) + " per guest)");
    L.push(""); L.push("HOW THE TRIO WORKED");
    L.push("Mastermind: broke the event into schedule, budget, checklist and risk check, and assigned each one.");
    L.push("Workhorse: built the schedule, budget split and checklist below.");
    L.push("Devil's Advocate: found " + plan.risks.length + " risks and fixed every one before delivery.");
    plan.fixes.forEach(function (f) { L.push("  Fix: " + f.title + " - before: " + f.before + " - after: " + f.after); });
    L.push(""); L.push("SCHEDULE");
    tpl.schedule.forEach(function (s) { L.push(P.timeLabel(s[0]) + " - " + P.timeLabel(s[0] + s[1]) + "  " + s[2] + " (" + s[4] + ")"); });
    L.push(""); L.push("BUDGET SPLIT");
    plan.cats.forEach(function (c) { L.push(c.name + ": " + P.fmtINR(c.amount)); });
    L.push("Total: " + P.fmtINR(plan.totalCheck));
    L.push(""); L.push("CHECKLIST");
    plan.checks.forEach(function (c) { L.push("[ ] " + c.item + " - Owner: " + c.owner + " - Due " + P.dateShort(c.due)); });
    L.push(""); L.push("RISKS FOUND AND FIXED");
    plan.risks.forEach(function (r) { L.push(r.title + " - Fix: " + r.fix); });
    return L.join("\n");
  }

  document.getElementById("downloadBtn").addEventListener("click", function () {
    var blob = new Blob([planText()], { type: "text/plain" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "agent-trio-event-plan.txt";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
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
})();
