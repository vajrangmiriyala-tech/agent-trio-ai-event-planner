# Testing

No test framework to install. The suite uses only Node's built-in
`node:test` and `node:assert`, so it runs anywhere Node 18 or newer
is installed.

## Run the tests

```
npm test
```

Expected result: 26 tests, 26 passed, 0 failed.

## Run the same checks in a browser

Open `tests/run-tests.html` in a browser (next to `planner.js`).
It runs the same checks from `tests/assertions.js` and prints
pass or fail for each one.

## Run the tests on every push

`.github/workflows/test.yml` runs `npm test` on Node 20 for every
push and pull request to `main`.

## What the tests cover

- **Budget split sums exactly (5 tests):** the demo case
  (college fest, Rs. 50,000, 200 guests), a tiny budget
  (Rs. 1,000, 5 guests), an odd budget (Rs. 33,333), a large
  budget (Rs. 10,00,000, 5,000 guests), and every event type.
  Template shares add to 100 for every event type.
- **Schedule (3 tests):** no overlaps and in time order for every
  event type, the demo schedule runs 9 AM to 6 PM in 11 blocks,
  and the overlap checker catches a made-up overlap.
- **Checklist (2 tests):** every item has an owner and a due date
  on or before the event, sorted earliest first.
- **Devil's Advocate (5 tests):** money moves from decor to food
  when the per-guest budget is low, and the total stays exact
  after the move; no money move when the budget is comfortable;
  every risk has a fix; a large crowd adds a crowd risk; a short
  lead time adds a lead-time risk.
- **Input validation (7 tests):** past dates rejected, today
  accepted, budget and guest limits rejected, non-whole numbers
  rejected, unknown event type rejected, `buildPlan` throws on
  bad input, and the edge values (Rs. 1,000, 5 guests, 5,000
  guests) are accepted.
- **Security (1 test):** `escapeHtml` turns a script tag into
  harmless text.
- **Agent flow (1 test):** the Mastermind steps are present,
  named, and carry a title and detail each.

## How the tests are organised

`planner.js` has no DOM code, so Node can import the exact file
the browser runs. `tests/assertions.js` holds the checks once,
and both runners use it: `tests/planner.test.js` in Node and
`tests/run-tests.html` in the browser. A fix to the planner is
checked the same way in both places.
