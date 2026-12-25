import test from "node:test";
import assert from "node:assert/strict";
import { loadGenerator, World, settings, decide, ME } from "./harness.mjs";

const { generateScript } = await loadGenerator();
const script = (over, opts) => generateScript(settings(over), opts);
const S = script();
const LINK = "<https://list.example/u>";
const inTrash = (w, email) => w.threads.filter((t) => t.box === "trash" && t.msgs[0].from.includes(email)).length;

// ---------------- 2. Gemini failures ----------------
const msg = (m) => ({ error: { message: m } });
const failures = {
  "400 bad key": [{ code: 400, body: msg("API key not valid. Please pass a valid API key.") }, 1],
  "400 bad request": [{ code: 400, body: msg("Invalid JSON payload received.") }, 1],
  "403": [{ code: 403, body: msg("Permission denied") }, 1],
  "404 model gone": [{ code: 404, body: msg("models/x is not found") }, 1],
  "429": [{ code: 429, body: msg("Quota exceeded") }, 0],
  "500": [{ code: 500, body: msg("Internal") }, 0],
  "no connection": [new Error("DNS error"), 0],
  "200 without candidates": [{ code: 200, body: {} }, 0],
  "200 blocked by safety": [{ code: 200, body: { candidates: [{ finishReason: "SAFETY" }] } }, 0],
  "200 out of tokens": [{ code: 200, body: { candidates: [{ content: { parts: [] }, finishReason: "MAX_TOKENS" }] } }, 0],
  "200 not JSON": [{ code: 200, body: "<html>" }, 0],
  "200 unreadable answer": ["I believe this is probably a promotion.", 0],
};
for (const [name, [answer, warnings]] of Object.entries(failures)) for (const freq of ["action-only", "daily", "every-run"]) {
  test(`Gemini ${name} for 3 days (${freq}): no questions, at most one key warning a day`, () => {
    const w = new World(script({ notificationFrequency: freq }), { start: "2027-03-01T00:10:00Z", gemini: () => answer });
    w.hours(72, (h) => w.mail({ from: `S <a${h}@s${h}.example>`, unsub: h % 2 ? LINK : undefined }));
    assert.equal(w.alerts().length, 0);
    const warn = w.sent.filter((s) => /Gemini/.test(s.subject)), perDay = {};
    warn.forEach((s) => { const d = new Date(s.at).toISOString().slice(0, 10); perDay[d] = (perDay[d] || 0) + 1; });
    assert.ok(Object.values(perDay).every((n) => n === 1));
    assert.equal(warn.length > 0, !!warnings);
    assert.ok(w.threads.every((t) => t.box !== "trash"), "nothing is trashed on a failure");
    assert.equal(w.memory("agentMemory") && Object.keys(w.memory("agentMemory")).length, 0);
    assert.ok(!JSON.stringify([w.sent.map((s) => s.subject + s.body), w.logs]).includes("TEST_KEY"));
  });
}

test("after Gemini recovers, the waiting emails are sorted", () => {
  let up = false;
  const w = new World(S, { gemini: () => (up ? decide("TRASH") : { code: 503, body: "" }) });
  for (let i = 0; i < 5; i++) w.mail({ from: `S <a${i}@s.example>` });
  w.hours(2); up = true; w.hours(1);
  assert.equal(inTrash(w, "@s.example"), 5);
});

test("emails Gemini can't read don't hold up the rest, and are given up on after 5 tries", () => {
  const w = new World(S, { gemini: (p) => (p.includes("poison") ? { code: 200, body: { candidates: [{ finishReason: "SAFETY" }] } } : decide("TRASH")) });
  for (let i = 0; i < 6; i++) w.mail({ from: `S <a${i}@s.example>`, ageDays: 0.1 });
  for (let i = 0; i < 4; i++) w.mail({ from: `P <p${i}@poison.example>` });
  w.hours(20);
  assert.equal(inTrash(w, "@s.example"), 6);
  assert.equal(inTrash(w, "poison"), 0);
  assert.equal(w.alerts().length, 0);
  assert.equal(w.prompts.filter((p) => p.includes("p0@poison")).length, 5);
});

test("request body: current settings, key in a header, and a retry without the thinking option if refused", () => {
  const w = new World(S, { gemini: (p, { request }) => (request.generationConfig.thinkingConfig ? { code: 400, body: msg("Unsupported thinking level") } : decide("TRASH")) });
  w.mail(); w.call();
  const calls = w.fetches.filter((f) => /generativelanguage/.test(f.url));
  assert.equal(calls.length, 2);
  assert.match(calls[0].url, /models\/gemini-3\.5-flash-lite:generateContent$/);
  assert.equal(calls[0].opts.headers["x-goog-api-key"], "TEST_KEY");
  const cfg = JSON.parse(calls[0].opts.payload).generationConfig;
  assert.equal(cfg.temperature, undefined);
  assert.ok(cfg.maxOutputTokens >= 8192);
  assert.equal(inTrash(w, "shop.example"), 1);
});

test("the prompt says whether the email is a mailing list", () => {
  const w = new World(S, { gemini: () => decide("TRASH") });
  w.mail({ from: "A <a@a.example>" }); w.mail({ from: "B <b@b.example>", unsub: LINK }); w.call();
  const signal = (who) => w.prompts.find((p) => p.includes(who)).match(/Mailing list signal: (\w+)/)[1];
  assert.equal(signal("a@a.example"), "no");
  assert.equal(signal("b@b.example"), "YES");
});

// ---------------- Free daily limits are per model ----------------
const dayLimit = { code: 429, body: { error: { code: 429, message: "You exceeded your current quota. ".repeat(12), status: "RESOURCE_EXHAUSTED", details: [{ violations: [{ quotaId: "GenerateRequestsPerDayPerProjectPerModel-FreeTier" }] }] } } };
const models = (w) => w.fetches.filter((f) => /generativelanguage/.test(f.url)).map((f) => f.url.match(/models\/(.+):/)[1]);

test("a model that hit its daily limit, or is gone, is replaced by the next one and not tried again in that run", () => {
  for (const problem of [dayLimit, { code: 404, body: { error: { message: "model not found" } } }]) {
    const w = new World(S, { gemini: (p, { url }) => (/3\.5-flash-lite/.test(url) ? problem : decide("TRASH")) });
    const mail = [1, 2, 3].map((i) => w.mail({ from: `J <j${i}@j${i}.example>` })); w.call();
    assert.ok(mail.every((t) => t.box === "trash")); assert.equal(w.sent.length, 0);
    assert.equal(models(w).filter((m) => m === "gemini-3.5-flash-lite").length, 1);
  }
});

test("every model at its daily limit: nothing is touched or asked, and the test function stops and says why", () => {
  const w = new World(S, { gemini: () => dayLimit });
  const mail = [1, 2, 3].map((i) => w.mail({ from: `J <j${i}@j${i}.example>` })); w.call();
  assert.ok(mail.every((t) => t.box === "inbox")); assert.equal(w.sent.length, 0); assert.equal(models(w).length, 3);
  w.call("testOnRealEmails()"); assert.match(w.sent.at(-1).body, /free Gemini limit is used up/); assert.match(w.sent.at(-1).subject, /^Gmail Agent test: 1 emails tested/);
});
