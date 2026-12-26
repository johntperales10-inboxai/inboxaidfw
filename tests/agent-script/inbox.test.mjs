import test from "node:test";
import assert from "node:assert/strict";
import { loadGenerator, World, settings, sorter, decide, ME } from "./harness.mjs";

const { generateScript } = await loadGenerator();
const script = (over, opts) => generateScript(settings(over), opts);
const S = script();
const LINK = "<https://list.example/u>";
const HOUR = 3600000;
const rules = (...r) => ({ agentRules: JSON.stringify(r.map(([pattern_type, pattern_value, action], i) => ({ rule_id: "R" + i + "X", pattern_type, pattern_value, action, created_at: "2027-01-01T00:00:00Z" }))) });
const web = (w) => w.fetches.filter((f) => !/generativelanguage/.test(f.url));
const mentions = (w, text) => (w.memory("activityLog") || []).filter((a) => a.s.includes(text)).length;

// ---------------- Unsubscribing ----------------
const fails = { "HTTP 500": [() => 500, LINK], "no connection": [() => new Error("no DNS"), LINK], "no unsubscribe option": [() => 200, undefined], "invalid mailto": [() => 200, "<mailto:not-an-address>"] };
for (const [name, [answer, unsub]] of Object.entries(fails)) for (const how of ["Gemini", "learned rule"]) for (const freq of ["action-only", "daily", "every-run"]) {
  test(`unsubscribe fails (${name}, by ${how}, ${freq}) over 2 days: trashed, told once, never asked`, () => {
    const w = new World(script({ notificationFrequency: freq }), { start: "2027-03-01T00:10:00Z", gemini: () => decide("UNSUB"), web: answer, props: how === "Gemini" ? {} : rules(["sender", "news@shop.example", "UNSUB"]) });
    w.hours(48, () => w.mail({ from: "Shop <news@shop.example>", subject: "Big sale", unsub }));
    assert.equal(w.alerts().length, 0);
    assert.ok(w.threads.filter((t) => t.msgs[0].from.includes("shop")).every((t) => t.box === "trash"));
    assert.equal(mentions(w, "Couldn't unsubscribe from news@shop.example"), 1);
    const told = w.sent.filter((s) => s.body.includes("Couldn't unsubscribe from news@shop.example")).length;
    assert.equal(told, freq === "action-only" ? 0 : 1);
    assert.ok(web(w).length <= 1, "their link isn't hit again for every email");
  });
}

test("one-click, mailto and web link, in any order", () => {
  const run = (unsub, post, answer = () => 200) => { const w = new World(S, { gemini: () => decide("UNSUB"), web: answer }); const t = w.mail({ from: "N <n@list.example>", unsub, post }); w.call(); return { w, t }; };
  let r = run("<mailto:leave@list.example?subject=stop%20123&body=bye>, <https://list.example/u?id=1>", true);
  assert.equal(web(r.w)[0].opts.method, "post"); assert.equal(web(r.w)[0].opts.payload, "List-Unsubscribe=One-Click"); assert.equal(r.w.sent.length, 0);
  r = run("<mailto:leave@list.example?subject=stop%20123&body=bye>");
  assert.deepEqual([r.w.sent[0].to, r.w.sent[0].subject, r.w.sent[0].body], ["leave@list.example", "stop 123", "bye"]); assert.equal(r.t.box, "trash");
  r = run("<MAILTO:leave@list.example>"); assert.equal(r.w.sent[0].subject, "unsubscribe");
  r = run("<https://list.example/u>, <mailto:leave@list.example>", true, () => 405);
  assert.equal(r.w.sent[0].to, "leave@list.example", "falls back to email when one-click fails");
  r = run("<https://list.example/u>"); assert.equal(web(r.w)[0].opts.method, "get");
  r = run("<mailto:a@list.example,b@evil.example>"); assert.equal(r.w.sent.length, 0); assert.equal(r.t.box, "trash");
});

test("unusual header capitals are still recognized", () => {
  const w = new World(S, { gemini: () => decide("UNSUB") });
  w.mail({ from: "N <n@list.example>", unsub: LINK, headerName: "List-unsubscribe" }); w.call();
  assert.equal(web(w).length, 1);
});

