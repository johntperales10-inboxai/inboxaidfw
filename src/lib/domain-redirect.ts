// Brand move: InboxAI (inboxaidfw.com) is now Heruso AI (www.herusoai.com).
// Page visits to the old domain, and to the bare herusoai.com, go to www.herusoai.com.
// The old domain's /api/ paths are NOT redirected: scripts installed before the rename
// call /api/public/license there every day, and older Stripe webhooks may post there.
export const CANONICAL_ORIGIN = "https://www.herusoai.com";
const OLD_HOSTS = new Set(["inboxaidfw.com", "www.inboxaidfw.com"]);

export function domainRedirect(request: Request): Response | null {
  const url = new URL(request.url);
  const host = url.hostname.toLowerCase();
  const isOld = OLD_HOSTS.has(host);
  if (!isOld && host !== "herusoai.com") return null;
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  if (isOld && url.pathname.startsWith("/api/")) return null;
  return new Response(null, {
    status: 308,
    headers: { location: CANONICAL_ORIGIN + url.pathname + url.search },
  });
}
