import test from "node:test";
import assert from "node:assert/strict";
import { loadGenerator, World, settings, sorter, decide, ME } from "./harness.mjs";

const { generateScript, AGENT_VERSION } = await loadGenerator();
const script = (over, opts) => generateScript(settings(over), opts);
const S = script();
const msg = (m) => ({ error: { message: m } });
const LINK = "<https://list.example/u>";
const rule = (type, value, action, id = "R1ABC") => ({ rule_id: id, pattern_type: type, pattern_value: value, action, created_at: "2027-01-01T00:00:00Z" });
const inTrash = (w, email) => w.threads.filter((t) => t.box === "trash" && t.msgs[0].from.includes(email)).length;

// ---------------- 1. Upgrading with poisoned memory ----------------
const poisoned = {
  "news@shop.example": { action: "FLAG", reason: "Gemini returned no response", learnedOn: "9/1/2026" },
  "a@old.example": { action: "FLAG", reason: "No response from Gemini (HTTP 400)" },
  "b@old.example": { action: "FLAG", reason: "API error: timeout" },
  "c@old.example": { action: "FLAG", reason: "Could be either" },
  "d@old.example": { action: "TRASH", reason: "Gemini returned no response" },
  "keep-star@good.example": { action: "STAR", reason: "Work email" },
  "keep-trash@bad.example": { action: "TRASH", reason: "Junk" },
  "keep-unsub@list.example": { action: "UNSUB", reason: "Newsletter" },
};
for (const freq of ["action-only", "daily", "every-run"]) {
  test(`upgrade with poisoned memory: no questions from old entries (${freq})`, () => {
    const w = new World(script({ notificationFrequency: freq }), { gemini: sorter({}, "TRASH"), props: {
      agentMemory: JSON.stringify(poisoned),
      agentRules: JSON.stringify([rule("sender", "boss@work.example", "STAR"), rule("domain", "spam.example", "TRASH", "R2")]),
      flaggedThreads: "{}",
    } });
    for (const e of Object.keys(poisoned)) w.mail({ from: `X <${e}>`, subject: "Hi there", unsub: e.includes("unsub") ? LINK : undefined });
    w.hours(30, () => w.mail({ from: "Shop <news@shop.example>", subject: "Sale today" }));
    assert.equal(w.alerts().length, 0);
    const m = w.memory("agentMemory");
    assert.ok(Object.values(m).every((d) => d.action !== "FLAG" && !/no response|API error/i.test(d.reason)));
    assert.equal(m["keep-star@good.example"].reason, "Work email");
    assert.equal(m["keep-trash@bad.example"].reason, "Junk");
    assert.equal(m["keep-unsub@list.example"].reason, "Newsletter");
    assert.deepEqual(w.memory("agentRules").map((r) => r.rule_id), ["R1ABC", "R2"]);
    assert.equal(inTrash(w, "news@shop.example"), 31);
  });
}

test("upgrade re-sorts emails that were only flagged because of an error, and keeps real open questions", () => {
  const at = Date.parse("2027-02-28T09:00:00Z"), id = "B" + at.toString(36).toUpperCase();
  const w = new World(S, { gemini: sorter({ "real.example": "FLAG" }, "TRASH") });
  const bad = w.mail({ from: "S <s@shop.example>" }), real = w.mail({ from: "R <r@real.example>" });
  const item = (t, reason) => ({ from: t.msgs[0].from, subject: "x", reason, threadId: t.id, senderEmail: t.msgs[0].from.match(/<(.+)>/)[1], requestType: "general" });
  w.props.set("flaggedThreads", JSON.stringify({ [bad.id]: at, [real.id]: at }));
  w.props.set("pendingBatches", JSON.stringify([id]));
  w.props.set("pendingFlagged_" + id, JSON.stringify([item(bad, "Unsubscribe failed — manual action needed"), item(real, "Not sure who this is")]));
  w.hours(2, () => w.mail({ from: "R <r@real.example>" }));
  assert.equal(bad.box, "trash");
  assert.equal(real.box, "inbox");
  assert.equal(w.alerts().length, 0, "the old question is still waiting, so it isn't asked twice");
});

