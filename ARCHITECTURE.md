# Architecture

One page, three files, no backend, no build step, no dependencies.
Open `index.html` in a browser and it works.

## The three agents, mapped to code

| Agent | Role | Code | What it produces |
|---|---|---|---|
| Mastermind | Planner | `mastermindSteps(input, plan)` in `planner.js` | 6 titled steps, in order, each with an owner and detail. Shown as the agent log and the "Mastermind steps" section. |
| Workhorse | Builder | `buildPlan()` draft part in `planner.js`: `splitBudget()`, template `schedule`, template `checklist` | Timed schedule, budget split, checklist with owners and due dates. |
| Devil's Advocate | Checker | `buildPlan()` audit part in `planner.js`: `verifyBudget()`, `verifySchedule()`, risks, `fixes`, `changes` | Risk list with a fix per risk, money moves with before/after/delta, re-check before delivery. |

The order is fixed: Mastermind plans first, Workhorse builds second,
Devil's Advocate audits last. No plan is shown until the audit passes
(`budgetOk` and `scheduleOk` are both true).

## Files

- `index.html` — page structure only: form, agent cards, problem
  statement box, results sections, live test runner. No inline scripts.
- `styles.css` — all styling, light and dark mode, focus-visible rules,
  reduced-motion and forced-colors support.
- `planner.js` — all planning logic, pure functions, no DOM code, no
  network. The same file runs in the browser (`window.Planner`) and in
  Node (`module.exports`), so the tests check the exact code the page runs.
- `app.js` — the page layer only: reads the form, runs the agents in
  order, renders the plan, runs the live tests. User text is set with
  `textContent` only.
- `tests/assertions.js` — the 71 checks, once, shared by Node
  (`tests/planner.test.js`), the browser test page
  (`tests/run-tests.html`) and the live runner inside the app.
- `tests/planner.test.js` — Node runner (`npm test`, built-in `node:test`).
- `tests/static.test.js` — 8 Node-only static checks on the shipped
  files (zero external requests, CSP, zero inline scripts).
- `tests/e2e.js` — browser end-to-end check (`npm run e2e`): headless
  Chromium loads the real page and proves it renders and works.
- `tests/run-tests.html` — the same checks in a browser. No inline
  script or style; the runner is `tests/run-tests.js`.
- `planner.js` also exports `DEMOS`: the two pinned demo briefs
  (college fest and wedding), shared by the app's demo buttons, the
  sample download and the tests, so they can never drift apart.
- `ARCHITECTURE.md` — this file. `TESTING.md` — how to run the tests.
  `SECURITY.md` — what is protected and how.

## Data flow

```
form (4 inputs) -> validateInput() -> buildPlan() -> plan object -> app.js renders
                                      |-> splitBudget()     (exact, remainder to last line)
                                      |-> verifySchedule()  (no overlaps, in order)
                                      |-> verifyBudget()    (re-added after every fix)
                                      |-> risks + fixes + changes (Devil's Advocate)
```

`buildPlan()` throws on invalid input; the form never renders a plan
from bad input. The plan object is plain data — no functions, no DOM —
so the downloaded text file is built from the same object the page shows.

## Templates

`TEMPLATES` in `planner.js` holds the 8 event types. Each template is
three lists: budget shares (add to 100), schedule blocks
`[start minute, length, title, detail, owner]`, and checklist items
`[task, owner, days before event]`. To add an event type, add one
template entry and one `<option>` in `index.html`; the tests check every
type automatically. Do not edit a template's numbers without updating
the pinned demo test (college fest, Rs. 50,000, 200 guests).

## Why this shape

- Logic with no DOM means the tests import the real code, not a copy.
- One shared assertions file means Node, browser and in-app results
  can never disagree.
- The checker runs inside `buildPlan`, not in the page layer, so a
  plan cannot be shown without its audit — there is no code path that
  skips it.
