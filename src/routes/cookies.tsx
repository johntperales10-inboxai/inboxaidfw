// <!-- DRAFT: needs lawyer review before launch -->
import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage } from "@/components/inboxai/LegalPage";
import { LEGAL_UPDATED } from "@/lib/business";

export const Route = createFileRoute("/cookies")({
  head: () => ({
    meta: [
      { title: "Cookie Policy — Heruso AI" },
      { name: "description", content: "The cookies and browser storage Heruso AI uses." },
    ],
  }),
  component: CookiesPage,
});

// Keep this list in sync with the code: search for localStorage, sessionStorage and document.cookie.
const items = [
  {
    name: "sb-…-auth-token",
    type: "Local storage",
    purpose: "Keeps you signed in after Google sign-in. A short-lived “-code-verifier” entry may be added while you sign in.",
    duration: "Until you sign out (sign-in refreshes about every hour)",
    essential: "Yes",
  },
  {
    name: "heruso-theme",
    type: "Local storage",
    purpose: "Remembers whether you picked light or dark mode.",
    duration: "Until you clear it",
    essential: "Yes, only set when you use the switch",
  },
  {
    name: "inboxai.dashboardUrl",
    type: "Local storage",
    purpose: "Premium only: remembers your Priority Inbox address so you can open it in one click.",
    duration: "Until you clear it",
    essential: "Yes, only set when you save it",
  },
];

function CookiesPage() {
  return (
    <LegalPage title="Cookie Policy" updated={LEGAL_UPDATED}>
      {/* DRAFT: needs lawyer review before launch */}
      <section>
        <p>
          <strong>We don’t use advertising, analytics or tracking cookies</strong>, and no third-party tracking
          scripts run on our site. That’s why we don’t show a cookie banner: there is nothing optional to accept or
          reject. If that ever changes, we will ask for your consent first and update this page.
        </p>
      </section>

      <section>
        <h2>What our site stores in your browser</h2>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>Purpose</th>
                <th>How long</th>
                <th>Essential</th>
              </tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.name}>
                  <td className="font-mono text-xs">{i.name}</td>
                  <td>{i.type}</td>
                  <td>{i.purpose}</td>
                  <td>{i.duration}</td>
                  <td>{i.essential}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Our site’s fonts are hosted on our own server, so loading a page doesn’t contact Google Fonts or any other
          outside service.
        </p>
      </section>

      <section>
        <h2>Other sites we send you to</h2>
        <p>
          Google sign-in, Stripe checkout and the Stripe billing page are run by Google and Stripe on their own sites.
          They set their own cookies, mainly for security and fraud prevention, under their own policies.
        </p>
      </section>

      <section>
        <h2>Your choices</h2>
        <p>
          You can clear this storage at any time in your browser’s settings (site data for {"herusoai.com"}). If you
          clear the sign-in entry you will simply need to sign in again. See our{" "}
          <Link to="/privacy">Privacy Policy</Link> for more.
        </p>
      </section>
    </LegalPage>
  );
}
