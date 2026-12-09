# Agent Trio: AI Event Planner

Built for PromptWars x Syntax Squad.

Live app: https://muse.ai/s/agent-trio-ai-event-planner-cx0748rxexrxvfxq/vhZizWG36z-QcBcwgq-GUi1LulNd3AVABCOcEKF5cBM

## Problem statement

**The Agent Trio (AI Event Planner).** The user enters the event type,
date, budget and number of guests. Three agents, Mastermind, Workhorse
and Devil's Advocate, work as a team to create a schedule, a budget
split and a checklist. The goal is a plan that is practical, checked
and ready to use.

## How this meets the problem statement

| Problem statement requirement | Where it is |
|---|---|
| Three agents work as a team | `planner.js`: `mastermindSteps()` (Mastermind), the draft in `buildPlan()` (Workhorse), the audit in `buildPlan()` (Devil's Advocate). UI: the three agent cards, the agent log, and the badges on each results section. |
| Input: event type, date, budget, guests | The form in `index.html`; validated by `validateInput()` in `planner.js`. |
| Output: a schedule | `TEMPLATES` schedule blocks; rendered in "Schedule for the day"; no overlaps, buffers included. |
| Output: a budget split | `splitBudget()`; rendered in "Budget split"; adds up to exactly the entered budget. |
| Output: a checklist | Template checklists with owners and due dates; rendered in "Checklist"; tick boxes track progress. |
| Checked before delivery | Devil's Advocate risks (each with a fix) in "Risks found and fixed"; money moves with before/after/delta in "What the checker changed"; `budgetOk` and `scheduleOk` must both be true. |
| Proof, not claims | 71 automated tests: live in the app ("Tests, run live in this page"), `npm test`, `tests/run-tests.html`, GitHub Actions on every push. |

## What it does

Enter four details: event type, date, budget in rupees, and number of
guests. Three agents then work as a team and hand you a plan that is
practical, checked, and ready to use.

- **Mastermind (Planner, Agent 1):** reads the brief, breaks the event
  into six titled steps, and assigns each workstream an owner and a
  finish order.
- **Workhorse (Builder, Agent 2):** builds the timed schedule, splits
  the budget across categories, and writes the checklist with owners
  and due dates.
- **Devil's Advocate (Checker, Agent 3):** audits the draft, flags
  overspend, timing clashes and forgotten items, and sends the work
  back to be fixed. Every risk shows its fix, and every money move
  shows before, after and delta values. No plan is shown until the
  checker has re-checked it end to end.

Event types: college fest, workshop, birthday party, wedding,
conference, hackathon, fundraiser, other (8 in total).

## The plan you get

- A timed day schedule with no overlapping items and buffer blocks.
- A budget split that adds up to exactly the budget you entered.
- A checklist with an owner and a due date on every item.
- A risk list: every risk found, with the fix that was applied.
- A "What the checker changed" section showing before and after values
  (and the exact rupee delta) for every money move.
- Download the plan as a text or Markdown file — either includes the
  full agent log — or copy it to share with your team. A sample demo
  plan can be downloaded from the test section without filling in the
  form. The printed plan is print-friendly: printing hides the form,
  agent cards and tests and prints the plan only.

Demo 1: college fest, 20 December 2026, Rs. 50,000, 200 guests.
The budget splits 9,000 + 8,000 + 16,500 + 7,000 + 1,500 + 3,000
+ 5,000 = exactly Rs. 50,000. The checker moved Rs. 2,500 from decor
to food because Rs. 250 per guest left food underfunded. Schedule
runs 9:00 AM to 6:00 PM in 11 blocks, no overlaps.

Demo 2: wedding, 15 January 2027, Rs. 2,00,000, 300 guests.
The budget splits 48,000 + 64,000 + 28,000 + 20,000 + 12,000 + 12,000
+ 16,000 = exactly Rs. 2,00,000 (Rs. 666 per guest). Schedule runs
7:00 AM to 4:00 PM in 11 blocks, no overlaps. No money move was
needed: the draft already fit, so the checker left the split as it
was. Both demos are one click each in the app ("Load demo") and both
are pinned by tests.

## How to run it

Open `index.html` in a browser. No build step, no server, no API key,
no account, no dependencies. Everything runs in the browser.

## How to run the tests

```
npm test
```

79 tests, 79 passed, 0 failed. `npm test` itself needs no dependencies
(the 71 shared checks plus 8 static file checks, all on Node's built-in
`node:test`). The browser end-to-end check (`npm run e2e`, Playwright)
is a devDependency; see `TESTING.md`. Node 18 or newer. See
`TESTING.md` for what each test covers. The same 71 checks also run
live inside the app (they run automatically when the page opens) and in
a browser at `tests/run-tests.html`. GitHub Actions runs `npm test` and
the browser E2E check on every push to main
(`.github/workflows/test.yml`).

## Files

- `index.html` - the page structure and the form. No inline scripts,
  no inline styles, no external requests. Carries a Content Security
  Policy meta tag (`default-src 'none'`, scripts and styles from
  `self` only).
- `styles.css` - all styling, system fonts only, light and dark mode,
  focus and reduced-motion support, print-friendly plan.
- `planner.js` - the planning logic: templates, validation, budget
  split, schedule check, the three agents, and the Devil's Advocate
  fixes. Pure logic with no DOM code, so the tests import the same file
  the browser runs. Every exported function has a JSDoc-style comment.
  `DEMOS` holds the two pinned demo briefs.
- `app.js` - the page layer: reads the form, runs the agents in order,
  shows the plan, downloads it as .txt or .md, and runs the live tests.
- `ARCHITECTURE.md` - how the agents map to code, data flow, how to
  add an event type.
- `SECURITY.md` - what is protected and the honest limits.
- `CHANGELOG.md` - what changed in v1, v2, v3 and v4.
- `tests/assertions.js` - the 71 checks, shared by the Node tests, the
  browser test page and the live runner in the app, so all three agree.
- `tests/planner.test.js` - the Node test suite.
- `tests/static.test.js` - 8 Node-only static checks: zero external
  requests, zero inline scripts, CSP present, no `innerHTML`/`eval`.
- `tests/e2e.js` - browser end-to-end check (`npm run e2e`):
  headless Chromium loads the real page, runs both demos, checks the
  downloads and proves zero external requests and zero console errors.
- `tests/run-tests.html` - the same checks, run in a browser.
  No inline script or style; the runner is `tests/run-tests.js`.
- `TESTING.md` - how to run the tests and what they cover.

## Safety

- User text is shown with `textContent` only, never as HTML, and
  `escapeHtml` is a second layer. There is no `eval`, no `innerHTML`
  assignment, no inline scripts, no inline styles, no external script,
  and no data sent anywhere. A Content Security Policy meta tag
  (`default-src 'none'`; scripts and styles from `self` only, no
  `unsafe-inline`, no `unsafe-eval`) enforces this in the browser.
  System fonts only: the page makes zero external requests, proved by
  the static tests and by the browser E2E check.
- Budget and guest counts are checked as whole numbers in range
  (budget Rs. 1,000 to Rs. 1,00,00,000, guests 5 to 5,000) and the
  date must be today or later. Bad input is rejected with a plain
  message before any plan is built.
- The budget split is exact by design: every category except the last
  is rounded, and the last category takes the exact remainder, so the
  total always equals the entered budget. The checker re-adds the
  lines before the plan is shown.
