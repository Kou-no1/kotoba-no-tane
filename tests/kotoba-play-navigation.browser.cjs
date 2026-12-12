"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const http = require("node:http");
const {execFileSync} = require("node:child_process");
const {chromium} = require("playwright");

const root = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const out = path.resolve(process.env.KOTOBA_LANGUAGE_QA_DIR || path.join(root, "artifacts/language"));
const Core = require(path.join(root, "kotoba-play-core.js"));
const modes = ["listen", "sounds", "describe", "group", "story"];
const widths = [320, 375, 390, 768, 1024, 1440];
const legacy = {"kotoba-v1": "navigation-practice", "kotoba-test-draft-v1": "navigation-draft", "kotoba-test-library-v1": "navigation-library"};
const key = "kotoba-play-v1";
const mime = {".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml"};
const results = [];
const server = http.createServer(async (request, response) => {
  try {
    const filename = path.resolve(root, "." + decodeURIComponent(new URL(request.url, "http://localhost").pathname));
    if (!filename.startsWith(root + path.sep)) throw Error("Outside fixture root");
    const contents = await fs.readFile(filename);
    response.writeHead(200, {"Content-Type": mime[path.extname(filename)] || "application/octet-stream"});
    response.end(contents);
  } catch {
    response.writeHead(404);
    response.end();
  }
});
let browser;
let origin;

async function createFixture(width, ownValue) {
  const context = await browser.newContext({viewport: {width, height: 900}, reducedMotion: "reduce"});
  await context.addInitScript(({values, own}) => {
    for (const [name, value] of Object.entries(values)) if (localStorage.getItem(name) === null) localStorage.setItem(name, value);
    if (own !== undefined && localStorage.getItem("kotoba-play-v1") === null) localStorage.setItem("kotoba-play-v1", own);
  }, {values: legacy, own: ownValue});
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const evidence = {pageErrors: [], externalRequests: [], failedRequests: []};
  page.on("pageerror", error => evidence.pageErrors.push(error.message));
  page.on("requestfailed", request => evidence.failedRequests.push(request.url()));
  page.on("response", response => { if (response.status() >= 400) evidence.failedRequests.push(response.status() + " " + response.url()); });
  await context.route("**/*", route => {
    if (new URL(route.request().url()).origin !== origin) { evidence.externalRequests.push(route.request().url()); return route.abort(); }
    return route.continue();
  });
  return {context, page, evidence};
}

async function checkStorage(page, ownValue = null) {
  assert.deepEqual(await page.evaluate(names => Object.fromEntries(names.map(name => [name, localStorage.getItem(name)])), Object.keys(legacy)), legacy);
  assert.equal(await page.evaluate(name => localStorage.getItem(name), key), ownValue);
}

async function run(name, callback, width = 390, ownValue) {
  const started = Date.now();
  const fixture = await createFixture(width, ownValue);
  try {
    const detail = await callback(fixture);
    assert.deepEqual(fixture.evidence.pageErrors, []);
    assert.deepEqual(fixture.evidence.externalRequests, []);
    assert.deepEqual(fixture.evidence.failedRequests, []);
    results.push({name, width, status: "passed", durationMs: Date.now() - started, ...detail});
  } catch (error) {
    const screenshot = name + "-failure.png";
    try { await fixture.page.screenshot({path: path.join(out, screenshot), fullPage: true}); } catch {}
    results.push({name, width, status: "failed", durationMs: Date.now() - started, error: error.stack, screenshot, evidence: fixture.evidence});
    throw error;
  } finally {
    await fixture.context.close();
    await fs.writeFile(path.join(out, "navigation-results.json"), JSON.stringify({suite: "kotoba-play-navigation", viewportWidths: widths, results}, null, 2) + "\n");
  }
}

async function noOverflow(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2), false, "Horizontal overflow");
}

