import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, LegalName, Ph, CONTACT_EMAIL } from "@/components/inboxai/LegalPage";
import { BUSINESS, LEGAL_UPDATED } from "@/lib/business";
import { MANAGE_SUBSCRIPTION_HREF } from "@/lib/features";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Heruso AI" },
      { name: "description", content: "How to reach Heruso AI." },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  return (
    <LegalPage title="Contact" updated={LEGAL_UPDATED}>
      <section>
        <ul>
          <li><strong>Email:</strong> <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></li>
          <li><strong>Business:</strong> {BUSINESS.brand}, operated by <LegalName /></li>
          <li><strong>Location:</strong> {BUSINESS.city}, USA</li>
          <li><strong>Mailing address:</strong> {BUSINESS.mailingAddress ?? <Ph>MAILING ADDRESS, IF A LAWYER SAYS IT'S NEEDED</Ph>}</li>
        </ul>
      </section>
      <section>
        <h2>Quick links</h2>
        <ul>
          <li><a href={MANAGE_SUBSCRIPTION_HREF}>Cancel or change your plan</a></li>
          <li><Link to="/refunds">Ask for a refund</Link></li>
          <li><Link to="/privacy">See, correct or delete your data</Link></li>
        </ul>
        <p>When you write, please include the email you subscribed with.</p>
      </section>
    </LegalPage>
  );
}
