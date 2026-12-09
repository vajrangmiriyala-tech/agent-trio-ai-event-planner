# Security

No accounts, no server, no data sent anywhere. The app runs entirely
in the browser; closing the page deletes everything.

## What is protected

- **User text never becomes HTML.** The app sets user text (event name,
  plan text) with `textContent` only. There is no `innerHTML` assignment
  with user data anywhere — lists are cleared with `removeChild`, not
  `innerHTML = ""`. `escapeHtml()` in `planner.js` is a second layer:
  it escapes `& < > " '`, and turns `null`/`undefined` into `""`.
- **No code execution from input.** No `eval`, no `Function()`, no
  inline event handlers, no inline scripts. All JavaScript is in
  `planner.js`, `app.js` and `tests/assertions.js`.
- **No external scripts.** The only external requests are the Google
  Fonts stylesheets (display fonts, no code). No analytics, no tracking,
  no third-party SDKs. If the fonts fail to load, the page falls back to
  system fonts and still works.
- **Validated input, before any plan is built.** Budget and guests must
  be whole numbers in range (budget Rs. 1,000–1,00,00,000, guests
  5–5,000); the date must be a real date, today or later; the event
  type must be one of the 8 listed; the event name is at most 60
  characters. Bad input is rejected with a plain message, and
  `buildPlan()` throws instead of returning a partial plan.
- **Budget integrity.** The split is exact by design (last category
  takes the remainder), and the Devil's Advocate re-adds the lines with
  `verifyBudget()` after every fix. A tampered total fails the check —
  covered by a test.
- **Downloads are local.** "Download plan" creates a text Blob in the
  browser and saves it; nothing is uploaded. "Copy plan" uses the
  clipboard API with a `textarea` fallback.

## What is not covered (honest limits)

- The Google Fonts stylesheet is an external request; a fully offline
  build would self-host the fonts. That is a deliberate trade-off for
  the current design, not an oversight.
- There is no Content Security Policy header: the page is a static file
  served as-is, and a `meta` CSP could clash with the hosting wrapper.
  The no-inline-script and textContent-only rules above are what do the
  actual work here.
- The plan is deterministic, not personalised: two people entering the
  same four details get the same plan. That is by design — the value is
  the checked structure, not a unique answer.
