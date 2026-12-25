import test from "node:test";
import assert from "node:assert/strict";
import { loadGenerator, World, settings, decide, ME } from "./harness.mjs";

const { generateScript } = await loadGenerator();
const S = generateScript(settings());
const LINK = "<https://list.example/u>";
const HOUR = 3600000;

// Asks about each sender, then runs once more with the reply
function answer(text, senders = ["a@a.example"], { web, subject = "Hello" } = {}) {
  const w = new World(S, { gemini: () => decide("FLAG"), web });
  const t = senders.map((s, i) => w.mail({ from: `X <${s}>`, subject, ageDays: i / 1000 }));
  w.call(); assert.equal(w.alerts().length, 1);
  w.now += HOUR; w.reply(text); w.call(); w.now += HOUR;
  return { w, t, rules: () => (w.memory("agentRules") || []).map((r) => [r.pattern_type, r.pattern_value, r.action]), said: w.sent.filter((s) => /commands processed|rules updated/.test(s.subject)).map((s) => s.body).join("\n") };
}
// New mail from the sender every hour for 3 weeks: "I won't ask again" must hold
const later = (w, from, o = {}) => { const got = []; w.hours(21 * 24, () => got.push(w.mail({ from: `X <${from}>`, ...o }))); return got; };

test("TRASH: trashes, learns, and never asks again", () => {
  const { w, t, rules, said } = answer("TRASH 1");
  assert.equal(t[0].box, "trash"); assert.deepEqual(rules(), [["sender", "a@a.example", "TRASH"]]); assert.match(said, /won't ask again/);
  assert.ok(later(w, "a@a.example").every((x) => x.box === "trash")); assert.equal(w.alerts().length, 1);
});
test("STAR: stars this and later mail", () => {
  const { w, t, rules } = answer("star 1");
  assert.ok(t[0].msgs[0].starred); assert.deepEqual(rules(), [["sender", "a@a.example", "STAR"]]);
  assert.ok(later(w, "a@a.example").every((x) => x.box === "inbox" && x.msgs[0].starred)); assert.equal(w.alerts().length, 1);
});
test("IGNORE: leaves this and later mail alone", () => {
  const { w, t } = answer("IGNORE 1");
  assert.ok([t[0], ...later(w, "a@a.example")].every((x) => x.box === "inbox" && !x.msgs[0].starred)); assert.equal(w.alerts().length, 1);
});
for (const [name, web] of [["works", () => 200], ["fails", () => 500]]) test(`UNSUB that ${name}: trashed, later mail trashed, never asked`, () => {
  const { w, t, rules, said } = answer("UNSUB 1", ["a@a.example"], { web });
  assert.equal(t[0].box, "trash"); assert.deepEqual(rules(), [["sender", "a@a.example", "UNSUB"]]);
  if (name === "fails") assert.match(said, /Couldn't unsubscribe from email 1/);
  assert.ok(later(w, "a@a.example", { unsub: LINK }).every((x) => x.box === "trash")); assert.equal(w.alerts().length, 1);
  assert.equal(w.memory("activityLog").filter((a) => a.s.includes("a@a.example")).length, 0, "not reported again");
});
test("DOMAIN: covers colleagues; for gmail.com only that sender", () => {
  const { w, rules } = answer("TRASH 1 DOMAIN"); assert.deepEqual(rules(), [["domain", "a.example", "TRASH"]]);
  const o = w.mail({ from: "O <other@a.example>" }); w.call(); assert.equal(o.box, "trash");
  const g = new World(S, { gemini: () => decide("FLAG") }); const m = g.mail({ from: "D <example-deals@gmail.com>" }); g.mail({ from: "I <example-info@gmail.com>" });
  g.call(); const n = g.alerts()[0].body.match(/(\d)\. From: .*info@gmail/)?.[1]; assert.ok(n);
  g.reply(`TRASH ${n} DOMAIN`); const pal = g.mail({ from: "P <pal-example@gmail.com>" }); g.call();
  assert.deepEqual(g.memory("agentRules").map((r) => [r.pattern_type, r.pattern_value]), [["sender", "example-info@gmail.com"]]);
  assert.equal(pal.box, "inbox"); assert.equal(m.box, "inbox"); assert.match(g.sent.at(-1).body, /that one sender only/);
});
test("TYPE: covers the same kind from others, and the same sender isn't asked about again", () => {
  const { w, rules } = answer("TRASH 1 TYPE", ["a@a.example"], { subject: "Request a demo" });
  assert.deepEqual(rules(), [["request_type", "sales outreach", "TRASH"]]);
  const o = w.mail({ from: "O <o@o.example>", subject: "Partnership" }); w.call(); assert.equal(o.box, "trash");
  later(w, "a@a.example", { subject: "Something different" }); assert.equal(w.asked("a@a.example"), 1);
});
test("TYPE on an email of no specific kind only covers that sender", () => {
  assert.deepEqual(answer("TRASH 1 TYPE", ["a@a.example"], { subject: "Hi" }).rules(), [["sender", "a@a.example", "TRASH"]]);
});
test("ONCE: only this email, nothing learned", () => {
  for (const cmd of ["TRASH", "UNSUB", "STAR", "IGNORE"]) {
    const { w, t, rules } = answer(cmd + " 1 ONCE"); assert.deepEqual(rules(), []); assert.equal(w.memory("agentMemory") && Object.keys(w.memory("agentMemory")).length, 0);
    const n = w.mail({ from: "X <a@a.example>" }); w.hours(3); assert.equal(n.box, "inbox"); assert.ok(!n.msgs[0].starred);
    w.now += 20 * HOUR; w.hours(2); assert.equal(t[0].box, cmd === "TRASH" || cmd === "UNSUB" ? "trash" : "inbox");
  }
});
test("several at once: lists, ranges, mixed, and unknown numbers", () => {
  const s = ["a@a.example", "b@b.example", "c@c.example", "d@d.example", "e@e.example"];
  let r = answer("TRASH 1, 2, 4\nSTAR 3 and IGNORE 5, TRASH 9", s);
  assert.deepEqual(r.t.map((t) => t.box), ["trash", "trash", "inbox", "trash", "inbox"]); assert.ok(r.t[2].msgs[0].starred); assert.match(r.said, /Email 9 not found/);
  r = answer("trash 1-3", s); assert.deepEqual(r.t.map((t) => t.box), ["trash", "trash", "trash", "inbox", "inbox"]);
});
test("RULES, REPORT, FORGET one, FORGET ALL (also as a reply to a confirmation email)", () => {
  const { w } = answer("TRASH 1, STAR 2", ["a@a.example", "b@b.example"]);
  assert.equal(w.alerts()[0].thread.box, "trash", "all answered");
  w.reply("rules", w.sent.at(-1)); w.call();
  const list = w.sent.find((s) => /learned rules/.test(s.subject)); assert.match(list.body, /a@a\.example → TRASH/);
  const id = w.memory("agentRules").find((r) => r.pattern_value === "a@a.example").rule_id;
  w.reply("FORGET " + id.toLowerCase(), list); w.call();
  assert.deepEqual(w.memory("agentRules").map((r) => r.pattern_value), ["b@b.example"]);
  w.now += 24 * HOUR; w.mail({ from: "X <a@a.example>" }); w.call(); assert.equal(w.asked("a@a.example"), 2, "forgotten, so it may ask again");
  assert.equal(w.alerts().length, 2); w.reply("FORGET ALL"); w.call(); assert.equal(w.memory("agentRules"), null);
  w.reply("REPORT"); w.call(); assert.ok(w.sent.some((s) => /activity report/.test(s.subject)));
});
test("a rules list on its own is never read as commands", () => {
  const { w } = answer("TRASH 1, RULES");
  const list = w.sent.find((s) => /learned rules/.test(s.subject));
  w.mail({ thread: list.thread, from: ME, subject: list.subject, body: list.body }); // Gmail grouping two together
  w.hours(3); assert.equal(w.memory("agentRules").length, 1);
});
test("each reply is handled once, and mail that came in while you were deciding is cleaned up too", () => {
  const w = new World(S, { gemini: () => decide("FLAG") });
  w.mail({ from: "X <a@a.example>" }); w.call();
  const more = Array.from({ length: 4 }, () => w.mail({ from: "X <a@a.example>" })); w.now += 5 * 24 * HOUR;
  w.reply("TRASH 1"); w.hours(5);
  assert.ok(more.every((t) => t.box === "trash")); assert.equal(w.sent.filter((s) => /commands processed/.test(s.subject)).length, 1);
});
test("a trusted sender is never trashed or unsubscribed, even by a reply", () => {
  const w = new World(S, { gemini: () => decide("FLAG") }); const t = w.mail({ from: "X <a@a.example>", unsub: undefined }); w.call();
  w.script = generateScript(settings({ trustedSenders: ["a@a.example"] })); w.reply("TRASH 1"); w.call();
  assert.equal(t.box, "inbox"); assert.equal(w.memory("agentRules"), null);
});
test("someone else can't send commands", () => {
  const w = new World(S, { gemini: () => decide("FLAG") }); const t = w.mail({ from: "X <a@a.example>" }); w.call();
  const q = w.alerts()[0]; w.mail({ thread: q.thread, from: "Evil <evil@evil.example>", subject: "Re: " + q.subject, body: "TRASH 1" }); w.call();
  assert.equal(t.box, "inbox");
});
