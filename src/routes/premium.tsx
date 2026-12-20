import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { Check } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useCheckout } from "@/lib/useCheckout";
import { MANAGE_SUBSCRIPTION_HREF, PREMIUM_ON_SALE } from "@/lib/features";



const basic = [
  "Stars emails from trusted senders",
  "Deletes spam automatically",
  "Unsubscribes from dead newsletters",
  "Email alerts when agent needs input",
  "Runs every hour in the background",
];

const premium = [
  "Everything in Basic",
  "Priority Dashboard with AI scores",
  "Private by design: the dashboard runs inside your own Google account, so Heruso AI never receives your email (short previews go to Google's Gemini AI for scoring)",
  "Dynamic importance scoring 0 to 100 for every email",
  "Emails organized into 6 intelligent sections",
  "Explainable AI — see exactly why each email was scored",
  "Real person detection, so emails from people stand out",
  "Deadline detection — scores increase as deadlines approach",
  "Background agent runs automatically every hour",
  "$9.99 a month, cancel anytime",
];

const faqs = [
  {
    q: "What is the difference between Basic and Premium?",
    a: "Basic runs automatically in the background. Premium adds a visual dashboard so you can also see and control everything manually.",
  },
  { q: "Do I need Basic first?", a: "No. Premium includes everything Basic has plus the dashboard." },
  { q: "How does billing work?", a: "Premium is $9.99 a month and Basic is $4.99 a month. You can cancel anytime from the Manage subscription link, and your agent keeps working until the end of the month you paid for." },
];

