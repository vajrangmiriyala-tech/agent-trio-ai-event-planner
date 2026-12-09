# Testing

No test framework to install. The suite uses only Node's built-in
`node:test` and `node:assert`, so it runs anywhere Node 18 or newer
is installed.

## Run the tests

```
npm test
```

Expected result: 79 tests, 79 passed, 0 failed (71 shared checks plus 8 static file checks).

Check the files parse, without running the suite:

```
npm run check
```

## Run the same checks in the app

Open `index.html`. The section "Tests, run live in this page" runs the
same 71 checks automatically when the page opens and lists every test
by name with PASS or FAIL. "Run tests again" re-runs them. This is the
same code as `npm test`, not a second suite.

## Run the same checks in a browser test page

Open `tests/run-tests.html` in a browser (next to `planner.js`). It
runs the same checks from `tests/assertions.js` and prints pass or
fail for each one. The page has no inline script: the runner is
`tests/run-tests.js`.

## Static file checks (part of `npm test`)

`tests/static.test.js` adds 8 checks that read the shipped files:
zero external requests (no Google Fonts, no `http(s)` URL at all),
stylesheets with no `@import` and no external `url()`, a CSP meta tag
in `index.html`, zero inline scripts, zero inline event handlers, zero
`innerHTML` assignments / `eval` / `new Function` / `document.write`,
every script and stylesheet in `index.html` a local file that exists,
and the test page loading the same shared assertions file as the app.

## Browser end-to-end check

```
npm run e2e
```

`tests/e2e.js` serves the repo over local HTTP and opens the real page
in headless Chromium (Playwright, a devDependency). It proves the app
renders and works in a real browser: the live tests pass (71/71), both
demos build exact plans, the .md download works, copy reports back,
`tests/run-tests.html` agrees, the mobile viewport has no horizontal
overflow, and no request ever leaves the machine and no console error
appears. Screenshots go to `tests/e2e-shots/` when `E2E_SHOTS` is set,
or `/tmp/agent-trio-e2e` by default. First run needs Chromium:
`npx playwright install chromium`.

Note: the page's CSP (`script-src 'self'`, no `unsafe-eval`) blocks the
predicate scripts Playwright injects to poll the page, so the E2E
script runs its browser context with `bypassCSP: true`. That bypass is
for the test harness only — the app is still served with its CSP meta
tag, and the CSP itself is proved by the static tests above.

## Run the tests on every push

`.github/workflows/test.yml` runs `npm test` on Node 20 for every
push and pull request to `main`, then installs Chromium and runs the
browser E2E check (`npm run e2e`) on pushes to `main`.

## What the 71 shared checks cover

- **Budget split sums exactly (12 tests):** the demo case
  (college fest, Rs. 50,000, 200 guests, exact lines 9,000 + 8,000 +
  16,500 + 7,000 + 1,500 + 3,000 + 5,000), a tiny budget
  (Rs. 1,000, 5 guests), odd budgets (Rs. 33,333; also 1,001, 1,003,
  1,013, 9,999, 10,007), a large budget (Rs. 10,00,000) and the maximum
  (Rs. 1,00,00,000), every event type at Rs. 77,777, template shares
  adding to 100, the last category taking the exact remainder, no
  negative line at the minimum budget, and per-guest cost floored
  (250 for the demo, 1,960 for 33,333 / 17).
- **Schedule (10 tests):** no overlaps and in time order for every
  event type, the demo schedule runs 9 AM to 6 PM in 11 blocks, the
  overlap checker catches a made-up overlap, an out-of-order block and
  a zero-length block, a buffer block in every event type, every block
  with a positive length, hackathon and fundraiser each with their own
  schedule, and the demo starting with setup and ending with teardown.
- **Checklist (7 tests):** demo has 11 items with owner and due date,
  sorted earliest first, every due date on or before the event for
  every type, the water/first-aid safety item due 1 day before, every
  owner one of the three agents, `daysBefore` never negative, and at
  least 10 items for every type.
- **Devil's Advocate (11 tests):** money moves from decor to food
  when the per-guest budget is low (food 14,000 to 16,500, decor 4,000
  to 1,500), moves recorded with before/after/delta adding to zero,
  no move when the budget is comfortable (1,000 per guest) or at the
  600 per guest boundary, exactly 4 risks in the demo with a fix each,
  crowd risk at 301 guests and none at 300, lead-time risk high at
  0–6 days, medium at 7–13, absent at 14, spending gate at
  Rs. 2,00,000 and none at 1,99,999, checklist dates compressed on a
  short lead time, re-check passing after fixes, and `verifyBudget`
  catching a tampered total.
- **Input validation (14 tests):** past dates rejected, today
  accepted, budget and guest limits rejected, non-whole numbers
  rejected, unknown event type rejected, `buildPlan` throws on bad
  input, edge values accepted (Rs. 1,000, 5 guests, 5,000 guests,
  Rs. 1,00,00,000), missing/null input rejected, empty, wrong-format
  and impossible dates rejected, NaN/string/Infinity rejected, zero
  and negative values rejected, a 61-character event name rejected
  and 60 accepted, and the demo input passing every check.
- **Security (5 tests):** `escapeHtml` turns a script tag, an `img
  onerror`, quotes and ampersands into harmless text, leaves plain
  text unchanged, turns `null`/`undefined` into `""`, and a script-tag
  event name stays harmless text.
- **Helpers, API and determinism (7 tests):** exactly 8 event types
  including hackathon and fundraiser, `fmtINR` Indian formatting,
  `timeLabel`/`minsToTime`/`dateShort`/`todayString`, 6 numbered
  Mastermind steps, and the same input twice giving the same plan
  with the templates untouched.
- **Second demo: wedding (5 tests):** wedding, 15 January 2027,
  Rs. 2,00,000, 300 guests — exact budget lines 48,000 + 64,000 +
  28,000 + 20,000 + 12,000 + 12,000 + 16,000 = Rs. 2,00,000, Rs. 666
  per guest, 37 days out, schedule 7 AM to 4 PM in 11 blocks with no
  overlaps, 11 checklist items and 3 risks (including the spending
  gate, no crowd risk at exactly 300 guests), no money move needed,
  and the plan matching the shared `DEMOS` record in `planner.js`.

## How the tests are organised

`planner.js` has no DOM code, so Node can import the exact file
the browser runs. `tests/assertions.js` holds the checks once,
and all three runners use it: `tests/planner.test.js` in Node,
`tests/run-tests.html` in the browser, and the live runner in
`app.js`. A fix to the planner is checked the same way in all three
places. All date checks pass a fixed "today" (2026-12-09), so results
never depend on the clock of the machine running them.
