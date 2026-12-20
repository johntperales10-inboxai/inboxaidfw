import { Link } from "@tanstack/react-router";
import { BUSINESS } from "@/lib/business";
import { MANAGE_SUBSCRIPTION_HREF } from "@/lib/features";
import { LegalName } from "./LegalPage";

// Every legal page link in one place, so each page's footer shows the same set.
export function FooterLinks() {
  return (
    <>
      <a href={MANAGE_SUBSCRIPTION_HREF}>Manage subscription</a> · <Link to="/privacy">Privacy Policy</Link> ·{" "}
      <Link to="/terms">Terms of Service</Link> · <Link to="/refunds">Refund Policy</Link> ·{" "}
      <Link to="/cookies">Cookies</Link> · <Link to="/accessibility">Accessibility</Link> ·{" "}
      <Link to="/contact">Contact</Link>
    </>
  );
}

export function FooterFacts() {
  return (
    <>
      {BUSINESS.brand} · Gmail AI automation · {BUSINESS.city} · Operated by <LegalName />
      <br />
      Questions? <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>
      <br />
      <FooterLinks />
      <br />
      Not affiliated with or endorsed by Google. Google, Gmail and Gemini are trademarks of Google LLC.
      <br />
      Copyright © 2026 {BUSINESS.brand}. All rights reserved.
    </>
  );
}

// Footer for every page except the home page, which has its own styled copy of the same content.
export function SiteFooter() {
  return (
    <footer className="site-footer border-t border-border bg-background px-6 py-10 text-center text-xs leading-7 text-muted-foreground [&_a]:text-primary [&_a]:underline-offset-4 hover:[&_a]:underline">
      <p className="mx-auto max-w-3xl">
        <FooterFacts />
      </p>
    </footer>
  );
}
