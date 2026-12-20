import { useState } from "react";
import { ArrowLeft, ArrowRight, Plus, X, Check, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { Link } from "@tanstack/react-router";
import type { AgentSettings, NotificationFrequency } from "@/lib/generateScript";

interface Props {
  onBack: () => void;
  onSubmit: (s: AgentSettings) => string | void;
  userEmail?: string | null;
  initial?: AgentSettings | null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function StageForm({ onBack, onSubmit, userEmail, initial }: Props) {
  const [geminiApiKey, setGeminiApiKey] = useState(initial?.geminiApiKey ?? "");
  const [senders, setSenders] = useState<string[]>(initial?.trustedSenders ?? [""]);
  const [trustedDomains, setTrustedDomains] = useState<string[]>(initial?.trustedDomains?.length ? initial.trustedDomains : [""]);
  const [days, setDays] = useState(initial?.unsubscribeAfterDays ?? 60);
  const [deleteSpam, setDeleteSpam] = useState(initial?.deleteSpam ?? true);
  const [notificationEmail, setNotificationEmail] = useState(initial ? (initial.notificationEmail ?? "") : (userEmail ?? ""));
  const [notificationFrequency, setNotificationFrequency] = useState<NotificationFrequency>(initial?.notificationFrequency ?? "daily");
  const [error, setError] = useState("");
  const [showKey, setShowKey] = useState(false);
  // Before the script is built: the agent acts on its own, AI can be wrong, previews go to Google Gemini
  const [understood, setUnderstood] = useState(false);

  const updateSender = (i: number, v: string) => {
    const next = [...senders];
    next[i] = v;
    setSenders(next);
  };

  const updateDomain = (i: number, v: string) => {
    const next = [...trustedDomains];
    next[i] = v;
    setTrustedDomains(next);
  };

  const handleSubmit = () => {
    const cleaned = senders.map((s) => s.trim()).filter(Boolean);
    if (cleaned.length === 0) {
      setError("Please add at least one trusted sender email.");
      return;
    }
    const invalid = cleaned.find((e) => !EMAIL.test(e));
    if (invalid) {
      setError(`"${invalid}" doesn't look like a valid email.`);
      return;
    }
    const domains = trustedDomains.map((d) => d.trim()).filter(Boolean);
    // A full address or a web link here would never match any email
    const badDomain = domains.find((d) => !/^@?[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(d));
    if (badDomain) {
      setError(`"${badDomain}" doesn't look like an email ending. Use something like @mycompany.com.`);
      return;
    }
    // Alerts to a mistyped address would just disappear
    if (notificationEmail.trim() && !EMAIL.test(notificationEmail.trim())) {
      setError(`The notification email "${notificationEmail.trim()}" doesn't look like a valid email.`);
      return;
    }
    if (!understood) {
      setError("Please tick the box above to confirm you understand how the agent works.");
      return;
    }
    setError("");
    const result = onSubmit({
      geminiApiKey: geminiApiKey.trim() || undefined,
      trustedSenders: cleaned,
      trustedDomains: domains,
      unsubscribeAfterDays: days,
      deleteSpam,
      notificationFrequency,
      notificationEmail: notificationEmail.trim() || undefined,
    });
    if (typeof result === "string" && result) setError(result);
  };


  return (
    <section className="min-h-screen px-6 py-12">
      <div className="max-w-2xl mx-auto">
        {userEmail && (
          <div className="mb-6 flex items-center gap-2 px-4 py-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
            <CheckCircle2 className="size-4 shrink-0" />
            <span>Signed in as <span className="font-medium">{userEmail}</span></span>
          </div>
        )}
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-10">
          <ArrowLeft className="size-4" /> Back
        </button>

        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">Tell us about your inbox</h1>
        <p className="mt-4 text-muted-foreground">Takes 2 minutes. We'll build your custom script with your settings already filled in.</p>

        <div className="mt-12 space-y-10">
          {/* Step 1 — Gemini API Key */}
          <div>
            <label htmlFor="sf-key" className="block text-base font-semibold">Step 1 — Get your Gemini AI key</label>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 px-5 py-3 rounded-lg border-2 border-primary text-primary font-semibold hover:bg-primary/10 transition-colors"
            >
              Get my free Gemini key →
            </a>
            <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
              Sign in with Google → Click Create API key → Copy the key → Come back and paste it below
            </p>
            <div className="mt-4 rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm leading-relaxed text-foreground/90">
              <p>
                <strong>What Google sees:</strong> your agent sends each email’s sender, subject and a short preview to
                Google’s Gemini AI with this key. On Google’s <strong>free</strong> tier, Google may use that content to
                improve its products, and human reviewers may read it. With <strong>billing turned on</strong> for your
                key’s Google Cloud project, Google says it doesn’t. Gemini keys are only for people 18 or older. In the
                EU, UK or Switzerland, please use a key with billing on. <Link to="/privacy" className="text-primary underline underline-offset-4">Privacy Policy</Link>
              </p>
            </div>
            <div className="mt-4 flex gap-2">
              <input
                id="sf-key"
                type={showKey ? "text" : "password"}
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                placeholder="Paste your Gemini key here — starts with AIzaSy..."
                autoComplete="off"
                spellCheck={false}
                className="flex-1 min-w-0 px-4 py-3 rounded-lg bg-input border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors font-mono text-sm"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-pressed={showKey}
                aria-label={showKey ? "Hide key" : "Show key"}
                className="size-12 flex items-center justify-center rounded-lg bg-card border border-border hover:border-primary transition-colors"
              >
                {showKey ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
              </button>
            </div>
          </div>

          {/* Star entire organizations */}
          <div>
            <h2 id="sf-domains" className="block text-base font-semibold">Star emails from entire organizations</h2>
            <p className="text-sm text-muted-foreground mt-1">Type an email ending and every email from that organization will automatically be starred — for example @mycompany.com or @myuniversity.edu</p>
            <div className="mt-4 space-y-2">
              {trustedDomains.map((d, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    type="text"
                    value={d}
                    onChange={(e) => updateDomain(i, e.target.value)}
                    aria-label={`Organization email ending ${i + 1}`}
                    placeholder="@organization.com"
                    className="flex-1 px-4 py-3 rounded-lg bg-input border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setTrustedDomains(trustedDomains.length === 1 ? [""] : trustedDomains.filter((_, j) => j !== i))}
                    className="size-12 flex items-center justify-center rounded-lg bg-card border border-border hover:border-destructive hover:text-destructive transition-colors"
                    aria-label={d.trim() ? `Remove ${d.trim()}` : `Remove organization ${i + 1}`}
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setTrustedDomains([...trustedDomains, ""])}
                className="inline-flex items-center gap-2 text-sm text-primary hover:opacity-80 transition-opacity mt-2"
              >
                <Plus className="size-4" /> Add organization
              </button>
            </div>
          </div>

          {/* Trusted senders */}
          <div>
            <h2 className="block text-base font-semibold">Who do you always want to hear from?</h2>
            <p className="text-sm text-muted-foreground mt-1">Emails from these people will always be starred, no questions asked.</p>
            <div className="mt-4 space-y-2">
              {senders.map((s, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    type="email"
                    value={s}
                    onChange={(e) => updateSender(i, e.target.value)}
                    aria-label={`Trusted email address ${i + 1}`}
                    placeholder="name@example.com"
                    className="flex-1 px-4 py-3 rounded-lg bg-input border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setSenders(senders.length === 1 ? [""] : senders.filter((_, j) => j !== i))}
                    className="size-12 flex items-center justify-center rounded-lg bg-card border border-border hover:border-destructive hover:text-destructive transition-colors"
                    aria-label={s.trim() ? `Remove ${s.trim()}` : `Remove email ${i + 1}`}
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setSenders([...senders, ""])}
                className="inline-flex items-center gap-2 text-sm text-primary hover:opacity-80 transition-opacity mt-2"
              >
                <Plus className="size-4" /> Add another email
              </button>
            </div>
          </div>

          {/* Slider */}
          <div>
            <label htmlFor="sf-days" className="block text-base font-semibold">Unsubscribe from newsletters ignored for longer than…</label>
            <p className="text-sm text-muted-foreground mt-1">The agent will automatically unsubscribe from any mailing list you haven't opened in this long.</p>
            <div className="mt-5 flex items-center gap-4">
              <input
                id="sf-days"
                type="range"
                aria-valuetext={`${days} days`}
                min={14}
                max={180}
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="flex-1 accent-primary"
              />
              <span className="text-sm font-medium tabular-nums min-w-[70px] text-right">{days} days</span>
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-3">
            <ToggleRow
              label="Auto-delete spam"
              desc="Moves everything in your spam folder to trash every hour"
              checked={deleteSpam}
              onChange={setDeleteSpam}
            />
          </div>

          {/* Notification email */}
          <div>
            <label htmlFor="sf-alert-email" className="block text-base font-semibold">Notification email</label>
            <p className="text-sm text-muted-foreground mt-1">Where the agent will send alerts when it needs your input.</p>
            <input
              id="sf-alert-email"
              type="email"
              value={notificationEmail}
              onChange={(e) => setNotificationEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-4 w-full px-4 py-3 rounded-lg bg-input border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
            />
          </div>

          {/* Notification preference */}
          <div>
            <h2 id="sf-freq" className="block text-base font-semibold">Notification preference</h2>
            <p className="text-sm text-muted-foreground mt-1">How often should the agent reach out to you?</p>
            <div className="mt-4 space-y-3" role="radiogroup" aria-labelledby="sf-freq">
              {([
                { value: "action-only", label: "Only when action needed", desc: "I'll only contact you when I find something I'm not sure about." },
                { value: "daily", label: "Daily summary", desc: "I'll send you one message per day with everything I did.", recommended: true },
                { value: "every-run", label: "Every run", desc: "I'll send you a message every hour (not recommended)." },
              ] as { value: NotificationFrequency; label: string; desc: string; recommended?: boolean }[]).map((opt) => {
                const selected = notificationFrequency === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setNotificationFrequency(opt.value)}
                    className={`w-full text-left flex items-start gap-4 p-4 rounded-xl bg-card border transition-all ${
                      selected
                        ? "border-primary ring-1 ring-primary/40 shadow-lg shadow-primary/10"
                        : opt.recommended
                          ? "border-primary/40 hover:border-primary/70"
                          : "border-border hover:border-muted-foreground/40"
                    }`}
                  >
                    <span
                      className={`mt-0.5 size-5 shrink-0 rounded-full border-2 flex items-center justify-center transition-colors ${
                        selected ? "border-primary bg-primary" : "border-border"
                      }`}
                    >
                      {selected && <Check className="size-3 text-primary-foreground" strokeWidth={3} />}
                    </span>
                    <div className="flex-1">
                      <div className="font-medium flex items-center gap-2 flex-wrap">
                        {opt.label}
                        {opt.recommended && (
                          <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/30">
                            Recommended
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-muted-foreground mt-0.5">{opt.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>


          <label htmlFor="sf-understand" className="flex items-start gap-3 p-4 rounded-xl bg-card border border-border text-sm leading-relaxed cursor-pointer">
            <input
              id="sf-understand"
              type="checkbox"
              checked={understood}
              onChange={(e) => setUnderstood(e.target.checked)}
              className="mt-1 size-4 shrink-0 accent-primary"
            />
            <span>
              I understand that the agent will star, move to trash and unsubscribe from emails in my Gmail on its own,
              that AI can make mistakes (trashed emails can be restored for 30 days), and that email previews are sent
              to Google’s Gemini AI with my key.
            </span>
          </label>

          {error && (
            <div role="alert" className="px-4 py-3 rounded-lg bg-destructive/10 border border-destructive/30 text-sm text-destructive">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleSubmit}
            className="group w-full inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-all shadow-lg shadow-primary/20"
          >
            Build my custom script
            <ArrowRight className="size-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>
    </section>
  );
}

function ToggleRow({
  label,
  desc,
  checked,
  onChange,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 p-4 rounded-xl bg-card border border-border">
      <div className="flex-1">
        <div className="font-medium" id={`toggle-${label.replace(/\W+/g, "-")}`}>{label}</div>
        <div className="text-sm text-muted-foreground mt-0.5">{desc}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`toggle-${label.replace(/\W+/g, "-")}`}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors mt-1 ${checked ? "bg-primary" : "bg-muted"}`}
      >
        <span
          className={`pointer-events-none inline-block size-6 rounded-full bg-background shadow-lg transform transition-transform ${checked ? "translate-x-5" : "translate-x-0"}`}
        />
      </button>
    </div>
  );
}