test("upgrade from daily mode: saved-up errors are dropped, real questions and actions are kept", () => {
  const w = new World(script({ notificationFrequency: "daily" }), { gemini: () => decide("TRASH") });
  const a = w.mail({ from: "S <s@shop.example>" }), b = w.mail({ from: "R <r@real.example>" });
  w.props.set("dailyDigest", JSON.stringify({ actioned: ["Did an old thing"], flagged: [
    { from: "S <s@shop.example>", subject: "x", reason: "No response from Gemini (HTTP 400)", threadId: a.id, senderEmail: "s@shop.example" },
    { from: "R <r@real.example>", subject: "y", reason: "Can't tell", threadId: b.id, senderEmail: "r@real.example" }] }));
  w.props.set("flaggedThreads", JSON.stringify({ [a.id]: w.now, [b.id]: w.now }));
  w.call();
  assert.equal(w.alerts().length, 1);
  assert.equal(w.asked("r@real.example"), 1);
  assert.equal(w.asked("s@shop.example"), 0);
  assert.match(w.sent[0].body, /Did an old thing/);
});

// ---------------- 3. When and how often questions are asked ----------------
for (const freq of ["action-only", "daily", "every-run"]) {
  test(`at most one question email a day, and a sender is only asked about again after 2 days (${freq})`, () => {
    const w = new World(script({ notificationFrequency: freq }), { start: "2027-03-01T00:10:00Z", gemini: () => decide("FLAG", "Can't tell") });
    w.hours(24 * 6, (h) => { w.mail({ from: `N <n${h}@new.example>` }); w.mail({ from: "Same <same@unsure.example>" }); });
    const days = w.alerts().map((a) => new Date(a.at).toISOString().slice(0, 10));
    assert.ok(days.length > 0);
    assert.equal(new Set(days).size, days.length);
    assert.ok(w.alerts().every((a) => new Date(a.at).getUTCHours() >= 8));
    const same = w.alerts().filter((a) => a.body.split("HOW TO HANDLE")[0].includes("same@unsure.example"));
    assert.equal(same.length, 3);
    same.slice(1).forEach((a, i) => assert.ok(a.at - same[i].at >= 47.75 * 3600000));
    assert.ok(w.alerts().filter((a) => a.thread.box === "inbox").length <= 2);
  });
}

// ---------------- Unanswered for 2 days: replaced by a new email ----------------
for (const freq of ["action-only", "daily", "every-run"]) {
  test(`an unanswered question email is trashed after 2 days and replaced; answers to the new one work (${freq})`, () => {
    const w = new World(script({ notificationFrequency: freq }), { start: "2027-03-01T08:10:00Z", gemini: () => decide("FLAG") });
    const a = w.mail({ from: "A <a@a.example>" }), b = w.mail({ from: "B <b@b.example>" }); w.hours(1);
    const first = w.alerts()[0];
    w.reply("IGNORE " + (first.body.indexOf("a@a.example") < first.body.indexOf("b@b.example") ? 1 : 2), first);
    w.hours(45); assert.equal(first.thread.box, "inbox"); assert.equal(w.alerts().length, 1);
    w.hours(4); assert.equal(first.thread.box, "trash"); assert.equal(w.alerts().length, 2);
    const second = w.alerts()[1];
    assert.match(second.body, /^This replaces an earlier email/); assert.match(second.body, /b@b\.example/); assert.doesNotMatch(second.body, /a@a\.example/);
    w.reply("TRASH 1", second); w.hours(24 * 4);
    assert.equal(b.box, "trash"); assert.equal(a.box, "inbox"); assert.equal(w.alerts().length, 2);
  });
}

test("ignored for 10 days: never more than one copy of the question in the inbox", () => {
  const w = new World(S, { gemini: () => decide("FLAG") }); w.mail({ from: "A <a@a.example>" });
  w.hours(240, () => assert.ok(w.alerts().filter((q) => q.thread.box === "inbox").length <= 1));
  assert.equal(w.alerts().length, 5);
});

test("the old question email stays until the new one is really sent", () => {
  const w = new World(S, { gemini: () => decide("FLAG") }); const a = w.mail({ from: "A <a@a.example>" }); w.hours(1);
  const first = w.alerts()[0]; w.failSend = true; w.hours(50); assert.equal(first.thread.box, "inbox");
  w.failSend = false; w.hours(2); assert.equal(first.thread.box, "trash"); assert.equal(w.asked("a@a.example"), 2);
  w.reply("TRASH 1", w.alerts()[1]); w.call(); assert.equal(a.box, "trash");
});

