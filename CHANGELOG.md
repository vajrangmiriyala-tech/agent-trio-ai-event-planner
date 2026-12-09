# Changelog

## v4 — 9 December 2026

- Real-browser proof: `tests/e2e.js` (`npm run e2e`) opens the page in
  headless Chromium (Playwright) and proves it renders and works — live
  tests 71/71, both demos build exact plans, .md download works, zero
  external requests, zero console errors, no mobile overflow. The same
  E2E check runs in GitHub Actions on every push to main.
- Google Fonts removed. System fonts only (system-ui, Georgia, ui-monospace),
  zero external requests in the app, proved by new static tests and by E2E.
- Content Security Policy meta tag in `index.html` and
  `tests/run-tests.html`: `default-src 'none'`, scripts and styles from
  `self` only, no `unsafe-inline`, no `unsafe-eval`.
- Zero inline scripts anywhere: `tests/run-tests.html` had a small inline
  script; the runner is now `tests/run-tests.js` and the page CSS is
  `tests/run-tests.css`. Inline styles in `index.html` moved to classes.
- Second demo: wedding, 15 January 2027, Rs. 2,00,000, 300 guests —
  budget 48,000 + 64,000 + 28,000 + 20,000 + 12,000 + 12,000 + 16,000
  = exactly Rs. 2,00,000, schedule 7:00 AM to 4:00 PM in 11 blocks, no
  overlaps. One-click "Load demo: wedding" button, shared `DEMOS`
  record in `planner.js`, 5 new tests.
- Tests: 66 to 71 shared checks, plus 8 new static file checks, so
  `npm test` is 79 tests, 79 passed.
- Plan downloads as .txt and .md now; copy-plan button kept. Print
  stylesheet: printing shows the plan only.
- Problem statement section quotes the full statement text and maps
  each part to where the app meets it.
- Fixed the README demo sum, which had listed six of the seven budget
  lines and so added to Rs. 46,500 instead of Rs. 50,000.

## v3 — 9 December 2026

- Live test runner inside the app: the same checks as `npm test` run
  automatically when the page opens and list every result.
- Problem statement box on the page, with a mapping of each requirement
  to where the app meets it.
- Agent badges on each results section, Mastermind steps section,
  per-line money moves with before/after/delta in "What the checker
  changed".
- 66 shared checks (budget, schedule, checklist, Devil's Advocate,
  validation, security, helpers, determinism). GitHub Actions runs
  `npm test` on every push.
- Accessibility: skip link, visible focus, `aria-invalid` on bad fields,
  reduced-motion and forced-colors support.

## v2 — 8 December 2026

- Second event types added (hackathon, fundraiser), bringing the total
  to 8 event types with their own schedules, budget splits and checklists.
- Devil's Advocate audit: risks with fixes, money moves recorded with
  before/after/delta, re-check of budget and schedule before delivery.
- Downloadable sample plan and copy-plan button.

## v1 — 7 December 2026

- First release for PromptWars x Syntax Squad: three agents (Mastermind,
  Workhorse, Devil's Advocate) plan an event from type, date, budget and
  guests, producing a schedule, a budget split and a checklist.
- Scores on first review: 65.67 total (Code Quality 63, Security 85,
  Efficiency 80, Testing 0, Accessibility 94, Alignment 63),
  rank #21 of 673.
