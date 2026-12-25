// Runs a generated agent script against fake Apps Script services. No network, no real mail.
// All names, addresses and emails in these tests are made up.
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import vm from "node:vm";

const SRC = new URL("../../src/lib/", import.meta.url);
export const ME = "owner@example.com";
export const DAY = 86400000;
const HOUR = 3600000;

// Loads generateScript() from the real source (or from another version's source text)
export async function loadGenerator(source = readFileSync(new URL("generateScript.ts", SRC), "utf8")) {
  const raw = (f) => JSON.stringify(readFileSync(new URL("appsScript/" + f, SRC), "utf8"));
  const code = stripTypeScriptTypes(source, { mode: "transform" })
    .replace(/import dashboardGs from .*/, `const dashboardGs = ${raw("dashboard.gs")};`)
    .replace(/import dashboardHtml from .*/, `const dashboardHtml = ${raw("dashboard.html")};`);
  return import("data:text/javascript;base64," + Buffer.from(code).toString("base64"));
}

export const settings = (over = {}) => ({
  geminiApiKey: "TEST_KEY", trustedSenders: ["coach@club.example"], trustedDomains: ["school.example"],
  unsubscribeAfterDays: 30, deleteSpam: true, notificationFrequency: "action-only", notificationEmail: ME, ...over,
});

const addr = (s) => (s.match(/<(.+?)>/)?.[1] ?? s).toLowerCase().trim();

export class World {
  constructor(script, { props = {}, gemini, web, start = "2027-03-01T09:10:00Z" } = {}) {
    Object.assign(this, { script, gemini, web, now: Date.parse(start), props: new Map(Object.entries(props)), threads: [], sent: [], fetches: [], prompts: [], logs: [], triggers: [], seq: 0, failSend: false });
  }

