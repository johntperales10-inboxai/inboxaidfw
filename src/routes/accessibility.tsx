// <!-- DRAFT: needs lawyer review before launch -->
import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, CONTACT_EMAIL } from "@/components/inboxai/LegalPage";
import { LEGAL_UPDATED } from "@/lib/business";

export const Route = createFileRoute("/accessibility")({
  head: () => ({
    meta: [
      { title: "Accessibility — Heruso AI" },
      { name: "description", content: "Heruso AI's accessibility statement." },
    ],
  }),
  component: AccessibilityPage,
});

function AccessibilityPage() {
  return (
    <LegalPage title="Accessibility Statement" updated={LEGAL_UPDATED}>
      {/* DRAFT: needs lawyer review before launch */}
      <section>
        <p>
          We want everyone to be able to use Heruso AI. We aim to meet the Web Content Accessibility Guidelines (WCAG)
          2.1 at level AA, and we keep working on it.
        </p>
      </section>

      <section>
        <h2>What we’ve done</h2>
        <ul>
          <li>The whole site works with a keyboard, with a visible focus outline and a “Skip to content” link.</li>
          <li>Form fields have labels, and error messages are announced to screen readers and written out, not shown by color alone.</li>
          <li>Text and buttons meet contrast guidelines in both light and dark mode.</li>
          <li>The moving background stops if your device asks for reduced motion, and can be paused from the home page footer.</li>
          <li>Images that carry meaning have text descriptions; decorative ones are hidden from screen readers.</li>
        </ul>
      </section>

      <section>
        <h2>Known limits</h2>
        <ul>
          <li>Checkout and billing pages are run by Stripe, and sign-in by Google, so their accessibility is up to them.</li>
          <li>Setting up the agent happens in Google’s Apps Script editor, which we don’t control.</li>
          <li>The sample inbox picture on the home page is decorative and is hidden from screen readers.</li>
        </ul>
      </section>

      <section>
        <h2>Need help or found a problem?</h2>
        <p>
          Email {CONTACT_EMAIL}. Tell us the page and what went wrong, and we will help you another way, such as
          setting up your agent together by email.
        </p>
      </section>
    </LegalPage>
  );
}