export const Route = createFileRoute("/premium")({
  validateSearch: (search: Record<string, unknown>) => ({
    upgrade: typeof search["upgrade"] === "string" ? (search["upgrade"] as string) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Heruso AI Premium — Your inbox on full autopilot" },
      { name: "description", content: "Upgrade to Heruso AI Premium for the Priority Dashboard, AI importance scoring, deadline detection and real person detection. $9.99 a month, cancel anytime." },
      { property: "og:title", content: "Heruso AI Premium — Your inbox on full autopilot" },
      { property: "og:description", content: "The Priority Dashboard shows you exactly what matters, while the background agent handles the rest. $9.99 a month." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PremiumPage,
});

function PremiumPage() {
  const { upgrade } = useSearch({ from: "/premium" });
  const { discountCode, onCodeChange, appliedCode, codeError, applyCode, buy, busy, agreed, setAgreed, agreeError } =
    useCheckout("premium");
  const buyLabel = busy
    ? "Opening checkout…"
    : appliedCode
      ? "Continue to checkout with code →"
      : "Get Heruso AI Premium — $9.99/mo";

  return (
    <main className="min-h-screen bg-background text-foreground px-6 py-20">
      <div className="max-w-5xl mx-auto">
        {upgrade === "required" && (
          <div className="mb-10 px-5 py-4 rounded-2xl bg-primary/10 border border-primary/40 text-sm text-primary text-center">
            This feature is included in Heruso AI Premium. Upgrade to access your Priority Dashboard.
          </div>
        )}

        <div className="flex justify-center">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/40 bg-primary/10 text-xs text-primary">
            {PREMIUM_ON_SALE ? "New — Heruso AI Premium" : "Coming soon — Heruso AI Premium"}
          </span>
        </div>

        <h1 className="mt-8 text-center text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.05]">
          Your inbox on full autopilot
        </h1>
        <p className="mt-6 text-center text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          The background agent sorts your inbox every hour. The Priority Dashboard ranks your unread
          email by importance so you can see what to handle first.
        </p>

        {/* Comparison */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-3xl border border-border bg-card p-8">
            <h2 className="text-xl font-semibold">Basic</h2>
            <p className="mt-2 text-3xl font-bold">$4.99 <span className="text-sm font-normal text-muted-foreground">per month</span></p>
            <ul className="mt-8 space-y-3">
              {basic.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm">
                  <span className="mt-0.5 size-5 rounded-full bg-muted flex items-center justify-center shrink-0">
                    <Check className="size-3 text-muted-foreground" />
                  </span>
                  <span className="text-foreground/80 leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative">
            <div aria-hidden className="absolute -inset-px rounded-3xl bg-gradient-to-b from-primary/50 via-primary/15 to-transparent blur-xl opacity-70" />
            <div className="relative rounded-3xl border-2 border-primary/60 bg-card p-8 shadow-2xl shadow-primary/10">
              <h2 className="text-xl font-semibold text-primary">Premium</h2>
              <p className="mt-2 text-3xl font-bold">$9.99 <span className="text-sm font-normal text-muted-foreground">per month</span></p>
              <ul className="mt-8 space-y-3">
                {premium.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm">
                    <span className="mt-0.5 size-5 rounded-full bg-primary/15 flex items-center justify-center shrink-0">
                      <Check className="size-3 text-primary" />
                    </span>
                    <span className="text-foreground/90 leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* CTA */}
        {!PREMIUM_ON_SALE ? (
          <div className="mt-14 flex flex-col items-center text-center">
            <span className="inline-flex items-center justify-center px-8 py-4 rounded-xl border border-primary/50 bg-primary/10 text-primary font-semibold text-base">
              Premium is coming soon
            </span>
            <p className="mt-3 text-xs text-muted-foreground max-w-md">
              We're moving the Priority Dashboard into your own Google account so your email never leaves it.
              Want to hear when it's ready? Email herusoaidfw@gmail.com.
            </p>
          </div>
        ) : (
        <div className="mt-14 flex flex-col items-center">
          <label htmlFor="premium-agree" className="mb-5 flex max-w-md items-start gap-3 text-left text-sm text-foreground/90">
            <input
              id="premium-agree"
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-1 size-4 shrink-0 accent-primary"
              aria-describedby={agreeError ? "premium-agree-err" : undefined}
            />
            <span>
              I'm 18 or older and I agree to the{" "}
              <Link to="/terms" className="text-primary underline underline-offset-4">Terms of Service</Link>,{" "}
              <Link to="/privacy" className="text-primary underline underline-offset-4">Privacy Policy</Link> and{" "}
              <Link to="/refunds" className="text-primary underline underline-offset-4">Refund Policy</Link>. I understand
              my plan renews automatically every month at $9.99 until I cancel.
            </span>
          </label>
          {agreeError && (
            <p id="premium-agree-err" role="alert" className="mb-4 text-center text-xs text-red-400">
              {agreeError}
            </p>
          )}
          <button
            type="button"
            onClick={() => void buy()}
            disabled={!!busy}
            className="inline-flex items-center justify-center px-8 py-4 rounded-xl bg-primary text-primary-foreground font-semibold text-base hover:opacity-90 transition-all hover:scale-[1.02] shadow-lg shadow-primary/30 disabled:opacity-70"
          >
            {buyLabel}
          </button>
          <p className="mt-3 text-center text-xs text-muted-foreground max-w-md">
            Renews every month at $9.99 until you cancel. Cancel anytime. Includes everything in Basic plus the Priority Dashboard.
          </p>
          <p className="mt-2 text-center text-xs text-muted-foreground max-w-md">
            Already on Basic? Don't subscribe twice:{" "}
            <a href={MANAGE_SUBSCRIPTION_HREF} className="text-primary underline underline-offset-4">switch your plan</a>{" "}
            instead, so you aren't billed for both. Then build your new script on the setup page.
          </p>

          {/* Discount code */}
          <div className="mt-6 pt-5 border-t border-border/50 w-full max-w-sm">
            <label className="block text-xs text-muted-foreground mb-2">
              Have a discount code?
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={discountCode}
                onChange={(e) => onCodeChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyCode();
                  }
                }}
                placeholder="Enter your code here"
                aria-label="Discount code"
                className="flex-1 min-w-0 h-11 px-3 rounded-md bg-background border-2 border-border text-sm text-foreground focus:outline-none focus:border-primary placeholder:text-muted-foreground"
              />
              <button
                type="button"
                onClick={applyCode}
                className="h-11 px-4 rounded-md bg-primary text-primary-foreground text-sm font-semibold shadow-md shadow-primary/40 hover:opacity-90 transition-all"
              >
                Apply
              </button>
            </div>
            {appliedCode && (
              <p className="mt-3 text-xs text-green-400 text-center">
                ✓ Code {appliedCode} will be applied at checkout.
              </p>
            )}
            {codeError && (
              <p className="mt-3 text-xs text-red-400 text-center" role="alert">
                {codeError}
              </p>
            )}
          </div>
        </div>
        )}

        {/* FAQ */}
        <div className="mt-24 max-w-3xl mx-auto">
          <h2 className="text-center text-3xl font-bold tracking-tight">Common questions</h2>
          <Accordion type="single" collapsible className="mt-10 space-y-3">
            {faqs.map((f, i) => (
              <AccordionItem
                key={i}
                value={`p-${i}`}
                className="rounded-2xl bg-card border border-border px-5 data-[state=open]:border-primary/40"
              >
                <AccordionTrigger className="text-left text-base font-medium hover:no-underline py-5">
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-5">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        <div className="mt-20 text-center">
          <Link to="/" className="text-xs text-muted-foreground underline underline-offset-4 hover:text-primary">
            ← Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
