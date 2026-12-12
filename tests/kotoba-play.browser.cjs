"use strict";

// Browser integration checks. Generator semantics are checked separately by the
// independent examples and seed checks in kotoba-play.test.cjs.
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const http = require("node:http");
const {chromium} = require("playwright");

const root = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const out = path.resolve(process.env.KOTOBA_LANGUAGE_QA_DIR || path.join(root, "artifacts/language"));
const Core = require(path.join(root, "kotoba-play-core.js"));
const modes = ["listen", "sounds", "describe", "group", "story"];
const widths = [320, 375, 390, 768, 1024, 1440];
const legacy = {
  "kotoba-v1": "language-qa-existing-practice",
  "kotoba-test-draft-v1": "language-qa-existing-draft",
  "kotoba-test-library-v1": "language-qa-existing-library"
};
const storageKey = "kotoba-play-v1";
const results = [];
const mime = {".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml"};
const server = http.createServer(async (request, response) => {
  try {
    const filename = path.resolve(root, "." + decodeURIComponent(new URL(request.url, "http://localhost").pathname));
    if (!filename.startsWith(root + path.sep)) throw new Error("Outside fixture root");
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

// These are synthetic browser voices, not a claim about real device audio.
function installEnvironment({sentinels, ownValue, speechMode, storageMode}) {
  const nativeSet = Storage.prototype.setItem;
  const nativeGet = Storage.prototype.getItem;
  try {
    for (const [key, value] of Object.entries(sentinels)) {
      if (localStorage.getItem(key) === null) nativeSet.call(localStorage, key, value);
    }
    if (ownValue !== undefined && localStorage.getItem("kotoba-play-v1") === null) {
      nativeSet.call(localStorage, "kotoba-play-v1", ownValue);
    }
  } catch {}
  window.__storageWrites = [];
  window.__readNativeStorage = key => nativeGet.call(localStorage, key);
  if (storageMode === "read-denied") Storage.prototype.getItem = function (key) {
    if (key === "kotoba-play-v1") throw new DOMException("Synthetic storage denial", "SecurityError");
    return nativeGet.call(this, key);
  };
  Storage.prototype.setItem = function (key, value) {
    window.__storageWrites.push({operation: "set", key: String(key)});
    if (storageMode === "quota" && key === "kotoba-play-v1") throw new DOMException("Synthetic storage quota", "QuotaExceededError");
    return nativeSet.call(this, key, value);
  };
  const nativeRemove = Storage.prototype.removeItem;
  Storage.prototype.removeItem = function (key) {
    window.__storageWrites.push({operation: "remove", key: String(key)});
    return nativeRemove.call(this, key);
  };
  const nativeClear = Storage.prototype.clear;
  Storage.prototype.clear = function () {
    window.__storageWrites.push({operation: "clear"});
    return nativeClear.call(this);
  };
  window.__speechCalls = [];
  window.__speechCancels = 0;
  const voices = [
    {name: "QA local Japanese", lang: "ja-JP", localService: true, default: true, voiceURI: "qa-local"},
    {name: "QA remote Japanese", lang: "ja-JP", localService: false, default: false, voiceURI: "qa-remote"}
  ];
  class Utterance {
    constructor(text) { this.text = text; this.rate = 1; this.lang = ""; this.voice = null; }
    addEventListener(type, handler) { this["on" + type] = handler; }
    removeEventListener(type, handler) { if (this["on" + type] === handler) this["on" + type] = null; }
  }
  const speech = {
    speaking: false, pending: false, paused: false,
    getVoices() { return speechMode === "unavailable" ? [] : voices; },
    addEventListener() {}, removeEventListener() {},
    cancel() { window.__speechCancels++; this.speaking = false; },
    speak(utterance) {
      if (speechMode === "throw") throw new Error("Synthetic speech failure");
      this.speaking = true;
      window.__speechCalls.push(utterance);
      queueMicrotask(() => utterance.onstart && utterance.onstart({type: "start"}));
    },
    pause() { this.paused = true; }, resume() { this.paused = false; }
  };
  Object.defineProperty(window, "SpeechSynthesisUtterance", {configurable: true, value: Utterance});
  Object.defineProperty(window, "speechSynthesis", {configurable: true, value: speech});
}

async function fixture(width = 390, options = {}) {
  const context = await browser.newContext({viewport: {width, height: 900}, reducedMotion: "reduce"});
  await context.addInitScript(installEnvironment, {sentinels: legacy, speechMode: options.speechMode || "normal", ...options});
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const evidence = {pageErrors: [], externalRequests: [], failedRequests: []};
  page.on("pageerror", error => evidence.pageErrors.push(error.message));
  page.on("requestfailed", request => evidence.failedRequests.push({url: request.url(), error: request.failure()?.errorText}));
  page.on("response", response => { if (response.status() >= 400) evidence.failedRequests.push({url: response.url(), status: response.status()}); });
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) {
      evidence.externalRequests.push(route.request().url());
      return route.abort();
    }
    return route.continue();
  });
  return {context, page, evidence};
}

