// <!-- DRAFT: needs lawyer review before launch -->
import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, Ph, CONTACT_EMAIL } from "@/components/inboxai/LegalPage";
import { LEGAL_UPDATED } from "@/lib/business";
import { MANAGE_SUBSCRIPTION_HREF } from "@/lib/features";

export const Route = createFileRoute("/refunds")({
  head: () => ({
    meta: [
      { title: "Refund Policy — Heruso AI" },
      { name: "description", content: "How canceling and refunds work for Heruso AI subscriptions." },
    ],
  }),
  component: RefundsPage,
});

function RefundsPage() {
  return (
    <LegalPage title="Refund Policy" updated={LEGAL_UPDATED}>
      {/* DRAFT: needs lawyer review before launch. The refund window is a suggestion the owner must confirm. */}
      <section>
        <h2>How billing works</h2>
        <ul>
          <li>Heruso AI Basic is $4.99 a month and Premium is $9.99 a month, plus any tax, billed through Stripe.</li>
          <li>Your plan renews automatically every month at its current price until you cancel.</li>
          <li>
            If a discount code gives you a free or cheaper period, the plan renews at its normal price when that period
            ends unless you cancel before then.
          </li>
        </ul>
      </section>

      <section>
        <h2>Canceling</h2>
        <p>
          You can cancel anytime, online, in a few clicks: open <a href={MANAGE_SUBSCRIPTION_HREF}>Manage subscription</a>{" "}
          (also at the bottom of every page) and sign in with your checkout email. You can also email {CONTACT_EMAIL}.
          Canceling stops all future charges. You keep access until the end of the month you already paid for, and
          then your agent pauses on its own.
        </p>
      </section>

      <section>
        <h2>Refunds</h2>
        <ul>
          <li>
            <strong>First payment:</strong> if Heruso AI isn’t right for you, email us within <Ph>REFUND WINDOW: 7 days</Ph>{" "}
            of your first payment for a full refund. We also cancel the subscription.
          </li>
          <li>
            <strong>Later monthly payments:</strong> not refunded, but you can cancel anytime to stop the next one.
            We don’t give partial refunds for the rest of a month.
          </li>
          <li>
            <strong>Charged twice or by mistake</strong> (for example, subscribed to Basic and Premium at the same
            time): email us and we will refund the extra charge.
          </li>
          <li>
            <strong>If we can’t provide the service</strong> (for example, Heruso AI stops working for a long time
            and we can’t fix it), we will refund the time you couldn’t use.
          </li>
          <li>
            <strong>One-time purchases made before November 2026:</strong> <Ph>OLD ONE-TIME PURCHASE REFUND RULE</Ph>
          </li>
        </ul>
        <p>
          Nothing in this policy limits any refund rights the law gives you where you live.
        </p>
      </section>

      <section>
        <h2>How to ask for a refund</h2>
        <p>
          Email {CONTACT_EMAIL} from the email you used at checkout, or include it in your message, and tell us what
          happened. Approved refunds go back to the original card through Stripe and usually show up in 5 to 10
          business days, depending on your bank.
        </p>
      </section>

      <section>
        <p>
          See also our <Link to="/terms">Terms of Service</Link>.
        </p>
      </section>
    </LegalPage>
  );
}
