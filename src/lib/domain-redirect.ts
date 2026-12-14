// Brand move: InboxAI (inboxaidfw.com) is now Heruso AI (www.herusoai.com).
// - Bare herusoai.com page visits go to www.herusoai.com.
// - The old domain is NOT redirected: it serves the site with a blocking "we have moved"
//   notice on top (RelocatedNotice.tsx, owner's request 2026-12-13).
// - The old domain's /api/ must keep answering: scripts installed before the rename call
//   /api/public/license there every day, and older Stripe webhooks may post there.
export const CANONICAL_ORIGIN = "https://www.herusoai.com";
export const REDIRECTS_ON = true;
export const OLD_HOSTS = new Set(["inboxaidfw.com", "www.inboxaidfw.com"]);

export function isOldHost(hostname: string): boolean {
  return OLD_HOSTS.has(hostname.toLowerCase());
}

export function domainRedirect(request: Request, enabled = REDIRECTS_ON): Response | null {
  if (!enabled) return null;
  const url = new URL(request.url);
  if (url.hostname.toLowerCase() !== "herusoai.com") return null;
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  return new Response(null, {
    status: 308,
    headers: { location: CANONICAL_ORIGIN + url.pathname + url.search },
  });
}
