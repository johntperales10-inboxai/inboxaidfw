// Read-only uptime check for herusoai.com (and the old inboxaidfw.com API). Runs on GitHub Actions; a failed run
// makes GitHub email the repo owner. Never creates checkouts, purchases or charges.
// Checks go through the old address for now: it serves the same site, and once the
// redirect in src/lib/domain-redirect.ts is on, fetch follows it to www.herusoai.com.
// (Until herusoai.com's DNS reaches every network, GitHub's runners might still get
// Squarespace's old address and send a false "site down" email.)
const SITE = "https://www.inboxaidfw.com";
// Old domain: scripts installed before the rename call its license API, and older
// Stripe webhooks may point at it, so /api/ there must answer directly (no redirect).
const OLD_SITE = "https://www.inboxaidfw.com";
const failures = [];
const check = (name, pass, info = "") => {
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}  ${info}`);
  if (!pass) failures.push(name);
};

async function get(url, init) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const t0 = Date.now();
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(20000) });
      return { res, ms: Date.now() - t0 };
    } catch (e) {
      if (attempt === 3) throw e;
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
}

for (const path of ["/", "/thanks", "/signin", "/dashboard", "/premium", "/privacy", "/terms", "/inboxai-setup-guide.pdf"]) {
  try {
    const { res, ms } = await get(SITE + path);
    check(`page ${path}`, res.status === 200 && ms < 10000, `${res.status} in ${ms}ms`);
  } catch (e) {
    check(`page ${path}`, false, e.message);
  }
}

try {
  const html = await (await get(SITE + "/")).res.text();
  check("home shows $4.99 and $9.99", html.includes("$4.99") && html.includes("$9.99"));
} catch (e) {
  check("home content", false, e.message);
}

// License endpoint: a made-up key must get 403 (503 means LICENSE_SECRET is missing).
try {
  const { res } = await get(`${SITE}/api/public/license`, {
    method: "POST",
    body: JSON.stringify({ email: "health-check@example.com", key: "not-a-real-key" }),
    headers: { "content-type": "application/json" },
  });
  check("license rejects bad key", res.status === 403, `${res.status}`);
} catch (e) {
  check("license", false, e.message);
}

// Webhooks should be up and reject unsigned requests (a 404 or 5xx means broken).
for (const hook of ["stripe-webhook", "gumroad-webhook"]) {
  try {
    const { res } = await get(`${SITE}/api/public/${hook}`, {
      method: "POST",
      body: "{}",
      headers: { "content-type": "application/json" },
    });
    check(`${hook} rejects unsigned`, res.status >= 400 && res.status < 500 && res.status !== 404, `${res.status}`);
  } catch (e) {
    check(hook, false, e.message);
  }
}

for (const [name, path, body] of [
  ["old-domain license still answers", "/api/public/license", JSON.stringify({ email: "health-check@example.com", key: "not-a-real-key" })],
  ["old-domain stripe-webhook still answers", "/api/public/stripe-webhook", "{}"],
]) {
  try {
    const { res } = await get(OLD_SITE + path, { method: "POST", body, headers: { "content-type": "application/json" }, redirect: "manual" });
    check(name, res.status >= 400 && res.status < 500 && res.status !== 404, `${res.status}`);
  } catch (e) {
    check(name, false, e.message);
  }
}

if (failures.length) {
  console.log(`\n${failures.length} check(s) failed: ${failures.join(", ")}`);
  process.exit(1);
}
console.log("\nAll checks passed.");
