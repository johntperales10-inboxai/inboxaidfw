// <!-- DRAFT: needs lawyer review before launch -->
import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, LegalName, CONTACT_EMAIL } from "@/components/inboxai/LegalPage";
import { BUSINESS, LEGAL_UPDATED } from "@/lib/business";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Heruso AI" },
      { name: "description", content: "How Heruso AI handles your data." },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated={LEGAL_UPDATED}>
      {/* DRAFT: needs lawyer review before launch */}
      <section>
        <p>
          Heruso AI (formerly InboxAI; “we”, “us”) is a Gmail automation product operated by <LegalName /> from{" "}
          {BUSINESS.city}, USA. This policy explains what information we collect when you use {BUSINESS.site} and the
          Heruso AI Gmail agent, why, how long we keep it, who we share it with, and the choices you have.
        </p>
      </section>

      <section>
        <h2>The short version</h2>
        <ul>
          <li>The Heruso AI Gmail agent runs inside <strong>your own Google account</strong>. Our servers never receive the emails it reads.</li>
          <li>
            To sort your email, the agent sends each email’s sender, subject and a short preview to{" "}
            <strong>Google’s Gemini AI</strong>, using a Gemini API key that you create. How Google may use that
            content depends on your key (see “Google Gemini” below).
          </li>
          <li>We store only what we need to run the service: your sign-in details, your subscription record, and any review you post.</li>
          <li>We do not sell your data, share it for advertising, or use it to train AI models. We don’t use analytics or advertising cookies.</li>
        </ul>
      </section>

      <section>
        <h2>Information we collect</h2>
        <ul>
          <li>
            <strong>Google sign-in:</strong> your name, email address and profile picture from Google, so we can find
            your subscription and keep you signed in. Our sign-in provider also records sign-in events, including your
            IP address, for security.
          </li>
          <li>
            <strong>Subscription records:</strong> when you subscribe, our payment provider Stripe (or Gumroad, for
            purchases made before November 2026) sends us your email address, order and subscription IDs, the plan,
            the amount and currency. We never see or store your card number.
          </li>
          <li>
            <strong>Reviews:</strong> if you post a review, we store the first name, star rating and text you enter,
            which are shown publicly, and your email address, which is not shown. We use it to confirm that only
            subscribers post reviews and to limit reviews to one per person.
          </li>
          <li>
            <strong>Setup form:</strong> the trusted senders, settings and Gemini API key you enter in the setup wizard
            are used in your browser to build your script. They are not sent to or stored on our servers.
          </li>
          <li>
            <strong>AI assistant connector:</strong> if you connect Heruso AI to an AI assistant and ask it to build
            your script, the settings it sends (which can include your Gemini key) pass through our server to build
            the script. We don’t store them.
          </li>
          <li>
            <strong>Subscription check:</strong> once a day your script sends us your subscription email and license
            key (never any email content) so we can tell it whether your subscription is active.
          </li>
          <li>
            <strong>Emails you send us:</strong> if you write to {CONTACT_EMAIL}, we keep the conversation so we can
            help you.
          </li>
          <li>
            <strong>Technical logs:</strong> like any website, our hosting provider records requests (such as IP
            address, browser type and the page requested) to run and secure the site. These logs are kept for a short
            time.
          </li>
        </ul>
      </section>

      <section>
        <h2>The Heruso AI Gmail agent (Basic)</h2>
        <p>
          The agent is a Google Apps Script that you install in your own Google account. It reads, stars, labels,
          moves to trash and unsubscribes from your email using your Google account’s own permissions. It stores what
          it learns (your rules and remembered senders) in your own script project. Heruso AI does not receive your
          emails or this data. You can stop the agent at any time by running <code>stopAgent</code>, or remove its
          access at myaccount.google.com/permissions.
        </p>
      </section>

      <section>
        <h2>The Priority Dashboard (Premium)</h2>
        <p>
          The Premium Priority Inbox is part of your Gmail agent script and runs as a private web app inside your own
          Google account (only you can open it). To score how important each unread email is, it sends the sender,
          subject and a short preview to Google’s Gemini AI using your own key. Heruso AI does not receive or store
          your emails or the scores. Our website only remembers your dashboard’s web address in your browser so you
          can open it in one click.
        </p>
      </section>

      <section>
        <h2>Google Gemini and AI training</h2>
        <p>
          Heruso AI does not train AI models on your data. But the agent sends email excerpts to Google using{" "}
          <strong>your</strong> Gemini key, so Google’s own terms decide what happens to them:
        </p>
        <ul>
          <li>
            <strong>Free (unpaid) Gemini keys:</strong> Google’s terms say Google uses the content to provide,
            improve and develop its products, and that human reviewers may read it. Google advises not to send
            sensitive, confidential or personal information on the free tier.
          </li>
          <li>
            <strong>Keys with billing turned on:</strong> Google’s terms say it doesn’t use your prompts or responses
            to improve its products, and keeps them only for a limited time to detect abuse.
          </li>
        </ul>
        <p>
          For the most privacy, turn on billing for the Google Cloud project your key belongs to. If you are in the
          European Economic Area, Switzerland or the United Kingdom, please use a key with billing turned on. Read{" "}
          <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noopener noreferrer">
            Google’s Gemini API terms
          </a>{" "}
          for the details.
        </p>
        <p>
          Heruso AI’s use and transfer of information received from Google APIs adheres to the{" "}
          <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">
            Google API Services User Data Policy
          </a>
          , including the Limited Use requirements.
        </p>
      </section>

      <section>
        <h2>How we use information</h2>
        <ul>
          <li>To verify your subscription and give you access to the setup wizard and dashboard (to perform our contract with you)</li>
          <li>To keep the service working and secure, and to fix problems (our legitimate interest in running a safe service)</li>
          <li>To show reviews you choose to post (your consent, which you can withdraw by asking us to delete your review)</li>
          <li>To reply when you contact us, and to meet legal, tax and accounting duties</li>
        </ul>
        <p>We don’t send marketing emails. If we ever do, we will ask you first and every email will have an unsubscribe link.</p>
      </section>

      <section>
        <h2>Who we share it with</h2>
        <p>We share information only with the service providers that run Heruso AI, and only what each one needs:</p>
        <ul>
          <li><strong>Supabase</strong>: database and sign-in</li>
          <li><strong>Vercel</strong>: website hosting</li>
          <li><strong>Stripe</strong>: subscriptions and payments (and <strong>Gumroad</strong> for older purchases)</li>
          <li><strong>Google</strong>: Google sign-in, Gmail and Apps Script (in your own account), Gemini AI (with your own key), and our support email</li>
        </ul>
        <p>
          We may also disclose information if the law requires it, to protect our rights or users’ safety, or as part
          of a sale or transfer of the business (you would be told first). We don’t sell personal data and we don’t
          share it for targeted advertising.
        </p>
      </section>

      <section>
        <h2>How long we keep it</h2>
        <ul>
          <li><strong>Subscription record:</strong> deleted automatically when your subscription ends. Stripe keeps its own payment records as the law requires.</li>
          <li><strong>Sign-in account:</strong> until you ask us to delete it.</li>
          <li><strong>Reviews:</strong> until you ask us to delete them, or we remove them.</li>
          <li><strong>Support emails:</strong> for as long as needed to help you and keep our records.</li>
          <li><strong>Technical logs:</strong> a short time, set by our hosting and database providers.</li>
        </ul>
      </section>

      <section>
        <h2>Your rights and choices</h2>
        <p>
          You can ask us to tell you what personal data we have about you, to give you a copy, to correct it, or to
          delete it. Email {CONTACT_EMAIL} from the address you use with Heruso AI. We will answer within 45 days and
          we won’t charge you or treat you differently for asking. If we turn down your request, you can appeal by
          replying to our answer with the word “Appeal”, and we will tell you the result within 60 days.
        </p>
        <p>
          We don’t sell personal data, use it for targeted advertising, or use it to make decisions about you that
          have legal or similar effects, so there is nothing to opt out of. You can also stop the agent and remove
          its access at any time from your Google account.
        </p>

        <h3>Texas residents</h3>
        <p>
          The Texas Data Privacy and Security Act gives you the rights above: to confirm and access, correct, delete
          and get a copy of your personal data, to opt out of its sale, targeted advertising and profiling (which we
          don’t do), and to appeal our decision. If we deny your appeal, you can contact the Texas Attorney General at
          texasattorneygeneral.gov. We don’t sell sensitive data.
        </p>

        <h3>California residents</h3>
        <p>
          In the last 12 months we collected identifiers (name, email address, IP address), commercial information
          (your subscription) and internet activity (technical logs), for the purposes and from the sources described
          above, and shared them only with the service providers listed. We don’t sell or share personal information
          as California law defines those words, and we don’t use sensitive personal information. You have the right
          to know, delete and correct your personal information, and not to be discriminated against for using your
          rights. You can use an authorized agent; we may ask to confirm your identity.
        </p>

        <h3>European Economic Area, United Kingdom and Switzerland</h3>
        <p>
          <LegalName /> is the controller of your personal data. Our legal bases are listed under “How we use
          information”. You also have the right to object to or restrict our use of your data, to withdraw consent at
          any time, and to complain to your local data protection authority. Our service providers are based in the
          United States, so your data is transferred there, protected by the providers’ contractual safeguards (such
          as Standard Contractual Clauses).
        </p>
      </section>

      <section>
        <h2>Security</h2>
        <p>
          Our database only lets you see your own subscription, payment details are handled by Stripe, and the
          connections to our site are encrypted. No system is perfectly secure; if a breach affects your data, we
          will tell you as the law requires.
        </p>
      </section>

      <section>
        <h2>Children</h2>
        <p>
          Heruso AI is only for people {BUSINESS.minimumAge} and older. We don’t knowingly collect information from
          anyone younger. If you think someone under {BUSINESS.minimumAge} has given us information, email{" "}
          {CONTACT_EMAIL} and we will delete it.
        </p>
      </section>

      <section>
        <h2>Cookies</h2>
        <p>
          We use only the browser storage the site needs to work, such as keeping you signed in. See our{" "}
          <Link to="/cookies">Cookie Policy</Link> for the full list.
        </p>
      </section>

      <section>
        <h2>Changes</h2>
        <p>
          If we change this policy, we will update the date at the top of this page. If a change matters, we will
          also email subscribers before it takes effect.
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