async function legacyUnchanged(page) {
  assert.deepEqual(await page.evaluate(keys => Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)])), Object.keys(legacy)), legacy);
  assert.deepEqual(await page.evaluate(() => window.__storageWrites.filter(operation => operation.operation === "clear" || operation.key !== "kotoba-play-v1")), []);
}

async function noErrors(f, expectedFailure = false) {
  assert.deepEqual(f.evidence.pageErrors, [], "Uncaught page error");
  assert.deepEqual(f.evidence.externalRequests, [], "The app requested a remote service");
  if (!expectedFailure) assert.deepEqual(f.evidence.failedRequests, [], "A local asset did not load");
  await legacyUnchanged(f.page);
}

async function run(name, callback, options = {}) {
  const started = Date.now();
  const f = await fixture(options.width || 390, options);
  try {
    const detail = await callback(f);
    await noErrors(f, Boolean(options.expectedFailure));
    results.push({name, status: "passed", durationMs: Date.now() - started, ...detail});
  } catch (error) {
    const screenshot = name.replace(/[^a-z0-9-]/gi, "-") + "-failure.png";
    try { await f.page.screenshot({path: path.join(out, screenshot), fullPage: true}); } catch {}
    results.push({name, status: "failed", durationMs: Date.now() - started, error: error.stack, screenshot, evidence: f.evidence});
    throw error;
  } finally {
    await f.context.close();
    await fs.writeFile(path.join(out, "browser-results.json"), JSON.stringify({suite: "kotoba-play", viewportWidths: widths, audio: "Synthetic browser API lifecycle tests; real-device listening remains a manual check", results}, null, 2) + "\n");
  }
}

async function activity(page) {
  const state = await page.locator("#activity").evaluate(element => ({mode: element.dataset.mode, seed: element.dataset.seed, level: Number(element.dataset.level)}));
  assert.ok(modes.includes(state.mode));
  const seed = /^\d+$/.test(state.seed) ? Number(state.seed) : state.seed;
  const generated = Core.makeActivity(state.mode, seed, {level: state.level});
  assert.equal(await page.locator("#activity").getAttribute("data-activity-id"), generated.id);
  return generated;
}

async function openActivity(page, mode, seed = 2468, level = 1) {
  await page.goto(origin + "/kotoba-play.html?mode=" + mode + "&seed=" + seed + "&level=" + level);
  await page.locator("#activity").waitFor({state: "visible"});
  await page.waitForLoadState("networkidle");
  assert.equal(await page.locator("#activity").getAttribute("data-mode"), mode);
  return activity(page);
}

async function answer(page, current, options = {}) {
  if (current.mode === "listen") {
    for (let index = 0; index < current.answer.length; index++) {
      const placement = current.answer[index];
      await page.locator('#choiceCards button[data-item-id="' + placement.itemId + '"]').click();
      const otherSlots = current.answer.filter((_, other) => other !== index).map(step => step.slot);
      const slot = options.wrong && index === 0 ? [0, 1, 2].find(value => value !== placement.slot && !otherSlots.includes(value)) : placement.slot;
      await page.locator('#placementBoard button[data-slot="' + slot + '"]').click();
    }
  } else if (current.mode === "sounds") {
    const count = options.wrong ? current.answer % 6 + 1 : current.answer;
    await page.locator('#soundChoices button[data-count="' + count + '"]').click();
  } else if (current.mode === "group") {
    const selected = options.wrong ? [current.choiceIds.find(id => !current.answer.includes(id))] : current.answer;
    for (const id of selected) await page.locator('#choiceCards button[data-item-id="' + id + '"]').click();
  } else if (current.mode === "story") {
    for (const id of current.choiceIds.slice().reverse()) await page.locator('#choiceCards button[data-item-id="' + id + '"]').click();
  }
  if (["describe", "story"].includes(current.mode)) {
    await page.locator("#finishShared").click();
    await page.locator('#result[data-result="shared"]').waitFor({state: "visible"});
  } else {
    await page.locator("#checkAnswer").click();
    await page.locator('#result[data-result="' + (options.wrong ? "retry" : "correct") + '"]').waitFor({state: "visible"});
  }
}

