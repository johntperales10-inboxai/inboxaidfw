# Heruso AI (formerly InboxAI) — notes for Claude Code

InboxAI is a paid Gmail AI agent: a setup wizard that generates a Google Apps Script agent (Basic, $4.99/month) plus a Premium AI priority dashboard ($9.99/month). Before Nov 2026 it was sold as a one-time purchase ($50 / $97); those buyers keep access.

- Stack: Lovable + TanStack Start + Supabase, deployed on Vercel.
- Live: https://www.herusoai.com (Heruso AI since 2026-12-13; domain at Squarespace, DNS on Vercel nameservers). Old https://www.inboxaidfw.com shows a blocking "we have moved" notice; keep it renewed (its /api/ is still used).
- Lovable auto-syncs to this GitHub repo; always `git pull` before editing.

## Deploy
```
git pull
git add <files> && git commit -m "..." && git push   # Vercel auto-deploys main
```

## Database
- Production (www.inboxaidfw.com on Vercel) uses Supabase project `marysqnxyqjcgrnnxgyx` (Google sign-in is configured there). Vercel env vars point at it.
- `supabase/config.toml` and the committed `.env` still name the Lovable project `ukhdsaxoqgoeqwaioxir`, which only the lovable.app preview uses.
- Apply new migrations to production with `npx supabase db query --linked --project-ref marysqnxyqjcgrnnxgyx -f <file>`.