// ---------------- Junk and people ----------------
test("junk and newsletters go, a real person and a trusted sender are only starred", () => {
  const w = new World(S, { gemini: sorter({ "junk.example": "TRASH", "list.example": "UNSUB", "bank.example": "STAR" }) });
  const junk = w.mail({ from: "J <j@junk.example>" }), news = w.mail({ from: "N <n@list.example>", unsub: LINK });
  const friend = w.mail({ from: "Pat <pat.friend-example@gmail.com>", subject: "Dinner?" });
  const coach = w.mail({ from: "Coach <coach@club.example>", unsub: LINK }), school = w.mail({ from: "Office <office@mail.school.example>", unsub: LINK });
  const bank = w.mail({ from: "Bank <alerts@bank.example>", subject: "Fraud alert" });
  w.hours(6);
  assert.deepEqual([junk.box, news.box], ["trash", "trash"]);
  for (const t of [friend, coach, school, bank]) { assert.equal(t.box, "inbox"); assert.equal(t.moves, 0); assert.ok(t.msgs[0].starred && t.msgs[0].unread); }
  assert.equal(web(w).length, 1);
  assert.ok(w.prompts.every((p) => !/friend-example@gmail|club\.example|school\.example/.test(p)));
});

test("a gmail.com sender with a List-Unsubscribe header goes to Gemini, unless you've written to them", () => {
  const w = new World(S, { gemini: () => decide("TRASH") });
  const bulk = w.mail({ from: "Deals <big.deals.now-example@gmail.com>", unsub: LINK });
  const friend = w.mail({ from: "Sam <sam-example@gmail.com>", subject: "[Hiking group] Saturday", unsub: LINK });
  w.mail({ from: ME, to: "sam-example@gmail.com", ageDays: 200, unread: false, box: "archive" });
  w.call();
  assert.equal(bulk.box, "trash"); assert.equal(friend.box, "inbox"); assert.ok(friend.msgs[0].starred);
});

test("Gemini can't trash someone you've written to, a starred email, or a conversation you're in", () => {
  const w = new World(S, { gemini: () => decide("TRASH") });
  w.mail({ from: ME, to: "teacher@college.example", ageDays: 90, unread: false, box: "archive" });
  const teacher = w.mail({ from: "T <teacher@college.example>", subject: "Essay" });
  const starred = w.mail({ from: "X <x@x.example>", starred: true, ageDays: 1 }); w.mail({ thread: starred, from: "X <x@x.example>" });
  const mine = w.mail({ from: ME, to: "y@y.example", ageDays: 1, unread: false }); w.mail({ thread: mine, from: "Y <y@z.example>" });
  const mixed = w.mail({ from: "Coach <coach@club.example>", unread: false, ageDays: 1 }); w.mail({ thread: mixed, from: "Bot <bot@tool.example>" });
  w.hours(4);
  assert.deepEqual([teacher, starred, mine, mixed].map((t) => t.box), ["inbox", "inbox", "inbox", "inbox"]);
  assert.equal(w.alerts().length, 0);
  assert.equal(w.prompts.length <= 4, true, "not re-checked every hour");
});

test("STAR and IGNORE rules win over everything else", () => {
  const w = new World(S, { gemini: () => decide("TRASH"), props: { ...rules(["sender", "a@a.example", "STAR"], ["domain", "b.example", "IGNORE"]), agentMemory: JSON.stringify({ "a@a.example": { action: "TRASH", reason: "x" }, "n@b.example": { action: "UNSUB", reason: "x" } }) } });
  const a = w.mail({ from: "A <a@a.example>", unsub: LINK }), b = w.mail({ from: "B <n@b.example>", unsub: LINK });
  const old = w.mail({ from: "B <n@b.example>", unsub: LINK, ageDays: 40 }), spam = w.mail({ from: "B <n@b.example>", box: "spam", ageDays: 2 });
  w.hours(30);
  assert.deepEqual([a, b, old, spam].map((t) => t.box), ["inbox", "inbox", "inbox", "spam"]);
  assert.ok(a.msgs[0].starred && !b.msgs[0].starred);
});