test("dealt with it yourself: the old question email goes, and no new one comes", () => {
  const w = new World(S, { gemini: () => decide("FLAG") }); const a = w.mail({ from: "A <a@a.example>" }); w.hours(1);
  a.msgs[0].unread = false; w.hours(72);
  assert.equal(w.alerts().length, 1); assert.equal(w.alerts()[0].thread.box, "trash");
});

test("old error alerts and mailing-list questions from earlier versions are not asked again", () => {
  const w = new World(S, { gemini: () => decide("TRASH"), web: () => 200 }), at = w.now - 3 * 86400000, id = "B" + at.toString(36).toUpperCase();
  const bad = w.mail({ from: "S <s@shop.example>" }), list = w.mail({ from: "L <l@list.example>", unsub: LINK });
  const alert = w.mail({ from: ME, subject: `2 email(s) need your attention [${id}]`, ageDays: 3 });
  const item = (t, reason, senderEmail) => ({ from: t.msgs[0].from, subject: "x", reason, threadId: t.id, senderEmail });
  w.props.set("flaggedThreads", JSON.stringify({ [bad.id]: at, [list.id]: at })); w.props.set("pendingBatches", JSON.stringify([id]));
  w.props.set("pendingFlagged_" + id, JSON.stringify([item(bad, "No response from Gemini (HTTP 400)", "s@shop.example"), item(list, "Not sure", "l@list.example")]));
  w.hours(3);
  assert.equal(w.alerts().length, 0); assert.deepEqual([bad, list, alert].map((t) => t.box), ["trash", "trash", "trash"]);
});

test("no question email when there is nothing new to ask", () => {
  const w = new World(S, { gemini: () => decide("FLAG") });
  w.mail({ from: "A <a@unsure.example>" });
  w.hours(24, () => w.mail({ from: "A <a@unsure.example>" }));
  assert.equal(w.alerts().length, 1);
  assert.equal(w.sent.length, 1);
});

test("a question is dropped if you deal with the email yourself first", () => {
  const w = new World(S, { start: "2027-03-01T02:00:00Z", gemini: () => decide("FLAG") });
  const t = w.mail({ from: "A <a@unsure.example>" }); w.call();
  t.msgs[0].unread = false; w.now += 8 * 3600000; w.call();
  assert.equal(w.alerts().length, 0);
});

test("mailing lists are never a question, even if Gemini says it's unsure", () => {
  const w = new World(S, { gemini: () => decide("FLAG") });
  w.mail({ from: "N <n@list.example>", unsub: LINK }); w.call();
  assert.equal(w.alerts().length, 0);
  assert.equal(inTrash(w, "list.example"), 1);
});

test("a question email that couldn't be sent is sent later, and replies to it work", () => {
  const w = new World(S, { gemini: () => decide("FLAG") });
  const t = w.mail({ from: "A <a@unsure.example>" });
  w.failSend = true; w.hours(12); assert.equal(w.alerts().length, 0);
  w.failSend = false; w.hours(1); assert.equal(w.alerts().length, 1);
  w.reply("TRASH 1"); w.call(); assert.equal(t.box, "trash");
});

// ---------------- 4. The agent's own emails ----------------
test("own emails are never starred or classified, even with your own domain trusted", () => {
  const w = new World(script({ trustedDomains: ["example.com"], notificationFrequency: "every-run" }), { gemini: sorter({ unsure: "FLAG" }, "TRASH") });
  w.mail({ from: "A <a@unsure.example>" }); w.mail({ from: "J <j@junk.example>" });
  w.call("setupTrigger()"); w.hours(5, (h) => w.mail({ from: `J <j${h}@junk.example>` }));
  assert.ok(w.sent.length >= 5);
  assert.ok(w.sent.every((s) => !s.thread.msgs[0].starred));
  assert.ok(w.prompts.every((p) => !p.includes(ME)));
});

