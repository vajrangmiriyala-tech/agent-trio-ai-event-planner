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
- **No external requests at all.** System fonts only: no Google Fonts,
  no analytics, no tracking, no third-party SDKs. The page works fully
  offline. Proved by the static tests and by the browser E2E check,
  which records every request the page makes.
- **Content Security Policy.** `index.html` (and `tests/run-tests.html`)
  carry a CSP meta tag: `default-src 'none'`; scripts and styles from
  `self` only; no `unsafe-inline`, no `unsafe-eval`. There are no inline
  scripts and no inline styles anywhere for the policy to need an
  exception for. A `meta` CSP cannot set `frame-ancestors` (that needs a
  real header, which a static file host does not give us), so framing
  protection is the one thing the meta tag cannot do; the page itself
  holds no sensitive data and takes no action on load.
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

- There is no Content Security Policy *header*: the page is a static
  file served as-is, so the policy is a `meta` tag instead. A meta CSP
  cannot set `frame-ancestors`, so clickjacking protection depends on
  the host. The no-inline-script, no-`unsafe-eval` and textContent-only
  rules above are what do the actual work here.
- The strict CSP has one practical side effect: browser automation
  that injects its own scripts into the page (Playwright's polling
  helpers) is blocked by design, so the E2E check runs its browser
  context with `bypassCSP: true`. That bypass is for the test harness
  only; real users and the app itself are unaffected.
- The plan is deterministic, not personalised: two people entering the
  same four details get the same plan. That is by design — the value is
  the checked structure, not a unique answer.
