# Rename notes: InboxAI → Heruso AI (herusoai.com)

Customer-facing name, logo, colors (light/dark switch), support email (`herusoaidfw@gmail.com`)
and domain moved to Heruso AI. On purpose, these did NOT change: repo/folder names, Vercel and
Supabase projects, env var names, database tables, `.env`, the `src/components/inboxai/` folder,
the `inboxai-mcp` ID, the `inboxai.dashboardUrl` browser storage key (renaming it would lose
customers' saved dashboard links) and the PDF file name `public/inboxai-setup-guide.pdf`.

## Domains
- Main address: **https://www.herusoai.com** (bought 2026-12-13 at Squarespace; DNS: A @ → Vercel,
  CNAME www → Vercel). Both `herusoai.com` and `www.herusoai.com` are on the Vercel project.
- `src/lib/domain-redirect.ts` (called first in `src/server.ts`) sends page visits on bare
  `herusoai.com` to `https://www.herusoai.com` with a 308.
- The old domain (`inboxaidfw.com`, `www.inboxaidfw.com`) is not redirected: it shows the site
  behind a "we have moved" notice that cannot be closed (`src/components/inboxai/RelocatedNotice.tsx`).
- DNS moved to Vercel nameservers (ns1/ns2.vercel-dns.com) on 2026-12-13; the Google Search
  Console TXT record lives there too.
- **Never redirect `/api/` on the old domain.** Scripts installed before the rename call
  `https://www.inboxaidfw.com/api/public/license` once a day, and older Stripe webhooks may post
  there. The uptime check (`.github/scripts/health-check.mjs`) tests that the old `/api/` still answers.
- Keep `inboxaidfw.com` renewed for at least a year (longer is safer: old scripts use it forever).

## Outside the repo
- Supabase Auth → URL Configuration: Site URL `https://www.herusoai.com`; redirect URLs include
  `https://www.herusoai.com/**` (the old ones stay).
- Stripe webhook: add `https://www.herusoai.com/api/public/stripe-webhook` with the same events, or
  keep the old one (it keeps working).
- Google OAuth consent screen: app name, logo, home page, privacy/terms links, authorized domain.