async function parentPanel(page) {
  if (!(await page.locator("#parentDetails").evaluate(element => element.open))) await page.locator("#parentDetails > summary").click();
}

async function audioSupport(page) {
  if (!(await page.locator("#audioSupport").evaluate(element => element.open))) await page.locator("#audioSupport > summary").click();
}

async function saved(page) {
  return page.evaluate(key => { const value = localStorage.getItem(key); return value === null ? null : JSON.parse(value); }, storageKey);
}

async function saveOn(page) {
  await parentPanel(page);
  await page.locator("#saveEnabled").check();
  await page.waitForFunction(key => { try { return JSON.parse(localStorage.getItem(key)).saveEnabled === true; } catch { return false; } }, storageKey);
}

async function geometry(page) {
  return page.evaluate(() => {
    const selectors = ["#choiceCards button", "#placementBoard button", "#soundChoices button", "#checkAnswer", "#finishShared", "#nextActivity"];
    const buttons = [...document.querySelectorAll(selectors.join(","))].filter(element => element.getClientRects().length && !element.disabled);
    const bounds = selector => {
      const element = document.querySelector(selector);
      if (!element?.getClientRects().length) return null;
      const rect = element.getBoundingClientRect();
      return {top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height};
    };
    return {
      overflow: document.documentElement.scrollWidth > innerWidth + 2,
      smallTargets: buttons.filter(element => element.getBoundingClientRect().height < 55).map(element => ({id: element.id, text: element.textContent, height: element.getBoundingClientRect().height})),
      language: document.documentElement.lang,
      mainCount: document.querySelectorAll("main").length,
      h1Count: document.querySelectorAll("h1").length,
      audioSupportOpen: document.getElementById("audioSupport").open,
      viewportHeight: innerHeight,
      firstPicture: bounds("#choiceCards .picture"),
      placementBoard: bounds("#placementBoard"),
      beatTap: bounds("#beatTap"),
      unlabeledButtons: [...document.querySelectorAll("button")].filter(element => element.getClientRects().length && !element.textContent.trim() && !element.getAttribute("aria-label") && !element.querySelector("img[alt]" )).map(element => element.id)
    };
  });
}

async function tabTo(page, selector, backwards = false) {
  const target = page.locator(selector);
  assert.equal(await target.count(), 1, "Keyboard target must be unique: " + selector);
  for (let steps = 0; steps < 70; steps++) {
    if (await target.evaluate(element => document.activeElement === element)) return steps;
    await page.keyboard.press(backwards ? "Shift+Tab" : "Tab");
  }
  assert.fail("Could not reach the enabled keyboard target with Tab: " + selector);
}

async function keyboardFocus(page, selector, checkpoint) {
  const focus = await page.evaluate(expected => {
    const element = document.activeElement;
    return {
      tag: element?.tagName,
      id: element?.id,
      itemId: element?.dataset?.itemId || null,
      slot: element?.dataset?.slot || null,
      matches: Boolean(element?.matches(expected)),
      connected: Boolean(element?.isConnected),
      visible: Boolean(element?.getClientRects().length),
      disabled: Boolean(element?.disabled),
      outline: element ? getComputedStyle(element).outlineStyle : null,
      outlineWidth: element ? parseFloat(getComputedStyle(element).outlineWidth) : 0,
      shadow: element ? getComputedStyle(element).boxShadow : null
    };
  }, selector);
  assert.notEqual(focus.tag, "BODY", checkpoint + " lost focus to body");
  assert.equal(focus.matches, true, checkpoint + " focused the wrong control: " + JSON.stringify(focus));
  assert.equal(focus.connected && focus.visible && !focus.disabled, true, checkpoint + " did not leave a usable focused control");
  return {checkpoint, expected: selector, ...focus};
}