test("own emails go to Trash after 7 days, not sooner; older versions' emoji subjects too; your mail stays", () => {
  const w = new World(S, { gemini: () => decide("STAR") });
  const own = (subject, ageDays, o = {}) => w.mail({ from: ME, subject, ageDays, ...o });
  const old = ["🚩 4 email(s) need your attention [BABC]", "🚩 2 email(s) need your attention", "✅ Gmail Agent active!", "📘 Gmail Agent: your learned rules", "Gmail Agent: commands processed", "Daily summary: 1 email(s) need your attention [BX]"].map((s) => own(s, 8, { starred: true }));
  const fresh = own("🚩 1 email(s) need your attention [BNEW]", 6);
  const active = own("🚩 1 email(s) need your attention [BACT]", 9); w.mail({ thread: active, from: ME, subject: "Re: ...", ageDays: 1, unread: false });
  const keep = [own("My notes on Gmail Agent: ideas", 30), own("Shopping list", 30), w.mail({ from: "F <f@friend.example>", subject: "Gmail Agent: what is it?", ageDays: 30 })];
  w.call();
  assert.deepEqual(old.map((t) => t.box), old.map(() => "trash"));
  assert.deepEqual([fresh, active, ...keep].map((t) => t.box), ["inbox", "inbox", "inbox", "inbox", "inbox"]);
});

test("a question email is trashed once every item is answered, not before", () => {
  const w = new World(S, { gemini: () => decide("FLAG") });
  w.mail({ from: "A <a@a.example>" }); w.mail({ from: "B <b@b.example>" }); w.call();
  const q = w.alerts()[0];
  w.reply("TRASH 1", q); w.call(); assert.equal(q.thread.box, "inbox");
  w.reply("IGNORE 2", q); w.call(); assert.equal(q.thread.box, "trash");
});

test("every agent email carries the version, and subjects have no emoji", () => {
  const w = new World(script({ notificationFrequency: "every-run" }, { license: { email: ME, key: "k" } }), { gemini: sorter({ unsure: "FLAG" }), web: () => 200 });
  w.props.set("licenseCheckedAt", String(w.now));
  w.mail({ from: "A <a@unsure.example>" }); w.call("setupTrigger()"); w.call();
  w.reply("RULES, REPORT, TRASH 1"); w.now += 3600000; w.mail({ from: "J <j@junk.example>" }); w.call();
  w.call("testOnRealEmails()");
  w.gemini = () => ({ code: 400, body: msg("API key not valid.") }); w.mail({ from: "K <k@k.example>" }); w.call();
  // Subscription ended
  const end = w.script.replace("https://www.herusoai.com/api/public/license", "https://license.example");
  const w2 = new World(end, { web: () => 403 }); const box = w2.sandbox.bind(w2);
  w2.sandbox = () => { const b = box(); b.UrlFetchApp.fetch = () => ({ getResponseCode: () => 403, getContentText: () => "{\"active\":false}" }); return b; };
  w2.call();
  const all = [...w.sent, ...w2.sent], kinds = [/is active/, /need your attention/, /learned rules/, /activity report/, /commands processed/, /this hour/, /test:/, /API key/, /subscription has ended/];
  for (const k of kinds) assert.ok(all.some((s) => k.test(s.subject)), "missing " + k);
  for (const s of all) { assert.ok(s.body.endsWith("Heruso AI agent version " + AGENT_VERSION), s.subject); assert.doesNotMatch(s.subject, /\p{Extended_Pictographic}/u); }
});

// ---------------- 5. Seeing what was done ----------------
test("action-only: actions ride along with the next question email; REPORT and showActivity show them on demand", () => {
  const w = new World(S, { gemini: sorter({ unsure: "FLAG" }), web: () => 500 });
  w.mail({ from: "N <n@list.example>", unsub: LINK }); w.hours(3);
  w.mail({ from: "J <j@junk.example>" }); w.hours(1);
  assert.equal(w.sent.length, 0, "no email just to report actions");
  w.call("showActivity()"); assert.match(w.logs.at(-1), /j@junk\.example/);
  w.mail({ from: "A <a@unsure.example>" }); w.hours(1);
  assert.match(w.alerts()[0].body, /WHAT I ALREADY DID:[\s\S]*j@junk\.example/);
  w.reply("REPORT"); w.hours(1);
  assert.match(w.sent.find((s) => /activity report/.test(s.subject)).body, /j@junk\.example/);
  assert.equal(w.alerts().length, 1);
});

test("daily: one email a day with everything, nothing repeated the next day", () => {
  const w = new World(script({ notificationFrequency: "daily" }), { start: "2027-03-01T00:10:00Z", gemini: () => decide("TRASH") });
  w.hours(72, (h) => w.mail({ from: `J <j${h}x@junk.example>`, subject: `Offer ${h}x` }));
  assert.equal(w.sent.length, 3);
  const listed = w.sent.flatMap((s) => s.body.match(/Offer \d+x/g));
  assert.equal(new Set(listed).size, listed.length);
  assert.ok(listed.length >= 56);
});
