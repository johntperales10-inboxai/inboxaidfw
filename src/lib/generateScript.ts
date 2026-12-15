import dashboardGs from "./appsScript/dashboard.gs?raw";
import dashboardHtml from "./appsScript/dashboard.html?raw";

export type NotificationFrequency = "action-only" | "daily" | "every-run";

export interface AgentSettings {
  geminiApiKey?: string;
  trustedSenders: string[];
  trustedDomains?: string[];
  unsubscribeAfterDays: number;
  deleteSpam: boolean;
  notificationFrequency: NotificationFrequency;
  notificationEmail?: string;
}

// Premium adds the Priority Inbox dashboard, served by the customer's own script
// (Apps Script web app), so Gmail is never read through our servers.
function premiumDashboardModule(): string {
  return `${dashboardGs}\nconst DASHBOARD_HTML = ${JSON.stringify(dashboardHtml)};\n`;
}

export type License = { email: string; key: string };

// Daily subscription check. If the server says the subscription has ended, the
// agent (and Premium dashboard) pause until it's renewed. If the server can't be
// reached, the script keeps working and asks again on the next run.
function licenseModule(l: License, premium: boolean): string {
  return `
// ============================================================
//  SUBSCRIPTION CHECK — once a day this asks herusoai.com if
//  your subscription is active. Only your email and license key are sent.
// ============================================================
const LICENSE = { email: ${JSON.stringify(l.email)}, key: ${JSON.stringify(l.key)}, url: "https://www.herusoai.com/api/public/license" };

function licenseStatus_() {
  const props = PropertiesService.getScriptProperties();
  let status = props.getProperty("licenseStatus") || "active";
  let tier = props.getProperty("licenseTier") || ${JSON.stringify(premium ? "premium" : "basic")};
  const checkedAt = Number(props.getProperty("licenseCheckedAt") || 0);
  if (Date.now() - checkedAt < 86400000) return { active: status === "active", tier: tier };
  try {
    const r = UrlFetchApp.fetch(LICENSE.url, { method: "post", contentType: "application/json", payload: JSON.stringify({ email: LICENSE.email, key: LICENSE.key }), muteHttpExceptions: true });
    const code = r.getResponseCode();
    if (code === 200 || code === 403) {
      // Only trust a JSON answer from our server; a 403 web page from anything else
      // (parking page, firewall) fails JSON.parse and is ignored, so the agent keeps running.
      const j = JSON.parse(r.getContentText());
      const was = status;
      status = code === 200 && j.active ? "active" : "inactive";
      if (j.tier) tier = j.tier;
      props.setProperties({ licenseStatus: status, licenseTier: tier, licenseCheckedAt: String(Date.now()) });
      if (was === "active" && status !== "active") {
        try { GmailApp.sendEmail(SETTINGS.notificationEmail, "Your Heruso AI subscription has ended", "Your Heruso AI subscription is no longer active, so your Gmail agent has paused.\\n\\nTo turn it back on, subscribe again at https://herusoai.com/#pricing with the same email. The agent picks it up within a day, no need to change your script.\\n\\nQuestions? Email herusoaidfw@gmail.com"); } catch (e) {}
      }
    }
  } catch (e) {}
  return { active: status === "active", tier: tier };
}

// Run this by hand after renewing to resume right away instead of within a day.
function checkSubscriptionNow() {
  PropertiesService.getScriptProperties().deleteProperty("licenseCheckedAt");
  Logger.log(JSON.stringify(licenseStatus_()));
}
`;
}

export function generateScript(
  s: AgentSettings,
  opts: { premium?: boolean; license?: License | null } = {},
): string {
  const senders = s.trustedSenders
    .map((e) => e.trim())
    .filter(Boolean)
    .map((e) => `    "${e.replace(/"/g, '\\"')}"`)
    .join(",\n");

  const domains = (s.trustedDomains || [])
    .map((d) => d.trim())
    .filter(Boolean)
    .map((d) => `    "${d.replace(/"/g, '\\"')}"`)
    .join(",\n");

  const geminiKey = s.geminiApiKey?.trim() ? s.geminiApiKey.trim() : "PASTE_YOUR_GEMINI_API_KEY_HERE";

  const trustedDomainsLiteral = domains.length > 0 ? `[\n${domains}\n  ]` : "[]";

  const script = `// ============================================================
//  GMAIL AI AGENT — your custom build
//  Paste into script.google.com → New project → Run setupTrigger
// ============================================================

const SETTINGS = {
  geminiApiKey: "${geminiKey.replace(/"/g, '\\"')}",
  trustedSenders: [
${senders}
  ],
  trustedDomains: ${trustedDomainsLiteral},
  deleteSpam: ${s.deleteSpam},
  unsubscribeAfterDays: ${s.unsubscribeAfterDays},
  notificationEmail: ${s.notificationEmail?.trim() ? `"${s.notificationEmail.trim().replace(/"/g, '\\"')}"` : "Session.getActiveUser().getEmail()"},
  notificationFrequency: "${s.notificationFrequency}",
  replyCommands: true,
  autoStarRealPeople: true,
  batchSize: 20,
  lookbackDays: 3
};