## Gotchas
- Local `npm run build` fails on Windows (a `@lovable.dev/mcp-js` path check). Typecheck with `npx tsc --noEmit`; Vercel builds fine on Linux.
- To preview locally anyway, run `npx vite dev --config <tmp config>` with a copy of vite.config.ts minus `mcpPlugin()` (don't commit it).
- The home page (stage 1) is `src/components/inboxai/Landing.tsx` + `landing.css`, scoped under `.ib-landing`. Its resets sit in `@layer base`, because unlayered CSS would beat Tailwind's layered utilities.
- After adding a route file, regenerate `src/routeTree.gen.ts` using `@tanstack/router-generator`, or tsc will fail.
- `vite.config.ts` must keep `nitro: { preset: "vercel" }` and keep `cloudflare:workers` as an external.
- No emojis in website copy, labels or decorative icons (the owner says they make the site look fake). Plain UI symbols like ★, ✓, ☰ and arrows are fine.
- This repo is public. Never hardcode discount codes, keys or secrets in client code. Stripe and Gumroad validate codes at checkout.

## Key files
- `src/lib/generateScript.ts`: the Gmail agent script template (Gemini model, trusted senders, reply commands, learned rules). It is a template string, so backslashes, backticks and `${` inside the script are escaped. Raise `AGENT_VERSION` with every change to the script: it is in the footer of every agent email, and a new number re-runs the one-time cleanup `upgradeOnce_()`.
- `tests/agent-script/`: runs the real generated script against fake Apps Script services (hourly runs, 9 KB per value and 500 KB total storage limits). Run `npm run test:agent` (Node 22.13+, about 20 seconds). Made-up data only.
- `src/lib/checkout.functions.ts` + `src/lib/useCheckout.ts`: Stripe Checkout in subscription mode. No Gumroad fallback any more; missing Stripe env vars show an error.
- `src/routes/api/public/stripe-webhook.ts`: records subscriptions in the Supabase `purchases` table (`raw.subscription_id`), switches tier on `customer.subscription.updated`, deletes the row on `customer.subscription.deleted`. `gumroad-webhook.ts` is kept only for old Gumroad sales.
- License check: `src/lib/license.server.ts` (HMAC of the email with `LICENSE_SECRET`), `/api/public/license`, and `licenseModule()` in `generateScript.ts`. Generated scripts check once a day and pause when the subscription ends; they fail open if the site is unreachable. Never rotate `LICENSE_SECRET` (it would pause every customer). The check lives in the customer's own editable script, so it deters casual reuse but can be removed by someone determined.
- `BILLING_PORTAL_URL` in `src/lib/features.ts`: Stripe no-code customer portal link behind the "Manage subscription" links.
- `src/lib/purchases.functions.ts`: `isPremiumUser` / `checkMyPremium`, enforced on the server by `dashboard.functions.ts`.

## Status (2026-12-13)
- Premium is on sale. Its dashboard runs as an Apps Script web app inside the customer’s own Google account (`src/lib/appsScript/`), gated by `PREMIUM_ON_SALE` in `src/lib/features.ts`.
- Stripe live mode is active (owner reported the account enabled on 2026-10-18). Products, the webhook at `/api/public/stripe-webhook` and env vars are set in Vercel.
- Monthly subscriptions went live on 2026-11-23 (recurring prices in `STRIPE_PRICE_BASIC` / `STRIPE_PRICE_PREMIUM`, `LICENSE_SECRET` set in Vercel). The license check calls `www.inboxaidfw.com`, because the apex domain 308-redirects. Still to confirm: subscription events on the Stripe webhook, and a real paid subscribe, cancel and refund test by the owner.
- A customer setup guide PDF lives at `public/inboxai-setup-guide.pdf` (source: `docs/setup-guide.html`), linked from the Thanks page and the script page.
- The Supabase CLI now requires `--read-only` for read queries run by an agent (writes need explicit owner confirmation).
- A read-only uptime check runs every 2 hours on GitHub Actions (`.github/workflows/health-check.yml`); a failed run emails the repo owner. GitHub pauses scheduled workflows after 60 days without repo activity.
- No emojis in site copy (removed 2026-10-14; a light-blue scroll-animation restyle was tried on branch `restyle-light-blue` and rejected).
- 2026-12-05: agent script bug pass in `generateScript.ts` (tested locally against mocked Apps Script services with the 9 KB per-value storage limit enforced): memory, rules, flag lists and flagged-thread lists are split across several Script Properties via `loadBig_`/`saveBig_` (a single value over 9 KB used to crash every hourly run), memory capped at 800 senders and rules at 500; the inbox search skips starred mail and scans up to 100 threads so handled mail can't crowd out new mail; Gemini 429/5xx are retried twice and never turned into flags (a rejected key sends one warning email a day); learned rules run before the real-person check; the agent's own alerts are skipped; replies work from the alert address too; "TRASH 1, 2, 3" / "TRASH 1-3" handle every number; no emojis in email subjects; every-run emails what it did; daily mode saves everything and sends one email after 8 AM; unsubscribe uses one-click POST when offered and reports honestly when it only opened a link. Already-installed scripts keep the old code until the customer makes a new one.
- 2026-12-07: `unsubscribeAfterDays` now works: once a day `sweepIgnoredNewsletters_` unsubscribes (and trashes) mailing lists with an unsubscribe link where every email in the last N+60 days is unopened and unstarred, at least 2 emails, at least one older than N days. Never trusted senders, real people, or senders with a STAR/IGNORE rule or STAR memory; at most 10 a day.
- 2026-12-13: in the setup wizard's notification step, "Daily summary" now carries the Recommended badge and is selected by default (was "Only when action needed"). The MCP tool's default is still action-only.
- 2026-12-13: **rebranded to Heruso AI** (live from branch `heruso-theme-toggle`): name, App Tile logo (`HerusoLogo.tsx`: navy tile in light mode, white tile in dark mode), light (blue, default) / dark (black and white) switch (`src/lib/theme.ts`, `html.dark`), support email herusoaidfw@gmail.com, main domain www.herusoai.com (Vercel nameservers since 2026-12-13). Old domain inboxaidfw.com is NOT redirected (since 2026-12-13 night): it serves the site behind a blocking, non-closable "we have moved" notice (`RelocatedNotice.tsx`, owner's wording); bare herusoai.com 308s to www (`src/lib/domain-redirect.ts`); never redirect the old `/api/` (installed scripts call www.inboxaidfw.com/api/public/license). See `RENAME-NOTES.md`.
- 2026-12-14: bug pass. Stripe webhook keeps every purchase a person has (`src/lib/purchase-merge.ts`: best one on the row, the rest in `raw.others`), so canceling one subscription no longer removes access another still pays for. Agent script: reply answers are stored only as learned rules, so `ONCE` really is once and `FORGET` really forgets (old reply-written memories are skipped); a handled reply is saved before anything that can fail. MCP `generate_agent_script` now requires a purchase and includes the license check. New share picture `public/heruso-share.png` (the old one showed the $50 one-time price).
- 2026-12-14 (second pass): setup wizard keeps what was typed when the tab loses focus or on Back (Supabase re-sends SIGNED_IN on every tab focus; `index.tsx` ignores it for the same user); a failed purchase lookup shows "Try again" instead of "No active subscription" (the functions in `purchases.functions.ts` now throw on database errors); one `useCheckout` drives both landing buy buttons, editing the code box drops the applied code, and buttons recover after Back from Stripe; wizard validates organization endings and the alert email; dashboard deadlines use the customer's own day; "Already on Basic? Switch your plan" notes, because buying Premium separately creates a second subscription; fixed dead "How It Works" menu link.
- To do: unpublish the Gumroad products and turn off the old Gumroad codes; full QA pass on the reply-command system in a real Gmail account.
- 2026-12-01: the setup wizard's "Get my free Gemini key" button now opens https://aistudio.google.com/apikey directly (it used to open the AI Studio home page).
- Marketing (2026-11-23): short-form video plan started, 11 vertical videos posting Nov 25 to Dec 19 (TikTok, Reels, Shorts), month review on Dec 20. Scripts and schedule are kept outside the repo. First video posted early to Instagram and TikTok on 2026-11-24. Video 1 (founder before-and-after) fully edited 2026-12-01, awaiting final review before posting; schedule has slipped and needs new dates.
- 2026-12-20: legal and accessibility pass on branch `compliance` (not merged; preview https://inboxaidfw-git-compliance-inbx.vercel.app): rewritten Privacy and Terms, new /refunds /cookies /accessibility /contact, shared footer (`SiteFooter.tsx`, business details in `src/lib/business.ts` with visible [[PLACEHOLDER]] marks until filled), 18+ and terms checkbox before checkout (terms version saved in Stripe metadata), setup "I understand" box and Gemini data notice, subscriber-only reviews, self-hosted fonts, skip link, focus outline, contrast fixes, security headers. After merging, apply `supabase/migrations/20261220120000_reviews_subscribers_only.sql` to production (only after the new code is live).
- 2026-12-25: subscriber-only reviews (split out of `compliance`) are on main: the form needs a sign-in, one review per subscriber, and the privacy page mentions the privately stored email. Its migration `20261220120000_reviews_subscribers_only.sql` is waiting for the owner's OK to run on production.
- 2026-12-25: agent script **2.0.2** on branch `agent-inbox-cleanup` (NOT merged; waiting for the owner's OK). Goal: clean the inbox instead of filling it.
  - Questions: only when Gemini answered and is unsure. Never for errors, unreadable answers, failed unsubscribes or mailing lists. At most one question email a day (after 8 AM), never twice about a sender while a question waits (7 days) or after an answer (`Asked`).
  - Memory: FLAG is never remembered. `upgradeOnce_()` removes old FLAG and error entries once and keeps rules and good STAR/TRASH/UNSUB entries.
  - Unsubscribing: one-click, then mailto:, then the web link. A failure means Trash, reported once, later mail trashed quietly (`UnsubLog`). The sweep pages through all unopened mail (25 senders a day, one email is enough) and resumes where it stopped.
  - Safety: every automatic delete goes through `trashBlocker_()` (trusted, starred, STAR/IGNORE rules, real people, people the owner has written to, conversations the owner is in). Trash only. gmail.com and similar senders with a List-Unsubscribe header go to Gemini unless the owner has written to them. DOMAIN on a shared domain like gmail.com, and TYPE on an email of no specific kind, only cover that sender.
  - Spam folder: emptied once a day, only spam at least a day old (owner's decision, so a misfiled email can still be found); it used to be everything, every hour. Site and setup guide wording match.
  - Gemini: key from Script property GEMINI_API_KEY or SETTINGS, sent as a header; no `temperature` (retired by Google); thinking counts toward `maxOutputTokens`, so the limit is 8192. Key or setup problems: one warning email a day.
  - Reports: in action-only mode, actions are listed in the next question email, by replying REPORT, or with `showActivity()`. The agent's own emails go to Trash after 7 days, question emails once fully answered. `importRulesFromEmail()` merges rules from a second project.
  - Installed scripts don't update themselves: customers must paste the new code into their existing project (a new project starts without their learned rules).
  - Branch `leave-spam-alone` is no longer needed: the owner chose daily clearing instead. Do not merge it.
