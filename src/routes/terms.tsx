// <!-- DRAFT: needs lawyer review before launch -->
import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, LegalName, CONTACT_EMAIL } from "@/components/inboxai/LegalPage";
import { BUSINESS, LEGAL_UPDATED } from "@/lib/business";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — Heruso AI" },
      { name: "description", content: "The terms for using Heruso AI." },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated={LEGAL_UPDATED}>
      {/* DRAFT: needs lawyer review before launch */}
      <section>
        <p>
          These terms are an agreement between you and <LegalName /> (“Heruso AI”, “we”, “us”), the operator of{" "}
          {BUSINESS.site} and the Heruso AI Gmail agent (formerly InboxAI). By subscribing to or using Heruso AI you
          agree to them, to our <Link to="/privacy">Privacy Policy</Link> and to our{" "}
          <Link to="/refunds">Refund Policy</Link>. If you don’t agree, please don’t use Heruso AI.
        </p>
      </section>

      <section>
        <h2>Who can use Heruso AI</h2>
        <p>
          You must be at least {BUSINESS.minimumAge} years old and able to make a binding contract. Heruso AI relies
          on Google’s Gemini API, whose terms also require users to be 18 or older. Don’t use Heruso AI if you are
          younger.
        </p>
      </section>

      <section>
        <h2>Your account</h2>
        <ul>
          <li>You sign in with a Google account. Keep it secure; you’re responsible for what happens under it.</li>
          <li>A subscription is for one person and the Gmail account(s) they own. Don’t share it or your script.</li>
          <li>Give us an email address you can receive mail at, since that’s how your subscription is found.</li>
        </ul>
      </section>

      <section>
        <h2>What you get</h2>
        <p>
          A subscription gives you a personal, non-transferable, revocable license to use Heruso AI for your own
          Gmail account(s): the setup wizard, your generated Gmail agent script, and, for Premium, the Priority
          Dashboard. Your script checks once a day that your subscription is active, and it pauses if the
          subscription ends. We may improve or change features over time.
        </p>
      </section>

      <section>
        <h2>Subscriptions and automatic renewal</h2>
        <ul>
          <li>
            Plans are billed monthly through Stripe: Basic $4.99 a month and Premium $9.99 a month, plus any tax.
          </li>
          <li>
            <strong>Your plan renews automatically every month at its current price until you cancel.</strong> Stripe
            charges the card you gave at checkout on the same day each month.
          </li>
          <li>
            If a discount code gives you a free or cheaper period, the plan renews at its normal price when that period
            ends unless you cancel first.
          </li>
          <li>
            You can cancel anytime online from the Manage subscription link at the bottom of our site, or by emailing{" "}
            {CONTACT_EMAIL}. Canceling stops future charges; you keep access until the end of the month you already
            paid for.
          </li>
          <li>If we ever change a price, we will email you at least 30 days before your next charge at the new price.</li>
          <li>Refunds are covered by our <Link to="/refunds">Refund Policy</Link>.</li>
          <li>Earlier one-time purchases (before November 2026) keep their access.</li>
        </ul>
      </section>

      <section>
        <h2>How the agent behaves, and AI mistakes</h2>
        <p>
          Heruso AI uses AI to decide what to do with emails, and <strong>AI can be wrong</strong>. It may star,
          trash or unsubscribe from something you wanted, or miss something you didn’t. The agent moves emails to
          Gmail’s trash rather than deleting them permanently (Gmail keeps trash for 30 days), and it emails you
          about some emails it isn’t sure about. Please check your trash and starred emails from time to time,
          especially at first. You can stop the agent at any time by running <code>stopAgent</code> or removing its
          access at myaccount.google.com/permissions.
        </p>
        <p>
          Heruso AI’s decisions, scores and summaries are automated suggestions, not professional, legal, financial,
          medical or other advice. Don’t rely on it as your only way to catch important or time-sensitive email.
        </p>
      </section>

      <section>
        <h2>Google and your Gemini key</h2>
        <ul>
          <li>
            You create and provide your own Google Gemini API key, and you accept Google’s terms for it, including{" "}
            <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noopener noreferrer">
              the Gemini API terms
            </a>
            . You’re responsible for any charges from Google.
          </li>
          <li>
            On Google’s free tier, Google may use the email excerpts the agent sends to improve its products, and human
            reviewers may read them. See our <Link to="/privacy">Privacy Policy</Link>. If you are in the European
            Economic Area, Switzerland or the United Kingdom, use a key with billing turned on.
          </li>
          <li>
            Heruso AI is not affiliated with or endorsed by Google. Google, Gmail and Gemini are trademarks of Google
            LLC. If Google changes or stops its services, parts of Heruso AI may stop working.
          </li>
        </ul>
      </section>

      <section>
        <h2>Acceptable use</h2>
        <p>Don’t use Heruso AI to:</p>
        <ul>
          <li>break any law, or access an email account you don’t own or aren’t allowed to manage;</li>
          <li>send spam or harass anyone;</li>
          <li>resell, share, publish or redistribute Heruso AI or your generated script;</li>
          <li>get around the subscription check, or attack, overload or probe our site or systems;</li>
          <li>post reviews that are fake, misleading, or written in exchange for something without saying so.</li>
        </ul>
      </section>

      <section>
        <h2>Your content and ours</h2>
        <p>
          Your emails, settings, rules and the agent’s results are yours; we claim no ownership of them. If you post a
          review, you allow us to show it on our site and in our marketing, with your first name, until you ask us to
          remove it. Heruso AI’s software, design, name and logo belong to us; apart from the license above, these
          terms don’t give you any rights to them.
        </p>
      </section>

      <section>
        <h2>Ending your use</h2>
        <p>
          You can stop using Heruso AI and cancel at any time. We may suspend or end your access if you break these
          terms or use Heruso AI in a way that could harm others or us; if we end it without a good reason, we will
          refund any unused paid time. When access ends, your agent pauses.
        </p>
      </section>

      <section>
        <h2>No warranty</h2>
        <p>
          Heruso AI is provided “as is” and “as available.” We work hard to keep it reliable, but to the extent the
          law allows we don’t promise it will be error-free or uninterrupted, or that it will catch or correctly handle
          every email.
        </p>
      </section>

      <section>
        <h2>Limitation of liability</h2>
        <p>
          To the extent the law allows, Heruso AI is not liable for indirect, incidental or consequential losses,
          including missed, mislabeled or trashed emails, and our total liability for any claim is limited to the
          amount you paid us in the 12 months before the claim. Some places don’t allow these limits, so they may not
          all apply to you.
        </p>
      </section>

      <section>
        <h2>Disputes and governing law</h2>
        <p>
          If you have a problem, email {CONTACT_EMAIL} first and we will try to fix it. These terms are governed by
          the laws of the State of Texas, USA, and any court case will be heard in the state or federal courts in
          Tarrant County, Texas, unless the law where you live gives you the right to bring it there.
        </p>
      </section>

      <section>
        <h2>Changes to these terms</h2>
        <p>
          We may update these terms. The date at the top shows the latest version. If a change matters, we will email
          subscribers at least 14 days before it takes effect; if you keep using Heruso AI after that, the new terms
          apply. If you don’t agree, you can cancel before then.
        </p>
      </section>

      <section>
        <h2>Contact</h2>
        <p>
          <LegalName />, {BUSINESS.city}, USA · {CONTACT_EMAIL} · <Link to="/contact">Contact page</Link>
        </p>
      </section>
    </LegalPage>
  );
}