test("wide TRASH rules (gmail.com, or a TYPE) never delete a real person", () => {
  const w = new World(S, { gemini: () => decide("TRASH"), props: rules(["domain", "gmail.com", "TRASH"], ["request_type", "pricing question", "TRASH"], ["sender", "pest-example@gmail.com", "TRASH"]) });
  const friend = w.mail({ from: "Pat <pat-example@gmail.com>", subject: "how much was dinner" }), pest = w.mail({ from: "Pest <pest-example@gmail.com>" });
  const sales = w.mail({ from: "Sales <joe@vendor.example>", subject: "Pricing for you" });
  w.call();
  assert.deepEqual([friend.box, pest.box, sales.box], ["inbox", "trash", "trash"]);
});

test("a receipt or security alert from a junk sender gets a fresh look instead of the remembered TRASH", () => {
  const w = new World(S, { gemini: (p) => decide(/Subject: (Your receipt|Security)/.test(p) ? "STAR" : "TRASH"), props: { agentMemory: JSON.stringify({ "s@store.example": { action: "TRASH", reason: "promo" } }) } });
  const promo = w.mail({ from: "S <s@store.example>", subject: "Hot deals" }), receipt = w.mail({ from: "S <s@store.example>", subject: "Your receipt" });
  w.call(); const later = w.mail({ from: "S <s@store.example>", subject: "More deals" }); w.call();
  assert.deepEqual([promo.box, receipt.box, later.box], ["trash", "inbox", "trash"]);
});

test("spam folder is emptied, except trusted, starred, kept or known senders", () => {
  const w = new World(S, { gemini: () => decide("TRASH") });
  w.mail({ from: ME, to: "pal-example@gmail.com", ageDays: 50, unread: false, box: "archive" });
  const spam = Array.from({ length: 30 }, (_, i) => w.mail({ from: `Z <z${i}@gmail.com>`, box: "spam", ageDays: 1.1 }));
  const keep = [w.mail({ from: "C <coach@club.example>", box: "spam", ageDays: 1.1 }), w.mail({ from: "P <pal-example@gmail.com>", box: "spam", ageDays: 1.1 }), w.mail({ from: "Q <q@q.example>", box: "spam", ageDays: 1.1, starred: true })];
  w.call();
  assert.ok(spam.every((t) => t.box === "trash")); assert.ok(keep.every((t) => t.box === "spam"));
  const off = new World(script({ deleteSpam: false }), { gemini: () => decide("TRASH") }); const s = off.mail({ box: "spam", ageDays: 1.1 }); off.call(); assert.equal(s.box, "spam");
});

test("spam is cleared once a day, and every spam email stays findable for at least a full day", () => {
  const w = new World(S, { gemini: () => decide("TRASH") }), life = [], clears = new Set();
  const all = []; const seen = new Set();
  w.hours(24 * 5, () => {
    all.push(Object.assign(w.mail({ from: "Z <z@z.example>", box: "spam" }), { born: w.now }));
    all.filter((t) => t.box === "trash" && !seen.has(t)).forEach((t) => { seen.add(t); life.push(w.now - HOUR - t.born); clears.add(w.now); });
  });
  assert.ok(life.length > 70); assert.ok(Math.min(...life) >= 24 * HOUR); assert.ok(Math.max(...life) <= 49 * HOUR);
  assert.equal(clears.size, 4);
});

test("a big spam folder is cleared in one go, past emails that are kept", () => {
  const w = new World(S, { gemini: () => decide("TRASH") });
  for (let i = 0; i < 120; i++) w.mail({ from: "C <coach@club.example>", box: "spam", ageDays: 1.5 });
  const spam = Array.from({ length: 250 }, (_, i) => w.mail({ from: `Z <z${i}@z.example>`, box: "spam", ageDays: 3 }));
  w.call(); assert.ok(spam.every((t) => t.box === "trash")); assert.equal(w.threads.filter((t) => t.box === "spam").length, 120);
});

