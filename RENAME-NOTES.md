# Rename notes: InboxAI → Heruso AI

Branch `rename-heruso` changes the customer-facing name only. On purpose, these did NOT change:
repo/folder names, Vercel and Supabase projects, env var names, database tables, `.env`,
the `src/components/inboxai/` folder, the `inboxai-mcp` ID, the `inboxai.dashboardUrl`
browser storage key (renaming it would make customers lose their saved dashboard link),
the PDF file name `public/inboxai-setup-guide.pdf` (so links already sent keep working),
and every link to `inboxaidfw.com`. (The support email was later changed to `herusoaidfw@gmail.com`.)

## Redirecting the old domain once the new one is bought

Do NOT just delete inboxaidfw.com. Already-installed customer scripts call
`https://www.inboxaidfw.com/api/public/license` once a day. A redirect may turn that call
into a failure, and then the scripts "fail open" (keep running), so nothing breaks right away,
but the subscription check stops working.

Steps:
1. Buy the new domain and add it to the same Vercel project (Vercel → Project → Settings → Domains).
2. Make the new domain the main one. For the old domains (`inboxaidfw.com`, `www.inboxaidfw.com`),
   choose "Redirect to" the new domain with a 308 (permanent) redirect in that same Domains screen.
   That is where the redirect goes. No code change is needed for the redirect itself.
3. Exception: keep `/api/public/*` on the old domain answering directly (no redirect), so old
   scripts' license checks and the Stripe webhook still work. Easiest way: instead of a domain-level
   redirect, add a `redirects` rule in `vercel.json` that redirects everything on host
   `inboxaidfw.com` / `www.inboxaidfw.com` except paths starting with `/api/`.
4. Then update in code: `LICENSE.url` in `src/lib/generateScript.ts`, the site URLs in
   `src/routes/privacy.tsx`, `terms.tsx`, `docs/setup-guide.html` (rebuild the PDF),
   `.github/scripts/health-check.mjs`, and the Stripe webhook URL in the Stripe dashboard.
5. Update Google sign-in: add the new domain to Supabase Auth → URL Configuration (Site URL +
   redirect URLs) and to the Google OAuth client's authorized domains.
6. Keep the old domain renewed for at least a year so old links and old scripts keep working.