  // ---- mailbox ----
  mail({ from = "Someone <someone@shop.example>", subject = "Hello", body = "Body text", ageDays = 0, unread = true, starred = false, to = ME, unsub, post, thread, box = "inbox", headerName = "List-Unsubscribe" } = {}) {
    if (!thread) { thread = { id: "t" + ++this.seq, msgs: [], box, moves: 0 }; this.threads.push(thread); }
    const m = { id: "m" + ++this.seq, from, to, subject, body, date: this.now - ageDays * DAY, unread, starred, headers: {}, thread };
    if (unsub) m.headers[headerName] = unsub;
    if (post) m.headers["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click";
    thread.msgs.push(m);
    return thread;
  }
  alerts() { return this.sent.filter((s) => /need your attention/.test(s.subject)); }
  asked(text) { return this.alerts().filter((a) => a.body.split("HOW TO HANDLE")[0].includes(text)).length; }
  reply(text, alert = this.alerts().at(-1)) {
    return this.mail({ thread: alert.thread, from: ME, subject: "Re: " + alert.subject, unread: false,
      body: text + "\n\nOn Mon, Mar 1, 2027 at 9:10 AM <" + ME + "> wrote:\n> " + alert.body.replace(/\n/g, "\n> ") });
  }

  // Message-level match with thread-level results, the way Gmail search works
  matches(q, t) {
    const any = /in:anywhere/.test(q), box = q.match(/(?<!-)in:(spam|sent|inbox)/)?.[1];
    if (t.box === "trash" && !any) return false;
    if ((t.box === "spam") !== (box === "spam") && !any) return false;
    const terms = q.match(/\{[^}]*\}|-?\w+:"[^"]*"|\S+/g) || [];
    const one = (term, m) => {
      if (term[0] === "{") return (term.slice(1, -1).match(/-?\w+:"[^"]*"|\S+/g) || []).some((x) => one(x, m));
      if (term[0] === "-") return !one(term.slice(1), m);
      const i = term.indexOf(":"), k = term.slice(0, i), v = term.slice(i + 1).replace(/^"|"$/g, "").toLowerCase();
      const days = () => parseInt(v, 10) * DAY;
      switch (k) {
        case "is": return v === "unread" ? m.unread : v === "read" ? !m.unread : v === "starred" ? m.starred : bad(term);
        case "in": return v === "sent" ? addr(m.from) === ME : true;
        case "newer_than": return this.now - m.date < days();
        case "older_than": return this.now - m.date >= days();
        case "from": return addr(m.from) === (v === "me" ? ME : v);
        case "to": return addr(m.to) === v;
        case "subject": return m.subject.toLowerCase().includes(v);
        default: return bad(term);
      }
    };
    const bad = (term) => { throw new Error("mock Gmail doesn't know: " + term); };
    return t.msgs.some((m) => terms.every((x) => one(x, m)));
  }

  // ---- fake services ----
  sandbox() {
    const w = this;
    const M = (m) => ({
      getId: () => m.id, getFrom: () => m.from, getTo: () => m.to, getCc: () => "", getSubject: () => m.subject, getPlainBody: () => m.body,
      getDate: () => new Date(m.date), isUnread: () => m.unread, isStarred: () => m.starred, star: () => { m.starred = true; m.starredByAgent = true; },
      markRead: () => { m.unread = false; }, getThread: () => T(m.thread),
      getHeader: (n) => m.headers[n] || "", getRawContent: () => Object.entries(m.headers).map(([k, v]) => `${k}: ${v}`).join("\r\n") + "\r\n\r\n" + m.body,
    });
    const T = (t) => ({
      raw: t, getId: () => t.id, getMessages: () => t.msgs.map(M), moveToTrash: () => { t.box = "trash"; t.moves++; }, isInTrash: () => t.box === "trash",
      isUnread: () => t.msgs.some((m) => m.unread), hasStarredMessages: () => t.msgs.some((m) => m.starred),
      markRead: () => t.msgs.forEach((m) => { m.unread = false; }), moveToArchive: () => { t.box = "archive"; },
    });
    const last = (t) => Math.max(...t.msgs.map((m) => m.date));
    class FakeDate extends Date { constructor(...a) { if (a.length) super(...a); else super(w.now); } static now() { return w.now; } }
    const res = (code, body = "") => ({ getResponseCode: () => code, getContentText: () => (typeof body === "string" ? body : JSON.stringify(body)) });
    return {
      Date: FakeDate, console,
      Logger: { log: (s) => w.logs.push(String(s)) },
      Session: { getActiveUser: () => ({ getEmail: () => ME }), getEffectiveUser: () => ({ getEmail: () => ME }), getScriptTimeZone: () => "Etc/UTC" },
      Utilities: { sleep: (ms) => { w.now += ms; }, formatDate: (d, tz, f) => { const s = new Date(d.getTime()).toISOString(); return f === "H" ? String(Number(s.slice(11, 13))) : f === "yyyy-MM-dd" ? s.slice(0, 10) : s; } },
      ScriptApp: { getProjectTriggers: () => [...w.triggers], deleteTrigger: (t) => { w.triggers = w.triggers.filter((x) => x !== t); }, newTrigger: (fn) => ({ timeBased: () => ({ everyHours: () => ({ create: () => w.triggers.push({ fn }) }) }) }) },
      PropertiesService: { getScriptProperties: () => {
        const set = (k, v) => {
          v = String(v);
          if (Buffer.byteLength(v) > 9 * 1024) throw new Error("Argument too large: value (" + k + ")");
          w.props.set(k, v);
          let total = 0; for (const [a, b] of w.props) total += Buffer.byteLength(a) + Buffer.byteLength(b);
          w.peak = Math.max(w.peak || 0, total);
          if (total > 500 * 1024) throw new Error("Property storage quota exceeded");
        };
        return { getProperty: (k) => w.props.get(k) ?? null, setProperty: set, setProperties: (o) => Object.entries(o).forEach(([k, v]) => set(k, v)), deleteProperty: (k) => { w.props.delete(k); } };
      } },
      GmailApp: {
        search: (q, a = 0, n = 500) => w.threads.filter((t) => w.matches(q, t)).sort((x, y) => last(y) - last(x)).slice(a, a + n).map(T),
        getMessagesForThreads: (ts) => ts.map((t) => t.getMessages()),
        getThreadById: (id) => { const t = w.threads.find((x) => x.id === id); return t ? T(t) : null; },
        getMessageById: (id) => { for (const t of w.threads) for (const m of t.msgs) if (m.id === id) return M(m); return null; },
        moveThreadsToTrash: (ts) => { if (ts.length > 100) throw new Error("too many threads"); ts.forEach((t) => t.moveToTrash()); },
        sendEmail: (to, subject, body) => {
          if (w.failSend) throw new Error("Service invoked too many times for one day: email.");
          const thread = w.mail({ from: ME, to, subject, body, unread: addr(to) === ME, box: addr(to) === ME ? "inbox" : "archive" });
          w.sent.push({ to, subject, body, thread, at: w.now });
        },
      },
      UrlFetchApp: { fetch: (url, opts = {}) => {
        w.fetches.push({ url, opts });
        if (/generativelanguage/.test(url)) {
          const request = JSON.parse(opts.payload), prompt = request.contents[0].parts[0].text;
          w.prompts.push(prompt);
          const r = w.gemini(prompt, { url, opts, request });
          if (r instanceof Error) throw r;
          return typeof r === "string" ? res(200, { candidates: [{ content: { parts: [{ text: r }] }, finishReason: "STOP" }] }) : res(r.code, r.body);
        }
        const r = w.web ? w.web(url, opts) : 200;
        if (r instanceof Error) throw r;
        return res(r);
      } },
    };
  }

  // Each run is a fresh execution, as in Apps Script: nothing survives in memory, only in properties
  call(expr = "runAgent()") {
    const ctx = vm.createContext(this.sandbox());
    vm.runInContext(this.script, ctx, { filename: "agent.js" });
    return vm.runInContext(expr, ctx);
  }
  // Runs the agent once an hour. `before(h)` can add mail first.
  hours(n, before) { for (let h = 0; h < n; h++) { before?.(h); this.call(); this.now += HOUR; } return this; }
  memory(name) { // reads a stored list whichever way it was saved
    const n = Number(this.props.get(name + "__n") || 0);
    const raw = n ? Array.from({ length: n }, (_, i) => this.props.get(name + "__" + i)).join("") : this.props.get(name);
    return raw ? JSON.parse(raw) : null;
  }
}

export const decide = (action, reason = "test") => `DECISION: ${action}\nREASON: ${reason}`;
// A stand-in for Gemini that decides by the sender's address
export const sorter = (map, fallback = "TRASH") => (prompt) => {
  const from = prompt.match(/<([^>]+@[^>]+)>/)[1];
  const hit = Object.keys(map).find((k) => from.includes(k));
  return decide(hit ? map[hit] : fallback);
};