// ---------- STORAGE ----------
// Apps Script caps each saved value at 9 KB, so longer lists are split across several values.
const STORE_CHUNK = 2500;
function loadBig_(name, fallback) {
  const props = PropertiesService.getScriptProperties();
  const n = Number(props.getProperty(name + "__n") || 0);
  let raw = "";
  if (n) { for (let i = 0; i < n; i++) raw += props.getProperty(name + "__" + i) || ""; }
  else raw = props.getProperty(name) || "";
  if (!raw) return fallback;
  try { return JSON.parse(raw); } catch (e) { return fallback; }
}
function saveBig_(name, value) {
  const props = PropertiesService.getScriptProperties();
  const raw = JSON.stringify(value);
  const oldN = Number(props.getProperty(name + "__n") || 0);
  const out = {};
  let n = 0, i = 0;
  while (i < raw.length) {
    let end = Math.min(i + STORE_CHUNK, raw.length);
    // Never split an emoji (a two-part character) across two values
    const c = raw.charCodeAt(end - 1);
    if (end < raw.length && c >= 0xD800 && c <= 0xDBFF) end--;
    out[name + "__" + (n++)] = raw.substring(i, end);
    i = end;
  }
  out[name + "__n"] = String(n);
  props.setProperties(out);
  for (let k = n; k < oldN; k++) props.deleteProperty(name + "__" + k);
  if (props.getProperty(name) !== null) props.deleteProperty(name);
}
function deleteBig_(name) {
  const props = PropertiesService.getScriptProperties();
  const n = Number(props.getProperty(name + "__n") || 0);
  for (let k = 0; k < n; k++) props.deleteProperty(name + "__" + k);
  props.deleteProperty(name + "__n");
  props.deleteProperty(name);
}