async function main() {
  await fs.mkdir(out, {recursive: true});
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  origin = "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch();
  for (const width of widths) {
    await run("responsive-" + width, async ({page}) => {
      const measurements = [];
      for (const mode of modes) {
        const current = await openActivity(page, mode);
        assert.ok((await page.locator("#question").textContent()).trim().length > 0);
        const size = await geometry(page);
        assert.equal(size.overflow, false, mode + " overflows at " + width);
        assert.deepEqual(size.smallTargets, [], mode + " has a small child target");
        assert.match(size.language, /^ja/);
        assert.equal(size.mainCount, 1);
        assert.equal(size.h1Count, 1);
        assert.equal(size.audioSupportOpen, false, "Optional audio controls should start collapsed");
        assert.deepEqual(size.unlabeledButtons, []);
        if (width === 390) {
          // Measure the clipped picture frame, not the much larger sprite atlas
          // image inside it. The child should see a usable picture immediately.
          assert.ok(size.firstPicture && size.firstPicture.width > 0 && size.firstPicture.height > 0, mode + " has no initial picture");
          assert.ok(size.firstPicture.top >= -1 && size.firstPicture.bottom <= size.viewportHeight + 1, mode + " initial picture is outside the viewport: " + JSON.stringify(size.firstPicture));
          if (mode === "listen") assert.ok(size.placementBoard && size.placementBoard.top >= 0 && size.placementBoard.top < 900, "Listening placement board starts below the first screen: " + JSON.stringify(size.placementBoard));
          if (mode === "sounds") assert.ok(size.beatTap && size.beatTap.top >= 0 && size.beatTap.top < 900, "Beat tap starts below the first screen: " + JSON.stringify(size.beatTap));
          await page.screenshot({path: path.join(out, mode + "-first-screen-390.png")});
        }
        assert.equal(await page.evaluate(() => window.__speechCalls.length), 0, "Speech started without a user gesture");
        assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey), null, "Saving was not opt-in");
        if ([320, 390, 1440].includes(width)) await page.screenshot({path: path.join(out, mode + "-" + width + ".png"), fullPage: true});
        await answer(page, current);
        assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey), null, "Completing an activity enabled saving");
        measurements.push({mode, ...size});
      }
      return {width, measurements};
    }, {width});
  }

  await run("retry-support-and-opt-in", async ({page}) => {
    let current = await openActivity(page, "listen", 503, 2);
    await saveOn(page);
    await answer(page, current, {wrong: true});
    await page.locator("#resetAnswer").click();
    await page.locator("#hintButton").click();
    assert.ok(await page.locator("#hintPanel").isVisible());
    await audioSupport(page);
    await page.locator("#captionToggle").click();
    assert.ok(await page.locator("#captionText").isVisible());
    await page.locator("#adultRead").click();
    await answer(page, current);
    let state = await saved(page);
    let record = state.records[state.records.length - 1];
    assert.equal(record.result, "correct");
    assert.ok(record.attempts >= 2, "Retry was erased by resetting the placement");
    for (const key of ["hint", "caption", "adultRead"]) assert.equal(record.help[key], true, key + " support was not recorded");
    const previousRecords = (await saved(page)).records;
    await page.reload();
    await page.locator("#activity").waitFor({state: "visible"});
    assert.deepEqual((await saved(page)).records, previousRecords, "Loading rewrote observation history");
    await parentPanel(page);
    await page.locator("#saveEnabled").uncheck();
    const afterOptOut = await page.evaluate(key => localStorage.getItem(key), storageKey);
    current = await activity(page);
    await answer(page, current);
    assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey), afterOptOut, "Activity wrote after opting out");
    return {observedResult: record.result, attempts: record.attempts, help: record.help};
  });

  await run("three-activities-and-open-expression", async ({page}) => {
    await openActivity(page, "describe", 721);
    await saveOn(page);
    for (let index = 0; index < 3; index++) {
      await answer(page, await activity(page));
      await page.locator("#nextActivity").click();
    }
    await page.locator("#summary").waitFor({state: "visible"});
    assert.ok((await page.locator("#summaryRows").textContent()).trim().length > 0);
    assert.ok((await page.locator("#recommendedAction").textContent()).trim().length > 0);
    const state = await saved(page);
    assert.equal(state.records.length, 3);
    assert.ok(state.records.every(record => record.result === "shared"));
    await page.locator("#modeMenu").click();
    for (const mode of modes) assert.ok(await page.locator('#modeCards [data-mode="' + mode + '"]').isVisible());
    return {completed: 3, results: state.records.map(record => record.result)};
  });

  await run("speech-lifecycle-and-replay", async ({page}) => {
    const current = await openActivity(page, "listen", 842, 2);
    await saveOn(page);
    assert.equal(await page.evaluate(() => window.__speechCalls.length), 0);
    await page.locator("#speechPlay").click();
    await page.waitForFunction(() => window.__speechCalls.length === 1);
    assert.deepEqual(await page.evaluate(() => ({text: window.__speechCalls[0].text, local: window.__speechCalls[0].voice.localService})), {text: current.speech, local: true});
    await audioSupport(page);
    await page.locator('#rateControls [data-rate="0.8"]').click();
    await page.locator("#speechPlay").click();
    assert.equal(await page.evaluate(() => window.__speechCalls.at(-1).rate), 0.8);
    assert.equal((await activity(page)).id, current.id, "Replay generated a new task");
    await page.locator("#speechStop").click();
    const stops = await page.evaluate(() => window.__speechCancels);
    await page.locator("#speechPlay").click();
    await answer(page, current);
    const record = (await saved(page)).records.at(-1);
    assert.equal(record.help.replay, true);
    await page.locator("#nextActivity").click();
    assert.ok(await page.evaluate(count => window.__speechCancels > count, stops), "Next task did not cancel speech");
    const nextId = (await activity(page)).id;
    const nextVoiceStatus = await page.locator("#voiceStatus").textContent();
    await page.evaluate(() => { const old = window.__speechCalls[0]; old.onerror && old.onerror({error: "interrupted"}); old.onend && old.onend({type: "end"}); });
    assert.equal((await activity(page)).id, nextId, "Stale speech callback altered the new task");
    assert.equal(await page.locator("#voiceStatus").textContent(), nextVoiceStatus, "Stale speech callback altered the new task's status");
    await page.locator("#speechPlay").click();
    const beforeHidden = await page.evaluate(() => window.__speechCancels);
    await page.evaluate(() => { Object.defineProperty(document, "hidden", {configurable: true, value: true}); Object.defineProperty(document, "visibilityState", {configurable: true, value: "hidden"}); document.dispatchEvent(new Event("visibilitychange")); });
    assert.ok(await page.evaluate(count => window.__speechCancels > count, beforeHidden), "Hidden page kept speaking");
    return {replayRecorded: record.help.replay, staleCallbackChecked: true, syntheticVoice: true};
  });

  for (const speechMode of ["throw", "unavailable"]) {
    await run("speech-fallback-" + speechMode, async ({page}) => {
      const current = await openActivity(page, "listen", 191);
      await saveOn(page);
      if (await page.locator("#speechPlay").isEnabled()) await page.locator("#speechPlay").click();
      await audioSupport(page);
      assert.ok(await page.locator("#adultRead").isVisible());
      await page.locator("#adultRead").click();
      await answer(page, current);
      assert.equal((await saved(page)).records.at(-1).help.adultRead, true);
      return {fallback: "adultRead", syntheticFailure: speechMode};
    }, {speechMode});
  }

  await run("corrupt-progress-preserved", async ({page}) => {
    const original = "{not-valid-existing-json";
    const current = await openActivity(page, "sounds", 187);
    await parentPanel(page);
    assert.ok((await page.locator("#progressStatus").textContent()).trim().length > 0);
    await answer(page, current);
    await page.locator("#nextActivity").click();
    assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey), original);
    assert.deepEqual(await page.evaluate(() => window.__storageWrites), []);
    await parentPanel(page);
    const recovery = Core.createProgress();
    await page.locator("#importFile").setInputFiles({name: "recovered-record.json", mimeType: "application/json", buffer: Buffer.from(Core.exportProgress(recovery))});
    await page.locator("#importPreview").waitFor({state: "visible"});
    assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey), original, "Recovery preview replaced the original bytes");
    await page.locator("#confirmImport").click();
    assert.deepEqual(await saved(page), recovery);
    assert.equal(await page.locator("#saveEnabled").isDisabled(), false, "Confirmed recovery left saving permanently blocked");
    assert.equal(await page.locator("#saveEnabled").isChecked(), false);
    return {originalBytesPreservedUntilExplicitRecovery: true, recoveryKeepsAutomaticSavingOff: true};
  }, {ownValue: "{not-valid-existing-json"});

  for (const storageMode of ["read-denied", "quota"]) {
    await run("storage-fallback-" + storageMode, async ({page}) => {
      const current = await openActivity(page, "sounds", 409);
      await parentPanel(page);
      if (storageMode === "quota") await page.locator("#saveEnabled").check();
      else assert.equal(await page.locator("#saveEnabled").isDisabled(), true);
      assert.ok((await page.locator("#progressStatus").textContent()).trim().length > 0);
      await answer(page, current);
      assert.equal(await page.evaluate(key => window.__readNativeStorage(key), storageKey), null);
      await page.locator("#nextActivity").click();
      assert.ok(await page.locator("#activity").isVisible());
      return {failure: storageMode, activityRemainedUsable: true, persisted: false};
    }, {storageMode});
  }

  await run("import-preview-export-and-explicit-delete", async ({page}) => {
    let current = await openActivity(page, "group", 291);
    await saveOn(page);
    await answer(page, current);
    const before = await page.evaluate(key => localStorage.getItem(key), storageKey);
    await parentPanel(page);
    const downloadPromise = page.waitForEvent("download");
    await page.locator("#exportProgress").click();
    const download = await downloadPromise;
    const downloadPath = await download.path();
    const exported = JSON.parse(await fs.readFile(downloadPath, "utf8"));
    assert.equal(exported.schemaVersion, 1);
    assert.equal(exported.appId, "kotoba-play");
    assert.equal(exported.records.length, 1);
    const replacement = {...exported, lastActivity: {mode: "sounds", seed: 7654, level: 1}, records: []};
    const upload = {name: "observation.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(replacement))};
    await page.locator("#importFile").setInputFiles(upload);
    await page.locator("#importPreview").waitFor({state: "visible"});
    assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey), before, "Preview applied without confirmation");
    await page.locator("#cancelImport").click();
    assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey), before);
    await page.locator("#importFile").setInputFiles(upload);
    await page.locator("#importPreview").waitFor({state: "visible"});
    await page.locator("#confirmImport").click();
    assert.equal((await saved(page)).records.length, 0);
    const afterImport = await page.evaluate(key => localStorage.getItem(key), storageKey);
    await page.locator("#importFile").setInputFiles({name: "invalid.json", mimeType: "application/json", buffer: Buffer.from('{"schemaVersion":99,"html":"<img src=x onerror=window.__injected=true>"}')});
    assert.equal(await page.locator("#confirmImport").isVisible(), false);
    assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey), afterImport);
    assert.equal(await page.evaluate(() => Boolean(window.__injected)), false);
    await page.locator("#forgetProgress").click();
    assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey), afterImport);
    await page.locator("#cancelForget").click();
    assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey), afterImport);
    await page.locator("#forgetProgress").click();
    await page.locator("#confirmForget").click();
    assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey), null);
    return {exportedRecords: 1, importRequiredConfirmation: true, deleteRequiredConfirmation: true};
  });

  await run("invalid-query-and-keyboard", async ({page}) => {
    await page.goto(origin + "/kotoba-play.html?mode=" + encodeURIComponent('<img src=x onerror="window.__injected=true">') + "&seed=NaN&level=-90");
    assert.equal(await page.evaluate(() => Boolean(window.__injected)), false);
    assert.equal(await page.locator('img[src="x"]').count(), 0);
    for (const mode of modes) assert.ok(await page.locator('#modeCards [data-mode="' + mode + '"]').isVisible());
    const focusCheckpoints = [];
    // Use the browser's real tab order. In particular, never repair a lost
    // focus with locator.focus() before the next choice/slot operation.
    await tabTo(page, '#modeCards [data-mode="listen"]');
    await page.keyboard.press("Enter");
    await page.waitForLoadState("networkidle");
    await tabTo(page, '#levelControls [data-level="2"]');
    await page.keyboard.press("Enter");
    await page.waitForLoadState("networkidle");
    const current = await activity(page);
    assert.equal(current.level, 2);
    assert.equal(current.answer.length, 2);
    const placedIds = [];
    for (const placement of current.answer) {
      await tabTo(page, '#choiceCards button[data-item-id="' + placement.itemId + '"]');
      await page.keyboard.press("Enter");
      await tabTo(page, '#placementBoard button[data-slot="' + placement.slot + '"]');
      await page.keyboard.press("Space");
      placedIds.push(placement.itemId);
      const expected = placedIds.length === current.answer.length ? "#checkAnswer" : '#choiceCards button[data-item-id="' + current.choiceIds.find(id => !placedIds.includes(id)) + '"]';
      // Assert immediately after the action, before any further Tab can conceal
      // a detached button losing focus during the board/choice render.
      focusCheckpoints.push(await keyboardFocus(page, expected, "listen-after-placement-" + placedIds.length));
    }
    const focus = focusCheckpoints.at(-1);
    assert.ok((focus.outline !== "none" && focus.outlineWidth > 0) || focus.shadow !== "none", "Keyboard focus is not visible");
    await page.keyboard.press("Enter");
    await page.locator('#result[data-result="correct"]').waitFor({state: "visible"});

    await tabTo(page, "#backToModes");
    await page.keyboard.press("Enter");
    await tabTo(page, '#modeCards [data-mode="story"]');
    await page.keyboard.press("Enter");
    await page.waitForLoadState("networkidle");
    const story = await activity(page);
    assert.equal(story.mode, "story");
    const order = [];
    for (const id of story.choiceIds.slice().reverse()) {
      await tabTo(page, '#choiceCards button[data-item-id="' + id + '"]');
      await page.keyboard.press("Enter");
      order.push(id);
      const expected = order.length === 3 ? "#finishShared" : '#choiceCards button[data-item-id="' + story.choiceIds.find(value => !order.includes(value)) + '"]';
      focusCheckpoints.push(await keyboardFocus(page, expected, "story-after-placement-" + order.length));
    }

    // Removing by choosing the selected card must move to the newly available
    // choice, then completing the order again must return to the action button.
    const removedByChoice = order[1];
    await tabTo(page, '#choiceCards button[data-item-id="' + removedByChoice + '"]', true);
    await page.keyboard.press("Space");
    order.splice(1, 1);
    focusCheckpoints.push(await keyboardFocus(page, '#choiceCards button[data-item-id="' + removedByChoice + '"]', "story-after-choice-removal"));
    assert.equal(await page.locator("#finishShared").isDisabled(), true);
    await page.keyboard.press("Enter");
    order.push(removedByChoice);
    focusCheckpoints.push(await keyboardFocus(page, "#finishShared", "story-after-choice-replacement"));

    // Removing from a placement slot rebuilds both DOM sections. This was the
    // path where the focused slot could disappear and leave focus on body.
    const removedBySlot = order[1];
    await tabTo(page, '#placementBoard button[data-slot="1"]', true);
    await page.keyboard.press("Space");
    order.splice(1, 1);
    focusCheckpoints.push(await keyboardFocus(page, '#choiceCards button[data-item-id="' + removedBySlot + '"]', "story-after-slot-removal"));
    assert.equal(await page.locator("#finishShared").isDisabled(), true);
    await page.keyboard.press("Enter");
    order.push(removedBySlot);
    focusCheckpoints.push(await keyboardFocus(page, "#finishShared", "story-after-slot-replacement"));
    await page.keyboard.press("Enter");
    await page.locator('#result[data-result="shared"]').waitFor({state: "visible"});
    return {keyboardOnlyAnswer: true, listeningPlacements: 2, storyPlacements: 3, storyRemovalPaths: ["choice", "slot"], focusCheckpoints};
  });

  await run("image-failure-keeps-navigation", async ({page}) => {
    await page.route("**/data/origins/**", route => route.abort());
    await page.route("**/data/language/sound-cards.png", route => route.abort());
    const current = await openActivity(page, "sounds", 185);
    await page.locator("#mediaNotice").waitFor({state: "visible"});
    assert.ok((await page.locator("#mediaNotice").textContent()).trim().length > 0);
    await saveOn(page);
    await answer(page, current);
    const record = (await saved(page)).records.at(-1);
    assert.ok(Object.values(record.help).some(Boolean), "Image failure was recorded without support");
    assert.equal(Core.isIndependentRecord(record), false, "Image failure was recorded as independent completion");
    await page.locator("#nextActivity").click();
    assert.ok(await page.locator("#activity").isVisible());
    await page.screenshot({path: path.join(out, "image-fallback-390.png"), fullPage: true});
    return {fallbackRecorded: record.help, navigationPreserved: true};
  }, {expectedFailure: true});

  console.log("Kotoba play browser checks passed: " + results.length + " cases, 6 widths, 5 activities, storage isolation, speech lifecycle and keyboard flow");
}

main().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  if (browser) await browser.close();
  server.close();
});
