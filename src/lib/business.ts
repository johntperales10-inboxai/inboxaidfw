// Business details shown in the footer, the legal pages and /contact.
// Leave a value as null until it's confirmed: the page then shows a yellow
// [[PLACEHOLDER]] so nothing made up ever reaches customers.
export const BUSINESS = {
  brand: "Heruso AI",
  // The person or company that legally runs Heruso AI (for example a parent, or an LLC they set up)
  legalName: null as string | null,
  // Only needed if a lawyer says so. Use a PO box or virtual mailbox, never a home address.
  mailingAddress: null as string | null,
  city: "Keller, Texas",
  email: "herusoaidfw@gmail.com",
  site: "www.herusoai.com",
  minimumAge: 18,
};

// Version of the Terms, Privacy Policy and Refund Policy a buyer agrees to at checkout.
// Change it whenever one of those pages changes in a way that matters.
export const TERMS_VERSION = "2026-12-20";
export const LEGAL_UPDATED = "December 20, 2026";