async function main() {
  await fs.mkdir(out, {recursive: true});
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  origin = "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch();

  for (const width of widths) {
    await run("home-stages-and-routes-" + width, async ({page}) => {
      await page.goto(origin + "/kanji-home.html");
      await page.locator("#playModes a[data-play-mode]").first().waitFor();
      assert.ok(await page.locator("#playPurposes").isVisible());
      assert.equal(await page.locator(".purpose").count(), 4, "The four existing purpose cards changed");
      assert.equal(await page.locator("#homeRemember").isChecked(), false);
      assert.equal(await page.locator("#homeResume").isVisible(), false);
      for (const mode of modes) {
        const link = page.locator('#playModes a[data-play-mode="' + mode + '"]');
        assert.ok(await link.isVisible());
        assert.equal(await link.getAttribute("href"), "./kotoba-play.html?mode=" + mode);
        assert.ok((await link.boundingBox()).height >= 56, "Small language activity card");
      }
      await noOverflow(page);
      await page.screenshot({path: path.join(out, "home-preschool-" + width + ".png"), fullPage: true});
      await page.locator('#playModes a[data-play-mode="listen"]').click();
      await page.locator('#activity[data-mode="listen"]').waitFor({state: "visible"});
      await page.goBack();
      await page.locator("#homeFree").click();
      assert.ok(await page.locator("#playPurposes").isVisible());
      assert.ok(await page.locator("#purposes").isVisible());
      await noOverflow(page);
      await page.locator("#homePreschool").focus();
      await page.keyboard.press("Enter");
      assert.ok(await page.locator("#playPurposes").isVisible());
      assert.equal(await page.locator("#purposes").isVisible(), false);

      await page.goto(origin + "/kanji-home.html?grade=4");
      await page.locator('[data-home-grade="4"][aria-pressed="true"]').waitFor();
      assert.ok(await page.locator("#purposes").isVisible());
      assert.equal(await page.locator("#playPurposes").isVisible(), false);
      assert.match(await page.locator("#gradeStatus").textContent(), /4年配当.*202字/);
      assert.equal(await page.locator("#homePractice").getAttribute("href"), "./index.html");
      assert.equal(await page.locator("#homeTest").getAttribute("href"), "./test.html");
      for (let grade = 1; grade <= 6; grade++) {
        await page.locator('[data-home-grade="' + grade + '"]').click();
        assert.equal(await page.locator("#homeStudy").getAttribute("href"), "./kanji-study.html?grade=" + grade);
        assert.equal(await page.locator("#homeContrast").getAttribute("href"), "./kanji-contrast.html?grade=" + grade);
        assert.equal(await page.locator("#homeLibrary").getAttribute("href"), "./kanji-library.html?grade=" + grade);
      }
      await noOverflow(page);
      if ([390, 1440].includes(width)) await page.screenshot({path: path.join(out, "home-school-" + width + ".png"), fullPage: true});
      await page.goto(origin + "/kanji-home.html?grade=99");
      await page.locator('[data-home-grade="1"][aria-pressed="true"]').waitFor();
      assert.ok(await page.locator("#purposes").isVisible());
      await checkStorage(page);
      return {stages: ["preschool", "school", "free"], grades: 6, legacyPurposeCards: 4};
    }, width);
  }

  const resume = Core.createProgress();
  resume.saveEnabled = true;
  resume.homeSelection = {stage: "free", grade: 5};
  resume.lastActivity = {mode: "sounds", seed: 8901, level: 1};
  const resumeBytes = JSON.stringify(resume);
  await run("saved-home-selection-and-resume", async ({page}) => {
    await page.goto(origin + "/kanji-home.html");
    await page.locator("#homeResume").waitFor({state: "visible"});
    assert.ok(await page.locator("#playPurposes").isVisible());
    assert.ok(await page.locator("#purposes").isVisible());
    assert.equal(await page.locator("#homeRemember").isChecked(), true);
    assert.equal(await page.locator("body").getAttribute("data-home-stage"), "free");
    assert.equal(await page.locator("#homeFree").getAttribute("aria-pressed"), "true");
    await checkStorage(page, resumeBytes);
    const href = new URL(await page.locator("#homeResume").getAttribute("href"), origin);
    assert.equal(href.searchParams.get("mode"), "sounds");
    assert.equal(href.searchParams.get("seed"), "8901");
    await page.locator("#homeResume").click();
    await page.locator('#activity[data-mode="sounds"]').waitFor({state: "visible"});
    assert.equal(await page.locator("#activity").getAttribute("data-seed"), "8901");
    assert.deepEqual(await page.evaluate(names => Object.fromEntries(names.map(name => [name, localStorage.getItem(name)])), Object.keys(legacy)), legacy);
    return {resume: resume.lastActivity, remembered: resume.homeSelection};
  }, 390, resumeBytes);

  await run("home-corrupt-save-is-read-only", async ({page}) => {
    await page.goto(origin + "/kanji-home.html");
    await page.locator("#homePreschool").waitFor();
    assert.equal(await page.locator("#homeResume").isVisible(), false);
    assert.ok((await page.locator("#homeSaveStatus").textContent()).trim().length > 0);
    await page.locator("#homeFree").click();
    await page.locator('[data-home-grade="3"]').click();
    await checkStorage(page, "{broken-existing-progress");
    return {originalBytesPreserved: true};
  }, 390, "{broken-existing-progress");

  await run("print-guide-four-a4-pages", async ({page}) => {
    await page.goto(origin + "/kotoba-play-guide.html");
    await page.locator("#guideCards [data-item-id]").first().waitFor();
    assert.equal(await page.locator("#guideCards [data-item-id]").count(), 12);
    assert.deepEqual(await page.locator(".print-page").evaluateAll(elements => elements.map(element => element.dataset.printPage)), ["1", "2", "3", "4"]);
    assert.ok((await page.locator('.print-page[data-print-page="4"]').textContent()).includes("大人"));
    for (const mode of modes) assert.ok(await page.locator('a[href="./kotoba-play.html?mode=' + mode + '"]').count() > 0);
    assert.ok(await page.locator('a[href="./kanji-home.html"]').count() > 0);
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(image => image.decode())); });
    await noOverflow(page);
    await page.screenshot({path: path.join(out, "guide-screen-1440.png"), fullPage: true});
    await page.evaluate(() => { window.__printCalls = 0; window.print = () => { window.__printCalls++; }; });
    await page.locator("#guidePrint").click();
    await page.waitForFunction(() => window.__printCalls === 1);
    assert.equal(await page.evaluate(() => window.__printCalls), 1);
    const pdfs = [];
    for (const mono of [false, true]) {
      await page.locator("#guideMono").setChecked(mono);
      assert.equal(await page.locator("body").evaluate(element => element.classList.contains("mono")), mono);
      await page.emulateMedia({media: "print"});
      assert.equal(await page.locator("#guidePrint").isVisible(), false);
      const name = "kotoba-play-guide-" + (mono ? "mono" : "color") + ".pdf";
      const filename = path.join(out, name);
      await page.pdf({path: filename, preferCSSPageSize: true, printBackground: true});
      const info = execFileSync("pdfinfo", [filename], {encoding: "utf8"});
      assert.match(info, /^Pages:\s+4\s*$/m, "Guide must produce exactly four pages");
      assert.match(info, /^Page size:.*\(A4\)/m);
      await fs.writeFile(path.join(out, name.replace(/\.pdf$/, ".info.txt")), info);
      pdfs.push({file: name, pages: 4, size: "A4", mono});
      await page.emulateMedia({media: "screen"});
    }
    await checkStorage(page);
    return {cards: 12, pdfs};
  }, 1440);

  for (const width of [320, 375, 390, 768, 1024]) {
    await run("guide-responsive-" + width, async ({page}) => {
      await page.goto(origin + "/kotoba-play-guide.html");
      await page.locator("#guideCards [data-item-id]").first().waitFor();
      await noOverflow(page);
      assert.ok(await page.locator("#guidePrint").isVisible());
      if (width === 390) await page.screenshot({path: path.join(out, "guide-screen-390.png"), fullPage: true});
      await checkStorage(page);
      return {printGuideResponsive: true};
    }, width);
  }

  console.log("Kotoba navigation checks passed: six widths, five activity links, six grades, local resume and four-page A4 color/mono guides");
}

main().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  if (browser) await browser.close();
  server.close();
});
