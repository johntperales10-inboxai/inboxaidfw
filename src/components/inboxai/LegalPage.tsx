import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { BUSINESS } from "@/lib/business";

export const CONTACT_EMAIL = BUSINESS.email;

// A fact we don't know yet. Shows as a yellow [[NAME]] so it can't go unnoticed.
export function Ph({ children }: { children: ReactNode }) {
  return (
    <mark className="rounded bg-yellow-300 px-1 font-mono text-[0.85em] text-black">[[{children}]]</mark>
  );
}

// The legal operator's name, or a placeholder until it's filled in src/lib/business.ts
export function LegalName() {
  return BUSINESS.legalName ? <>{BUSINESS.legalName}</> : <Ph>COMPANY LEGAL NAME</Ph>;
}

// Shared layout for the legal pages (Google's OAuth consent screen links to /privacy and /terms).
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <main className="min-h-screen bg-background text-foreground px-6 py-20">
      <article className="max-w-3xl mx-auto">
        <Link to="/" className="text-xs text-muted-foreground underline underline-offset-4 hover:text-primary">
          ← Back to Heruso AI
        </Link>
        <h1 className="mt-6 text-4xl font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated {updated}</p>
        <div className="mt-10 space-y-8 text-[15px] leading-relaxed text-foreground/90 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground [&_h2]:mb-3 [&_h3]:font-semibold [&_h3]:text-foreground [&_h3]:mt-4 [&_h3]:mb-1 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1.5 [&_p+p]:mt-3 [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_table]:w-full [&_table]:text-sm [&_th]:text-left [&_th]:font-semibold [&_th]:border-b [&_th]:border-border [&_th]:py-2 [&_th]:pr-3 [&_td]:align-top [&_td]:border-b [&_td]:border-border [&_td]:py-2 [&_td]:pr-3">
          {children}
        </div>
        <p className="mt-16 text-sm text-muted-foreground">
          Questions? Email <a className="text-primary underline underline-offset-4" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
      </article>
    </main>
  );
}
