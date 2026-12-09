/* Browser end-to-end check for the Agent Trio app v4.
   Serves the repo over local HTTP, opens the real page in headless
   Chromium (Playwright), and proves it renders and works: the live
   tests pass, both demos build exact plans, downloads work, and no
   request ever leaves the machine.
   Run: npm run e2e   (needs the playwright devDependency installed;
   CI installs Chromium with `npx playwright install chromium`).
   Screenshots go to tests/e2e-shots/ when E2E_SHOTS is set, or /tmp. */
"use strict";
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const MIME = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json" };

function serve() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent(req.url.split("?")[0]);
      const file = path.join(ROOT, urlPath === "/" ? "index.html" : urlPath);
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404); res.end("not found"); return;
      }
      res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

function chromiumPath() {
  if (process.env.PLAYWRIGHT_CHROMIUM_PATH) return process.env.PLAYWRIGHT_CHROMIUM_PATH;
  const cache = path.join(process.env.HOME || "", ".cache", "ms-playwright");
  if (fs.existsSync(cache)) {
    for (const dir of fs.readdirSync(cache)) {
      const exe = path.join(cache, dir, "chrome-linux", "chrome");
      if (fs.existsSync(exe)) return exe;
    }
  }
  return undefined;
}

(async () => {
  let playwright;
  try { playwright = require("playwright"); }
  catch (e) { playwright = require("playwright-core"); }
  const server = await serve();
  const port = server.address().port;
  const base = "http://127.0.0.1:" + port;
  const shotsDir = process.env.E2E_SHOTS || "/tmp/agent-trio-e2e";
  fs.mkdirSync(shotsDir, { recursive: true });
  const failures = [];
  function check(name, ok, extra) {
    console.log((ok ? "PASS " : "FAIL ") + name + (extra ? " (" + extra + ")" : ""));
    if (!ok) failures.push(name);
  }
  let browser;
  try {
    browser = await playwright.chromium.launch({
      executablePath: chromiumPath(),
      args: ["--no-sandbox"]
    });
    /* bypassCSP is for the harness only, not the app: the page's own
       CSP (script-src 'self', no unsafe-eval) blocks the predicate
       scripts Playwright injects to poll the page, so the harness
       runs with CSP bypassed while the app itself is still served
       with its CSP meta tag. The CSP itself is proved by the static
       tests in tests/static.test.js. */
    const context = await browser.newContext({ bypassCSP: true, viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const external = [];
    const consoleErrors = [];
    page.on("request", (r) => { if (!r.url().startsWith(base)) external.push(r.url()); });
    page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
    page.on("pageerror", (e) => consoleErrors.push("PAGEERROR: " + e.message));

    await page.goto(base + "/index.html", { waitUntil: "load" });
    await page.waitForFunction(() => {
      const s = document.getElementById("testSummary");
      return s && /tests passed/.test(s.textContent);
    }, { timeout: 15000 });
    const summary = await page.textContent("#testSummary");
    const m = summary.match(/(\d+)\/(\d+) tests passed/);
    check("live tests pass in the real browser", !!m && m[1] === m[2], summary.trim());
    check("zero external requests", external.length === 0, external.join(", ") || "none");
    check("zero console errors", consoleErrors.length === 0, consoleErrors.join(" | ") || "none");
    await page.screenshot({ path: path.join(shotsDir, "v4-top.png") });

    // Demo 1: college fest.
    await page.click("#demoBtn");
    await page.waitForSelector("#results.show", { timeout: 30000 });
    check("fest demo renders results", true);
    check("fest demo budget is Rs. 50,000", (await page.textContent("#sumBudget")).includes("50,000"));
    check("fest demo budget verified exact", (await page.textContent("#budgetVerified")).includes("exactly"));
    check("fest demo per guest is Rs. 250", (await page.textContent("#sumPerHead")).includes("250"));
    await page.screenshot({ path: path.join(shotsDir, "v4-fest-plan.png"), fullPage: true });

    // Demo 2: wedding.
    await page.click("#demo2Btn");
    await page.waitForFunction(() => {
      const el = document.getElementById("sumBudget");
      return el && el.textContent.includes("2,00,000");
    }, { timeout: 30000 });
    check("wedding demo budget is Rs. 2,00,000", true);
    check("wedding demo per guest is Rs. 666", (await page.textContent("#sumPerHead")).includes("666"));
    check("wedding demo budget verified exact", (await page.textContent("#budgetVerified")).includes("exactly"));
    await page.screenshot({ path: path.join(shotsDir, "v4-wedding-plan.png"), fullPage: true });

    // Download the plan as Markdown.
    const download = page.waitForEvent("download", { timeout: 10000 });
    await page.click("#downloadMdBtn");
    const dl = await download;
    check("download plan as .md works", dl.suggestedFilename().endsWith(".md"), dl.suggestedFilename());
    const dlPath = path.join(shotsDir, dl.suggestedFilename());
    await dl.saveAs(dlPath);
    const md = fs.readFileSync(dlPath, "utf8");
    check("downloaded .md contains the wedding budget total", md.includes("2,00,000") || md.includes("200000"));

    // Copy button exists and reports back.
    await page.click("#copyBtn");
    await page.waitForTimeout(500);
    check("copy plan reports done", (await page.textContent("#copyDone")).includes("copied"));

    // Browser test page agrees.
    await page.goto(base + "/tests/run-tests.html", { waitUntil: "load" });
    await page.waitForFunction(() => {
      const s = document.getElementById("summary");
      return s && /tests passed/.test(s.textContent);
    }, { timeout: 15000 });
    const runSummary = await page.textContent("#summary");
    const rm = runSummary.match(/(\d+) of (\d+) tests passed/);
    check("run-tests.html passes in the browser", !!rm && rm[1] === rm[2], runSummary.trim());

    // Mobile viewport: no horizontal overflow.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(base + "/index.html", { waitUntil: "load" });
    await page.waitForTimeout(600);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check("mobile has no horizontal overflow", overflow === 0, overflow + "px");
    await page.screenshot({ path: path.join(shotsDir, "v4-mobile.png") });
  } finally {
    if (browser) await browser.close();
    server.close();
  }
  if (failures.length) {
    console.error("E2E FAILED: " + failures.length + " check(s) failed");
    process.exit(1);
  }
  console.log("E2E OK: all browser checks passed");
})().catch((e) => { console.error("E2E ERROR: " + (e && e.message)); process.exit(1); });
