/* Node-only static checks for the Agent Trio app v4.
   These read the shipped files and prove what the logic tests cannot:
   no external requests, no inline scripts, a CSP meta tag, and no
   dangerous sinks (innerHTML, eval, Function, document.write).
   Run: npm test (runs this file and tests/planner.test.js together).
   No dependencies, Node 18 or newer. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
function read(rel) { return fs.readFileSync(path.join(ROOT, rel), "utf8"); }

const HTML = ["index.html", "tests/run-tests.html"];
const JS = ["planner.js", "app.js", "tests/assertions.js", "tests/planner.test.js", "tests/run-tests.js", "tests/static.test.js"];
const CSS = ["styles.css"];
const APP_FILES = HTML.concat(JS, CSS);

test("static: zero external requests in the shipped app files", () => {
  /* The checker itself is excluded: it has to name the forbidden
     domains (fonts.googleapis.com, fonts.gstatic.com) to forbid them. */
  const files = APP_FILES.filter((f) => f !== "tests/static.test.js");
  for (const f of files) {
    const src = read(f);
    assert.ok(!/fonts\.googleapis\.com/.test(src), f + " still loads Google Fonts");
    assert.ok(!/fonts\.gstatic\.com/.test(src), f + " still loads fonts.gstatic.com");
    const urls = src.match(/https?:\/\/[^\s"'<>)]+/g) || [];
    assert.deepStrictEqual(urls, [], f + " has external URLs: " + urls.join(", "));
  }
});

test("static: stylesheets have no @import and no external url()", () => {
  for (const f of CSS) {
    const src = read(f);
    assert.ok(!/@import/i.test(src), f + " uses @import");
    assert.ok(!/url\(\s*["']?https?:/i.test(src), f + " references an external URL");
    assert.ok(!/url\(\s*["']?\/\//.test(src), f + " references a protocol-relative URL");
  }
});

test("static: index.html carries a CSP meta tag that allows only local files", () => {
  const src = read("index.html");
  const m = src.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/);
  assert.ok(m, "no CSP meta tag in index.html");
  const csp = m[1];
  assert.ok(/default-src 'none'/.test(csp), "CSP must start from default-src 'none'");
  assert.ok(/script-src 'self'/.test(csp), "CSP must allow scripts only from self");
  assert.ok(/style-src 'self'/.test(csp), "CSP must allow styles only from self");
  assert.ok(!/'unsafe-inline'/.test(csp), "CSP must not allow unsafe-inline");
  assert.ok(!/'unsafe-eval'/.test(csp), "CSP must not allow unsafe-eval");
});

test("static: zero inline scripts in any HTML file", () => {
  for (const f of HTML) {
    const src = read(f);
    const scripts = src.match(/<script\b[^>]*>/g) || [];
    for (const tag of scripts) assert.ok(/\bsrc=/.test(tag), f + " has an inline script tag: " + tag);
    assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/.test(src), f + " has an inline script body");
  }
});

test("static: zero inline event handlers in any HTML file", () => {
  for (const f of HTML) {
    const src = read(f);
    assert.ok(!/\son\w+\s*=/.test(src), f + " has an inline event handler (onclick, onload, ...)");
    assert.ok(!/javascript:/i.test(src), f + " has a javascript: URL");
  }
});

test("static: zero innerHTML, eval, Function() and document.write", () => {
  for (const f of APP_FILES) {
    const src = read(f);
    assert.ok(!/\.innerHTML\s*=/.test(src), f + " assigns innerHTML");
    assert.ok(!/\beval\s*\(/.test(src), f + " calls eval");
    assert.ok(!/new\s+Function\s*\(/.test(src), f + " uses new Function");
    assert.ok(!/document\.write\s*\(/.test(src), f + " calls document.write");
  }
});

test("static: every script and stylesheet in index.html is a local file that exists", () => {
  const src = read("index.html");
  const refs = [];
  for (const m of src.matchAll(/(?:src|href)="([^"]+)"/g)) refs.push(m[1]);
  assert.ok(refs.length >= 4, "expected at least 4 local refs, got " + refs.length);
  for (const r of refs) {
    assert.ok(!r.startsWith("http"), "external ref: " + r);
    assert.ok(r === "data:," || !r.startsWith("data:"), "unexpected data ref: " + r);
    if (r === "data:," || r.startsWith("#")) continue; // empty favicon; in-page anchor
    assert.ok(fs.existsSync(path.join(ROOT, r)), "missing local file: " + r);
  }
});

test("static: run-tests page loads the same shared assertions file as the app", () => {
  const page = read("tests/run-tests.html");
  assert.ok(page.includes('src="run-tests.js"'), "run-tests.html must load tests/run-tests.js");
  assert.ok(page.includes('src="../planner.js"'), "run-tests.html must load the same planner.js as the app");
  const runner = read("tests/run-tests.js");
  assert.ok(runner.includes("TrioAssertions.run"), "run-tests.js must run the shared assertions");
});