// ---------- LEARNED RULES (reusable answers) ----------
// A rule is: { rule_id, pattern_type: "sender"|"domain"|"request_type", pattern_value, action, created_at }
const MAX_RULES = 500;
const Rules = {
  _cache: null,
  load() { if (!this._cache) { const r = loadBig_("agentRules", []); this._cache = Array.isArray(r) ? r : []; } return this._cache; },
  save(rules) {
    // Keep the newest rules if the list ever gets very long
    if (rules.length > MAX_RULES) rules = rules.slice(rules.length - MAX_RULES);
    this._cache = rules; saveBig_("agentRules", rules);
  },
  add(pattern_type, pattern_value, action) {
    if (!pattern_value) return null;
    const rules = this.load();
    const value = String(pattern_value).toLowerCase();
    const existing = rules.filter(r => r.pattern_type === pattern_type && r.pattern_value === value)[0];
    if (existing) { existing.action = action; existing.created_at = new Date().toISOString(); this.save(rules); return existing; }
    const rule = { rule_id: "R" + Date.now().toString(36) + Math.floor(Math.random() * 1000), pattern_type: pattern_type, pattern_value: value, action: action, created_at: new Date().toISOString() };
    rules.push(rule); this.save(rules); return rule;
  },
  // Checks sender first, then domain, then request type
  match(senderEmail, requestType) {
    const rules = this.load();
    const email = (senderEmail || "").toLowerCase();
    const domain = email.split("@")[1] || "";
    const order = [["sender", email], ["domain", domain], ["request_type", (requestType || "").toLowerCase()]];
    for (const pair of order) {
      if (!pair[1]) continue;
      const hit = rules.filter(r => r.pattern_type === pair[0] && r.pattern_value === pair[1])[0];
      if (hit) return hit;
    }
    return null;
  },
  remove(rule_id) { const rules = this.load(); const next = rules.filter(r => r.rule_id !== rule_id); this.save(next); return next.length !== rules.length; },
  reset() { this._cache = null; deleteBig_("agentRules"); },
  summarize() {
    const rules = this.load();
    if (!rules.length) return "No learned rules yet.";
    return rules.map(r => \`\${r.rule_id} | \${r.pattern_type} | \${r.pattern_value} → \${r.action} (learned \${new Date(r.created_at).toLocaleDateString()})\`).join("\\n");
  }
};

// Categorize the kind of request so similar emails from other senders match too
function classifyRequestType(subject, snippet) {
  const text = ((subject || "") + " " + (snippet || "")).toLowerCase();
  const buckets = [
    ["unsubscribe request", ["unsubscribe", "opt out", "manage preferences", "stop receiving", "email preferences"]],
    ["meeting request", ["meeting", "calendar", "schedule a call", "book a time", "invite you to", "zoom", "google meet"]],
    ["pricing question", ["pricing", "quote", "how much", "cost", "discount", "invoice", "payment"]],
    ["sales outreach", ["quick question about your", "reaching out", "partnership", "demo", "our platform", "grow your"]],
    ["newsletter", ["newsletter", "weekly digest", "this week in", "roundup", "issue #"]],
    ["receipt or order", ["receipt", "your order", "shipped", "tracking number", "confirmation number"]],
    ["account notice", ["password", "verify your", "security alert", "sign-in", "account update", "terms of service"]],
    ["support request", ["help", "issue", "not working", "support ticket", "bug", "problem with"]]
  ];
  for (const b of buckets) { if (b[1].some(k => text.indexOf(k) !== -1)) return b[0]; }
  return "general";
}

function applyRuleAction(action, thread, msg, senderEmail, actioned, ruleId) {
  switch (action) {
    case "STAR": msg.star(); actioned.push(\`⭐ Starred by learned rule \${ruleId}: \${senderEmail}\`); return true;
    case "TRASH": thread.moveToTrash(); actioned.push(\`🗑️ Trashed by learned rule \${ruleId}: \${senderEmail}\`); return true;
    case "UNSUB": {
      const r = unsubscribe_(msg);
      if (!r) return false;
      thread.moveToTrash(); actioned.push(unsubLine_(r, senderEmail) + " (learned rule " + ruleId + ")"); return true;
    }
    // Left alone quietly; the run remembers the thread so it isn't re-checked every hour
    case "IGNORE": return true;
    default: return false;
  }
}

// Remembered senders. Capped so it never outgrows Apps Script's storage; the oldest are dropped first.
// Answers you give by reply are kept as learned rules, not here. Older versions also stored them here,
// which made "ONCE" permanent and kept a rule working after FORGET, so those leftovers are skipped.
const MAX_MEMORY = 800;
const REPLY_MEMORY = /^(Trashed by reply|Starred by reply|Unsubscribed by reply|Ignored by user)$/;
const Memory = {
  _cache: null,
  load() { if (!this._cache) { const m = loadBig_("agentMemory", {}); this._cache = (m && typeof m === "object" && !Array.isArray(m)) ? m : {}; Object.keys(this._cache).forEach(k => { if (REPLY_MEMORY.test((this._cache[k] || {}).reason || "")) delete this._cache[k]; }); } return this._cache; },
  save(memory) {
    const keys = Object.keys(memory);
    if (keys.length > MAX_MEMORY) {
      keys.sort((a, b) => (memory[a].t || 0) - (memory[b].t || 0));
      keys.slice(0, keys.length - MAX_MEMORY).forEach(k => delete memory[k]);
    }
    this._cache = memory; saveBig_("agentMemory", memory);
  },
  remember(email, action, reason) { const m = this.load(); m[email.toLowerCase()] = { action: action, reason: String(reason || "").substring(0, 150), learnedOn: new Date().toLocaleDateString(), t: Date.now() }; this.save(m); },
  recall(email) { return this.load()[email.toLowerCase()] || null; },
  summarize() { const m = this.load(); const e = Object.entries(m); if (!e.length) return "No senders learned yet."; return e.map(([em, d]) => \`\${em}: \${d.action} — "\${d.reason}"\`).join("\\n"); },
  forget(email) { const m = this.load(); delete m[email.toLowerCase()]; this.save(m); },
  reset() { this._cache = null; deleteBig_("agentMemory"); }
};

function askGemini(senderEmail, senderName, subject, snippet) {
  const prompt = \`You are a Gmail assistant. Analyze this email and decide what to do.
From: \${senderName} <\${senderEmail}>
Subject: \${subject}
Preview: \${snippet}
MOST IMPORTANT RULE: Before anything else, determine if this email was sent by a real human person writing directly to the recipient, or by a company, organization, automated system, newsletter, bot, or marketing tool.
Signs it is a REAL PERSON:
- Written in a conversational natural tone
- Addresses the recipient by name or personally
- Comes from a personal email address like gmail.com, yahoo.com, hotmail.com, outlook.com, icloud.com
- Has imperfect grammar, casual language, or personal details
- Feels like one human writing to another human
- Is a reply to something the recipient sent
- Mentions specific personal details like names, places, events

Signs it is NOT a real person:
- Comes from a company domain with words like noreply, info, support, newsletter, hello, team, admin, marketing, deals, offers, updates, notifications
- Contains promotional language like limited time offer, unsubscribe, click here, shop now, your order, your account
- Has perfect formatting with images, logos, or HTML layout
- Is clearly automated like a receipt, shipping update, password reset, or system notification
- Sent from a business name not a personal name

If the email is from a REAL PERSON always return STAR regardless of the subject or content. A real human reaching out to you is always more important than any other rule. Never trash or unsub a real person's email.
Other rules: STAR=personal/important, TRASH=junk/scam, UNSUB=newsletter/marketing, FLAG=unsure
Reply ONLY:
DECISION: [STAR|TRASH|UNSUB|FLAG]
REASON: [one sentence]\`;
  const url = \`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=\${SETTINGS.geminiApiKey}\`;
  // A Gemini error is never turned into a "please check this email" flag. The email is
  // left alone and tried again on the next run. Busy errors (429/5xx) get two quick retries.
  const waits = [2000, 6000];
  let code = 0;
  for (let attempt = 0; attempt <= waits.length; attempt++) {
    try {
      const res = UrlFetchApp.fetch(url, { method: "post", contentType: "application/json", payload: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.1, maxOutputTokens: 1024 } }), muteHttpExceptions: true });
      code = res.getResponseCode();
      if (code === 200) {
        let parts = [];
        try { parts = JSON.parse(res.getContentText())?.candidates?.[0]?.content?.parts || []; } catch (e) {}
        const text = parts.map(p => p.text || "").join("").trim();
        if (text) {
          const action = (text.match(/DECISION:\\s*(STAR|TRASH|UNSUB|FLAG)/i) || [])[1]?.toUpperCase() || "FLAG";
          const reason = (text.match(/REASON:\\s*(.+)/i) || [])[1]?.trim() || "No reason";
          return { action, reason };
        }
      } else if (code !== 429 && code < 500) {
        // 400/401/403: usually a wrong or disabled API key. Retrying won't help.
        return { error: true, code: code, keyProblem: true };
      }
    } catch (e) { code = 0; }
    if (attempt < waits.length) Utilities.sleep(waits[attempt]);
  }
  return { error: true, code: code };
}

// At most one email a day when the Gemini key itself is rejected
function warnGeminiKeyProblem(code) {
  const props = PropertiesService.getScriptProperties();
  const today = new Date().toDateString();
  if (props.getProperty("geminiKeyWarnedOn") === today) return;
  props.setProperty("geminiKeyWarnedOn", today);
  try {
    GmailApp.sendEmail(SETTINGS.notificationEmail, "Gmail Agent: your Gemini API key isn't working",
      "Gemini turned down your API key (HTTP " + code + "), so I couldn't sort new emails this run. Nothing was changed in your inbox.\\n\\nTo fix it, make a new key at https://aistudio.google.com/apikey, paste it into geminiApiKey at the top of your script, and save.\\n\\n— Your Gmail AI Agent");
  } catch (e) {}
}

function setupTrigger() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("runAgent").timeBased().everyHours(1).create();
  // Sent right away whatever your notification setting, so you know setup worked
  try { GmailApp.sendEmail(SETTINGS.notificationEmail, "Gmail Agent is active", "Your Gmail AI Agent is running. It checks your inbox once an hour.\\n\\n— Your Gmail AI Agent"); } catch (e) {}
  Logger.log("Agent activated.");
}

function myEmail_() { try { return (Session.getEffectiveUser().getEmail() || "").toLowerCase(); } catch (e) { return ""; } }

// The agent's own alert emails (and your replies to them) are never sorted like normal mail
function isAgentMail_(senderEmail, subject) {
  const e = (senderEmail || "").toLowerCase();
  if (e && (e === myEmail_() || e === String(SETTINGS.notificationEmail || "").toLowerCase())) return true;
  return /need your attention \\[B[0-9A-Z]+\\]/.test(subject || "");
}

function runAgent() {
  if (typeof licenseStatus_ === "function" && !licenseStatus_().active) { Logger.log("Heruso AI subscription inactive: agent paused."); return; }
  PropertiesService.getScriptProperties().setProperty("lastRunAt", new Date().toISOString());
  checkForReplies();
  const flagged = [], actioned = [], handled = [];
  processTrustedSenders(actioned);
  if (SETTINGS.deleteSpam) clearSpam(actioned);
  // Starred mail is skipped in the search, and emails already sent to you are skipped below,
  // so they can't take up the slots that new mail needs
  const threads = GmailApp.search(\`is:unread -is:starred newer_than:\${SETTINGS.lookbackDays}d\`, 0, 100);
  const alreadySeen = loadFlaggedThreads();
  let asked = 0, geminiDown = false;
  for (const thread of threads) {
    if (asked >= SETTINGS.batchSize) break;
    // Already sent to you in a flag email (or left alone by your rule): don't ask again every hour
    if (alreadySeen[thread.getId()]) continue;
    const msgs = thread.getMessages();
    if (!msgs.length) continue;
    const msg = msgs[msgs.length - 1];
    const senderFull = msg.getFrom();
    const senderEmail = extractEmail(senderFull);
    const subject = msg.getSubject() || "(no subject)";
    if (isAgentMail_(senderEmail, subject)) continue;
    if (isTrustedSender(senderEmail)) continue;
    const snippet = msg.getPlainBody().substring(0, 300);
    const requestType = classifyRequestType(subject, snippet);
    // 1) Your learned rules come first (sender → domain → request type). Your own answer beats any guess.
    const rule = Rules.match(senderEmail, requestType);
    if (rule && applyRuleAction(rule.action, thread, msg, senderEmail, actioned, rule.rule_id)) {
      if (rule.action === "IGNORE") handled.push({ threadId: thread.getId() });
      continue;
    }
    // 2) Real people are starred
    if (isRealPerson(senderEmail, subject, snippet)) {
      msg.star();
      actioned.push("⭐ Auto-starred real person: " + senderEmail);
      continue;
    }
    // 3) Then what I remember about this sender, then Gemini
    let decision = Memory.recall(senderEmail);
    // Don't let a failed API call from an older version become a permanent memory for this sender
    if (decision && /^(No response from Gemini|API error)/.test(decision.reason || "")) decision = null;
    if (!decision) {
      // Gemini is busy or the key is wrong: leave the rest for the next run instead of flagging them
      if (geminiDown) continue;
      asked++;
      decision = askGemini(senderEmail, extractName(senderFull), subject, snippet);
      if (decision.error) {
        if (decision.keyProblem) warnGeminiKeyProblem(decision.code);
        geminiDown = true;
        Logger.log("Gemini unavailable (HTTP " + decision.code + "), will try again next run.");
        continue;
      }
      Memory.remember(senderEmail, decision.action, decision.reason);
    }
    switch (decision.action) {
      case "STAR": msg.star(); actioned.push(\`⭐ Starred: "\${subject}"\`); break;
      case "TRASH": thread.moveToTrash(); actioned.push(\`🗑️ Trashed: "\${subject}"\`); break;
      case "UNSUB": {
        const r = unsubscribe_(msg);
        if (r) { thread.moveToTrash(); actioned.push(unsubLine_(r, senderEmail)); }
        else flagged.push({ from: senderFull, subject: subject, reason: "Unsubscribe failed — manual action needed", threadId: thread.getId(), senderEmail: senderEmail, requestType: requestType });
        break;
      }
      default: flagged.push({ from: senderFull, subject: subject, reason: decision.reason, threadId: thread.getId(), senderEmail: senderEmail, requestType: requestType });
    }
  }
  if (handled.length) markThreadsFlagged(handled);
  try { sweepIgnoredNewsletters_(actioned); } catch (e) { Logger.log("Newsletter sweep failed: " + e.message); }
  report_(flagged, actioned);
}

// ---------- IGNORED NEWSLETTERS ----------
// Once a day: a mailing list you haven't opened anything from in unsubscribeAfterDays days gets unsubscribed.
// Only senders with an unsubscribe link and at least 2 emails, none of them opened or starred. Never a
// trusted sender, a real person, or a sender you told me to star or leave alone. At most 10 a day.
function sweepIgnoredNewsletters_(actioned) {
  const days = Number(SETTINGS.unsubscribeAfterDays || 0);
  if (!days) return;
  const props = PropertiesService.getScriptProperties();
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
  if (props.getProperty("ignoredSweepOn") === today) return;
  props.setProperty("ignoredSweepOn", today);
  const windowDays = days + 60;
  const candidates = {};
  GmailApp.search("is:unread -is:starred older_than:" + days + "d newer_than:" + windowDays + "d", 0, 100).forEach(thread => {
    const msgs = thread.getMessages();
    if (!msgs.length) return;
    const msg = msgs[msgs.length - 1];
    const email = extractEmail(msg.getFrom());
    if (!candidates[email]) candidates[email] = msg;
  });
  let done = 0;
  for (const email of Object.keys(candidates)) {
    if (done >= 10) break;
    const msg = candidates[email];
    const subject = msg.getSubject() || "";
    if (isAgentMail_(email, subject) || isTrustedSender(email) || isRealPerson(email, subject, "")) continue;
    const rule = Rules.match(email, classifyRequestType(subject, ""));
    if (rule && (rule.action === "STAR" || rule.action === "IGNORE")) continue;
    const mem = Memory.recall(email);
    if (mem && mem.action === "STAR") continue;
    if (!getUnsubscribeInfo(msg)) continue;
    // Every email from them in the window must still be unopened and unstarred
    const threads = GmailApp.search("from:" + email + " newer_than:" + windowDays + "d", 0, 30);
    let count = 0, opened = false;
    threads.forEach(t => t.getMessages().forEach(m => {
      if (extractEmail(m.getFrom()) !== email) return;
      count++;
      if (!m.isUnread() || m.isStarred()) opened = true;
    }));
    if (opened || count < 2) continue;
    const r = unsubscribe_(msg);
    if (!r) continue;
    // Only trash threads that are entirely from this sender
    threads.forEach(t => { if (t.getMessages().every(m => extractEmail(m.getFrom()) === email)) t.moveToTrash(); });
    Memory.remember(email, "UNSUB", "Not opened in " + days + "+ days");
    actioned.push(unsubLine_(r, email) + " (you hadn't opened their emails in " + days + "+ days)");
    done++;
  }
}

function processTrustedSenders(actioned) {
  GmailApp.search(\`is:unread -is:starred newer_than:\${SETTINGS.lookbackDays}d\`, 0, 100).forEach(thread => {
    thread.getMessages().forEach(msg => { if (msg.isUnread() && isTrustedSender(extractEmail(msg.getFrom()))) { msg.star(); actioned.push(\`⭐ Starred (trusted): "\${msg.getSubject()}"\`); } });
  });
}

// ---------- NOTIFICATIONS ----------
// action-only: an email only when something needs your answer.
// every-run:   an email after any run that did something (what it did + anything to answer).
// daily:       everything is saved up and sent as one email at the first run after 8 AM.
function report_(flagged, actioned) {
  const freq = SETTINGS.notificationFrequency || "action-only";
  if (freq === "daily") {
    const d = loadBig_("dailyDigest", { flagged: [], actioned: [] });
    const room = Math.max(0, 100 - d.flagged.length);
    const add = flagged.slice(0, room);
    d.flagged = d.flagged.concat(add);
    d.actioned = d.actioned.concat(actioned).slice(-300);
    saveBig_("dailyDigest", d);
    // Saved for the summary, so don't ask about them again before it goes out
    if (add.length) markThreadsFlagged(add);
    sendDailyDigestIfDue_();
    return;
  }
  if (flagged.length) { sendFlagNotification(flagged, freq === "every-run" ? actioned : [], ""); return; }
  if (freq === "every-run" && actioned.length) sendActionSummary_("Gmail Agent: what I did this hour", actioned);
}

function sendDailyDigestIfDue_() {
  const props = PropertiesService.getScriptProperties();
  const now = new Date();
  const today = Utilities.formatDate(now, Session.getScriptTimeZone(), "yyyy-MM-dd");
  const hour = Number(Utilities.formatDate(now, Session.getScriptTimeZone(), "H"));
  if (hour < 8 || props.getProperty("dailyDigestSentOn") === today) return;
  const d = loadBig_("dailyDigest", { flagged: [], actioned: [] });
  if (!d.flagged.length && !d.actioned.length) { props.setProperty("dailyDigestSentOn", today); return; }
  const ok = d.flagged.length
    ? sendFlagNotification(d.flagged, d.actioned, "Daily summary: ")
    : sendActionSummary_("Gmail Agent: your daily summary", d.actioned);
  if (ok) { props.setProperty("dailyDigestSentOn", today); deleteBig_("dailyDigest"); }
}

function sendActionSummary_(subject, actioned) {
  try { GmailApp.sendEmail(SETTINGS.notificationEmail, subject, "Here's what I did:\\n\\n" + actioned.join("\\n") + "\\n\\nNothing needs your answer right now.\\n\\n— Your Gmail AI Agent"); return true; } catch (e) { return false; }
}

function isTrustedSender(email) {
  const e = (email || "").toLowerCase().trim();
  const domain = e.split("@")[1] || "";
  // Exact address match only; "contains" would let bob@acme.com.evil.ru pass as bob@acme.com
  const individualMatch = SETTINGS.trustedSenders.some(t => e === t.toLowerCase().trim());
  // Exact domain or a real subdomain of it; "endsWith" alone would let evilacme.com pass as acme.com
  const domainMatch = SETTINGS.trustedDomains.some(d => {
    const td = d.toLowerCase().trim().replace(/^@/, "");
    return td && (domain === td || domain.endsWith("." + td));
  });
  return individualMatch || domainMatch;
}

function isRealPerson(senderEmail, subject, snippet) {
  if (!SETTINGS.autoStarRealPeople) return false;
  const personalDomains = ["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com", "aol.com", "msn.com", "live.com", "me.com", "mac.com", "protonmail.com", "icloud.com"];
  const domain = senderEmail.split("@")[1]?.toLowerCase() || "";
  const isPersonalDomain = personalDomains.some(d => domain === d);
  const noReplyPatterns = ["noreply", "no-reply", "donotreply", "do-not-reply", "newsletter", "marketing", "support", "info@", "hello@", "team@", "admin@", "notifications@", "updates@", "deals@", "offers@", "mailer@", "automated@"];
  const isAutomated = noReplyPatterns.some(p => senderEmail.toLowerCase().includes(p));
  if (isPersonalDomain && !isAutomated) return true;
  return false;
}

function clearSpam(actioned) { const s = GmailApp.search("in:spam", 0, SETTINGS.batchSize); if (s.length) { GmailApp.moveThreadsToTrash(s); actioned.push(\`🗑️ Trashed \${s.length} spam threads\`); } }

function sendFlagNotification(flagged, actioned, subjectPrefix) {
  // Each flag email gets its own batch id so "TRASH 1" always refers to the list in the email you replied to
  const batchId = "B" + Date.now().toString(36).toUpperCase();
  const lines = flagged.map((e, i) => \`\${i + 1}. From: \${e.from}\\n   "\${e.subject}"\\n   Reason: \${e.reason}\`).join("\\n\\n");
  const instructions = "HOW TO HANDLE THESE EMAILS:\\nJust reply to this email with simple commands:\\nTRASH 1 — trash email number 1\\nSTAR 2 — star email number 2\\nUNSUB 3 — unsubscribe from email number 3\\nIGNORE 1 — leave email 1 alone\\nYou can combine them: TRASH 1, UNSUB 2, STAR 3\\nOr handle several at once: TRASH 1, 2, 4 or TRASH 1-3\\n\\nI LEARN FROM YOUR ANSWERS:\\nBy default I save your answer as a rule for that exact sender, so I never ask about them again.\\nWant it to cover more? Add a scope word:\\nTRASH 1 DOMAIN — apply to everyone at that sender's domain\\nUNSUB 2 TYPE — apply to every email of that same kind (e.g. unsubscribe request, meeting request, pricing question)\\nTRASH 3 ONCE — just this once, do not learn a rule\\n\\nMANAGE LEARNED RULES:\\nReply RULES — I email you the full list of learned rules with their IDs\\nReply FORGET R123abc — delete that rule\\nReply FORGET ALL — delete every learned rule\\nThe agent will process your reply within the hour and send you a confirmation.";
  const did = actioned && actioned.length ? "\\n\\nWHAT I ALREADY DID:\\n" + actioned.join("\\n") : "";
  // Save the list before sending, so your reply can always find it
  storePendingFlagged(batchId, flagged);
  try {
    GmailApp.sendEmail(SETTINGS.notificationEmail, (subjectPrefix || "") + \`\${flagged.length} email(s) need your attention [\${batchId}]\`, \`\${flagged.length} email(s) were flagged:\\n\\n\${lines}\\n\\nThese were NOT touched.\\n\\n\${instructions}\${did}\`);
  } catch (e) { return false; }
  markThreadsFlagged(flagged);
  return true;
}

function extractEmail(f) { const m = f.match(/<(.+?)>/); return m ? m[1].toLowerCase() : f.toLowerCase().trim(); }
function extractName(f) { const m = f.match(/^([^<]+)</); return m ? m[1].trim() : f; }

// Finds the sender's web unsubscribe link, and whether it supports one-click unsubscribe
function getUnsubscribeInfo(msg) {
  let header = "", post = "";
  try { header = msg.getHeader("List-Unsubscribe") || ""; post = msg.getHeader("List-Unsubscribe-Post") || ""; } catch (e) {}
  if (!header) {
    try {
      const raw = msg.getRawContent();
      header = (raw.match(/^List-Unsubscribe:[ \\t]*(.*(?:\\r?\\n[ \\t]+.*)*)/im) || [])[1] || "";
      post = (raw.match(/^List-Unsubscribe-Post:[ \\t]*(.*)/im) || [])[1] || "";
    } catch (e) {}
  }
  // The header can list a mailto: link and a web link in any order
  const m = header.replace(/\\s+/g, "").match(/<(https?:\\/\\/[^>]+)>/i);
  return m ? { url: m[1], oneClick: /One-Click/i.test(post) } : null;
}

// "done" = the sender's one-click unsubscribe accepted it.
// "opened" = the unsubscribe page loaded, but some senders still want a button clicked there.
// null = it didn't work.
function unsubscribe_(msg) {
  const u = getUnsubscribeInfo(msg);
  if (!u) return null;
  try {
    if (u.oneClick) {
      const r = UrlFetchApp.fetch(u.url, { method: "post", contentType: "application/x-www-form-urlencoded", payload: "List-Unsubscribe=One-Click", followRedirects: true, muteHttpExceptions: true });
      if (r.getResponseCode() < 300) return "done";
    }
    const r2 = UrlFetchApp.fetch(u.url, { method: "get", followRedirects: true, muteHttpExceptions: true });
    return r2.getResponseCode() < 400 ? "opened" : null;
  } catch (e) { return null; }
}
function unsubLine_(result, who) {
  return result === "done"
    ? "📧 Unsubscribed: " + who
    : "📧 Opened the unsubscribe link for " + who + " and trashed the email (some senders ask you to confirm on their page)";
}

function testGemini() { Logger.log(JSON.stringify(askGemini("newsletter@example.com", "Example", "Weekly digest", "Top stories this week..."))); }
function showMemory() { Logger.log(Memory.summarize()); }
function forgetSender() { Memory.forget("email@example.com"); }
function resetMemory() { Memory.reset(); }

// ---------- VIEW / DELETE YOUR LEARNED RULES ----------
// Run showRules() to print them, emailMyRules() to get them in your inbox,
// deleteRule("R123abc") to delete one, resetRules() to delete all.
function showRules() { Logger.log(Rules.summarize()); }
function emailMyRules() {
  GmailApp.sendEmail(SETTINGS.notificationEmail, "Gmail Agent: your learned rules",
    "These are the rules I learned from your answers:\\n\\n" + Rules.summarize() +
    "\\n\\nTo delete one, reply to a flag email with: FORGET <rule_id>\\nTo delete all: FORGET ALL\\n\\n— Your Gmail AI Agent");
}
function deleteRule(ruleId) { Logger.log(Rules.remove(ruleId) ? "Deleted " + ruleId : "No rule with id " + ruleId); }
function resetRules() { Rules.reset(); Logger.log("All learned rules deleted."); }
function stopAgent() { ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t)); Logger.log("Agent stopped."); }

function checkForReplies() {
  // Your own replies are never "unread", so track which ones were handled instead
  const props = PropertiesService.getScriptProperties();
  const done = JSON.parse(props.getProperty("processedReplies") || "[]");
  const me = Session.getEffectiveUser().getEmail().toLowerCase();
  const threads = GmailApp.search('subject:"need your attention" from:me newer_than:7d', 0, 10);
  for (const thread of threads) {
    const msgs = thread.getMessages();
    // Message 0 is the agent's own flag email; only the replies after it carry commands
    for (let i = 1; i < msgs.length; i++) {
      const msg = msgs[i];
      if (done.indexOf(msg.getId()) !== -1) continue;
      // Replies count from this Gmail account or from the address the alerts are sent to
      const from = extractEmail(msg.getFrom());
      if (from !== me && from !== String(SETTINGS.notificationEmail || "").toLowerCase()) continue;
      const batch = (msg.getSubject() || "").match(/\\[(B[0-9A-Z]+)\\]/);
      if (!batch) continue;
      // Saved right away, so a crash further down can't run the same commands again every hour
      done.push(msg.getId());
      props.setProperty("processedReplies", JSON.stringify(done.slice(-200)));
      try { msg.markRead(); } catch (e) {}
      // Only read what you typed — the quoted flag email contains example commands like "TRASH 1" and "FORGET ALL"
      const body = stripQuotedReply(msg.getPlainBody()).toUpperCase();
      const ruleResults = handleRuleCommands(body);
      const commands = parseCommands(body);
      if (commands.length === 0) {
        if (ruleResults.length) GmailApp.sendEmail(SETTINGS.notificationEmail, "Gmail Agent: rules updated", ruleResults.join("\\n") + "\\n\\n— Your Gmail AI Agent");
        continue;
      }
      const stored = getPendingFlagged(batch[1]);
      if (!stored || !stored.length) continue;
      const results = ruleResults.slice();
      for (const cmd of commands) {
        const index = cmd.number - 1;
        if (index < 0 || index >= stored.length) { results.push("⚠️ Email " + cmd.number + " not found"); continue; }
        const flagged = stored[index];
        try {
          const emailThread = GmailApp.getThreadById(flagged.threadId);
          if (!emailThread) { results.push("⚠️ Email " + cmd.number + " could not be found"); continue; }
          switch (cmd.action) {
            case "TRASH": emailThread.moveToTrash(); results.push("🗑️ Trashed email " + cmd.number); break;
            case "STAR": emailThread.getMessages().forEach(m => m.star()); results.push("⭐ Starred email " + cmd.number); break;
            case "UNSUB": { const r = unsubscribe_(emailThread.getMessages().slice(-1)[0]); if (r) { emailThread.moveToTrash(); results.push(r === "done" ? "📧 Unsubscribed from email " + cmd.number : "📧 Opened the unsubscribe link for email " + cmd.number + " and trashed it (the sender may ask you to confirm on their page)"); } else { results.push("⚠️ Could not unsubscribe from email " + cmd.number + " (open it and use its unsubscribe link)"); } break; }
            case "IGNORE": results.push("✋ Ignored email " + cmd.number); break;
          }
          const learned = learnRuleFromAnswer(flagged, cmd);
          if (learned) results.push("   📘 Learned rule " + learned.rule_id + ": " + learned.pattern_type + " \\"" + learned.pattern_value + "\\" → " + learned.action + " (I won't ask again)");
        } catch(err) { results.push("❌ Error on email " + cmd.number + ": " + err.message); }
      }
      GmailApp.sendEmail(SETTINGS.notificationEmail, "Gmail Agent: commands processed", "Your agent processed your reply:\\n\\n" + results.join("\\n") + "\\n\\n— Your Gmail AI Agent");
    }
  }
}

// Cut a reply down to the part you typed, dropping the quoted email underneath
function stripQuotedReply(body) {
  const text = "\\n" + String(body || "");
  const markers = [/\\n[ \\t]*On [^\\n]*(\\n[^\\n]*)?wrote:/i, /\\n[ \\t]*-{2,}[ \\t]*Original Message/i, /\\n[ \\t]*From:[ \\t]/i, /\\n[ \\t]*_{10,}/, /\\n[ \\t]*>/];
  let cut = text.length;
  markers.forEach(re => { const m = text.match(re); if (m && m.index < cut) cut = m.index; });
  return text.substring(0, cut);
}

// Reads "TRASH 1", "TRASH 1, 2, 4", "TRASH 1 2 AND 4", "TRASH 1-3", each with an optional scope word after the numbers
function parseCommands(text) {
  const commands = [], seen = {};
  const pattern = /\\b(TRASH|STAR|UNSUB|IGNORE)\\s+(\\d+(?:\\s*-\\s*\\d+)?(?:(?:\\s*,\\s*|\\s*&\\s*|\\s+AND\\s+|\\s+)\\d+(?:\\s*-\\s*\\d+)?)*)(?:\\s+(SENDER|DOMAIN|TYPE|ONCE)\\b)?/g;
  let match;
  while ((match = pattern.exec(text)) !== null) {
    const scope = match[3] || "SENDER";
    (match[2].match(/\\d+(?:\\s*-\\s*\\d+)?/g) || []).forEach(part => {
      const ends = part.split("-").map(n => parseInt(n, 10));
      const lo = Math.min(ends[0], ends[ends.length - 1]), hi = Math.max(ends[0], ends[ends.length - 1]);
      for (let n = lo; n <= hi && n - lo < 100; n++) {
        // A number named twice in one reply is handled once (the first command wins)
        if (seen[n]) continue;
        seen[n] = true;
        commands.push({ action: match[1], number: n, scope: scope });
      }
    });
  }
  return commands;
}

// Turn one answer into a reusable rule (sender by default, or domain / request type)
function learnRuleFromAnswer(flagged, cmd) {
  if (cmd.scope === "ONCE") return null;
  const email = (flagged.senderEmail || "").toLowerCase();
  if (cmd.scope === "DOMAIN") return Rules.add("domain", email.split("@")[1] || "", cmd.action);
  if (cmd.scope === "TYPE") return Rules.add("request_type", flagged.requestType || "general", cmd.action);
  return Rules.add("sender", email, cmd.action);
}

// RULES / FORGET <id> / FORGET ALL commands inside a reply
function handleRuleCommands(text) {
  const out = [];
  if (/\\bRULES\\b/.test(text)) { emailMyRules(); out.push("📘 Sent you your learned rules list."); }
  if (/\\bFORGET\\s+ALL\\b/.test(text)) { Rules.reset(); out.push("🧹 Deleted all learned rules."); return out; }
  const pattern = /\\bFORGET\\s+([A-Z0-9]+)\\b/g; let m;
  while ((m = pattern.exec(text)) !== null) {
    const id = m[1];
    const rules = Rules.load();
    const hit = rules.filter(r => r.rule_id.toUpperCase() === id)[0];
    if (hit) { Rules.remove(hit.rule_id); out.push("🗑️ Deleted rule " + hit.rule_id + " (" + hit.pattern_type + " " + hit.pattern_value + ")"); }
    else out.push("⚠️ No rule with id " + id);
  }
  return out;
}

// Flag lists are kept per flag email (last 20), so you can reply to an older one and still hit the right emails
function storePendingFlagged(batchId, flagged) {
  const props = PropertiesService.getScriptProperties();
  saveBig_("pendingFlagged_" + batchId, flagged);
  const ids = JSON.parse(props.getProperty("pendingBatches") || "[]");
  ids.push(batchId);
  while (ids.length > 20) deleteBig_("pendingFlagged_" + ids.shift());
  props.setProperty("pendingBatches", JSON.stringify(ids));
}
function getPendingFlagged(batchId) { const f = loadBig_("pendingFlagged_" + batchId, []); return Array.isArray(f) ? f : []; }

// Threads already sent to you in a flag email (or left alone by your rule), so they aren't checked again every hour
function loadFlaggedThreads() { const m = loadBig_("flaggedThreads", {}); return (m && typeof m === "object") ? m : {}; }
function wasFlagged(threadId) { return !!loadFlaggedThreads()[threadId]; }
function markThreadsFlagged(flagged) {
  const m = loadFlaggedThreads();
  const now = Date.now();
  const maxAge = (SETTINGS.lookbackDays + 1) * 86400000;
  flagged.forEach(f => { if (f.threadId) m[f.threadId] = now; });
  Object.keys(m).forEach(id => { if (now - m[id] > maxAge) delete m[id]; });
  saveBig_("flaggedThreads", m);
}
`;
  const withLicense = opts.license ? script + licenseModule(opts.license, !!opts.premium) : script;
  return opts.premium ? withLicense + premiumDashboardModule() : withLicense;
}
