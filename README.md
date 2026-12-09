# Agent Trio: AI Event Planner

Built for PromptWars x Syntax Squad.

Live app: https://muse.ai/s/agent-trio-ai-event-planner-cx0748rxexrxvfxq/vhZizWG36z-QcBcwgq-GUi1LulNd3AVABCOcEKF5cBM

## What it does

Enter four details: event type, date, budget in rupees, and number of guests.
Three AI agents then work as a team and hand you a plan that is practical,
checked, and ready to use.

- **Mastermind (Planner):** reads the brief, breaks the event into four
  workstreams (schedule, budget, checklist, risk check), and assigns each
  one an owner and a finish order.
- **Workhorse (Builder):** builds the timed schedule, splits the budget
  across categories, and writes the checklist with owners and due dates.
- **Devil's Advocate (Checker):** audits the draft, flags overspend,
  timing clashes and forgotten items, and sends the work back to be fixed.
  Every risk shows its fix, and money moves show a before and after value.
  No plan is shown until the checker has re-checked it end to end.

Event types: college fest, workshop, birthday party, wedding, conference,
hackathon, fundraiser, other.

## The plan you get

- A timed day schedule with no overlapping items and buffer blocks.
- A budget split that adds up to exactly the budget you entered.
- A checklist with an owner and a due date on every item.
- A risk list: every risk found, with the fix that was applied.
- A "What the checker changed" section showing before and after values.
- Download the plan as a text file, or copy it to share with your team.

Demo example: college fest, 20 December 2026, Rs. 50,000, 200 guests.
The budget splits 9,000 + 8,000 + 16,500 + 7,000 + 1,500 + 3,000 + 5,000
= exactly Rs. 50,000. The checker moved Rs. 2,500 from decor to food
because Rs. 250 per guest left food underfunded. Schedule runs 9:00 AM
to 6:00 PM in 11 blocks, no overlaps.

## How to run it

Open `index.html` in a browser. No build step, no server, no API key,
no account. Everything runs in the browser.

## How to run the tests

```
npm test
```

26 tests, no dependencies, Node 18 or newer. See `TESTING.md` for what
each test covers. Tests also run in the browser: open
`tests/run-tests.html`. GitHub Actions runs `npm test` on every push
to main (`.github/workflows/test.yml`).

## Files

- `index.html` - the page structure and the form.
- `styles.css` - all styling, light and dark mode.
- `planner.js` - the planning logic: templates, validation, budget split,
  schedule check, the three agents, and the Devil's Advocate fixes.
  Pure logic with no DOM code, so the tests import the same file the
  browser runs.
- `app.js` - the page layer: reads the form, runs the agents in order,
  and shows the plan.
- `tests/assertions.js` - the checks, shared by the Node tests and the
  browser test page so both agree.
- `tests/planner.test.js` - the Node test suite.
- `tests/run-tests.html` - the same checks, run in a browser.
- `TESTING.md` - how to run the tests and what they cover.

## Safety

- User text is shown with `textContent` only, never as HTML, and
  `escapeHtml` is a second layer. There is no `eval`, no external
  script, and no data sent anywhere.
- Budget and guest counts are checked as whole numbers in range
  (budget Rs. 1,000 to Rs. 1,00,00,000, guests 5 to 5,000) and the
  date must be today or later. Bad input is rejected with a plain
  message before any plan is built.
- The budget split is exact by design: every category except the last
  is rounded, and the last category takes the exact remainder, so the
  total always equals the entered budget. The checker re-adds the
  lines before the plan is shown.