test("the script never deletes anything permanently", () => {
  assert.doesNotMatch(S, /Gmail\.Users|batchDelete|\.remove\(.*[Mm]essage|deleteMessage|emptyTrash/);
});

test("account emails are never deleted because Gemini calls them junk, and don't mark the sender as junk", () => {
  for (const verdict of ["TRASH", "UNSUB", "FLAG"]) {
    const w = new World(S, { gemini: () => decide(verdict) });
    const keep = ["Confirm your email address", "Confirm your Unsplash Account", "You shared some Google Account data with Shop", "Security alert", "Someone added you as their recovery email", "Your verification code is 123"].map((subject, i) => w.mail({ from: `S <no-reply@svc${i}.example>`, subject, unsub: LINK }));
    const promo = w.mail({ from: "S <no-reply@svc0.example>", subject: "Big sale", unsub: LINK });
    w.hours(3);
    assert.ok(keep.every((t) => t.box === "inbox"), verdict); assert.equal(promo.box, "trash"); assert.equal(w.alerts().length, 0);
  }
});

test("your own TRASH rule still beats the account-email protection, and ordinary promos are still cleared", () => {
  const w = new World(S, { gemini: () => decide("UNSUB") });
  w.props.set("agentRules", JSON.stringify([{ rule_id: "R1", pattern_type: "sender", pattern_value: "a@svc.example", action: "TRASH", created_at: "2027-01-01T00:00:00Z" }]));
  const ruled = w.mail({ from: "A <a@svc.example>", subject: "Confirm your email address" });
  const promo = w.mail({ from: "B <b@shop.example>", subject: "Our address has changed, 50% off", unsub: LINK });
  w.call(); assert.deepEqual([ruled.box, promo.box], ["trash", "trash"]);
});

test("leaveAlone: mail stays in the inbox, never starred, deleted, unsubscribed, swept or asked about", () => {
  const s = S.replace("leaveAlone: []", 'leaveAlone: ["shifts.example", "one@person.example"]'); assert.notEqual(s, S);
  for (const verdict of ["STAR", "TRASH", "UNSUB", "FLAG"]) {
    const w = new World(s, { gemini: () => decide(verdict) });
    const keep = [0, 1, 40, 50].flatMap((ageDays) => ["no reply <noreply@shifts.example>", "X <x@mail.shifts.example>", "One <one@person.example>"].map((from) => w.mail({ from, subject: "A sub has been requested", unsub: LINK, ageDays })));
    const spam = w.mail({ from: "no reply <noreply@shifts.example>", box: "spam", ageDays: 3 }), other = w.mail({ from: "N <n@notshifts.example>", unsub: LINK });
    w.hours(30); w.call("testOnRealEmails()");
    assert.ok(keep.every((t) => t.box === "inbox" && !t.msgs[0].starred), verdict); assert.equal(spam.box, "spam");
    assert.ok(w.prompts.every((p) => !/@(mail\.)?shifts\.example|one@person/.test(p))); assert.equal(w.asked("shifts.example\u003e"), 0);
    if (verdict !== "STAR") assert.equal(other.box, "trash");
  }
});

test("students and teachers at school addresses are people; school newsletters and look-alikes are not", () => {
  const w = new World(S, { gemini: () => decide("TRASH") });
  const people = ["Sam <28sam@student.highschool.example>", "T <teacher@district.k12.tx.us>", "P <prof@college.edu>", "U <u@uni.ac.uk>"].map((from) => w.mail({ from, subject: "(no subject)", body: "" }));
  const junk = [w.mail({ from: "C <visit@college.edu>", unsub: LINK }), w.mail({ from: "X <x@student-deals.example>" }), w.mail({ from: "Y <y@college.edu.evil.example>" }), w.mail({ from: "N <noreply@college.edu>" })];
  w.call();
  assert.ok(people.every((t) => t.box === "inbox" && t.msgs[0].starred)); assert.ok(junk.every((t) => t.box === "trash"));
});

test("testOnRealEmails reports what the agent would really do with someone you've written to", () => {
  const w = new World(S, { gemini: () => decide("TRASH") });
  w.mail({ from: ME, to: "pal@work.example", box: "archive", unread: false, ageDays: 5 });
  const pal = w.mail({ from: "Pal <pal@work.example>" }); w.call("testOnRealEmails()");
  assert.match(w.sent.at(-1).body, /LEAVE ALONE: someone you've written to \(Gemini said TRASH\)/);
  w.call(); assert.equal(pal.box, "inbox");
});

test("the leave-alone list from the setup form ends up in the script and works", () => {
  const w = new World(script({ leaveAlone: [" @shifts.example ", "", "one@person.example"] }), { gemini: () => decide("TRASH") });
  const keep = ["N <noreply@shifts.example>", "O <one@person.example>"].map((from) => w.mail({ from })), gone = w.mail({ from: "T <two@person.example>" });
  w.call(); assert.ok(keep.every((t) => t.box === "inbox" && !t.msgs[0].starred)); assert.equal(gone.box, "trash");
});
