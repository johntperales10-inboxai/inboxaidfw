import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Landing } from "@/components/inboxai/Landing";
import landingCss from "@/components/inboxai/landing.css?url";
import { StageForm } from "@/components/inboxai/StageForm";
import { StageScript } from "@/components/inboxai/StageScript";
import { generateScript, type AgentSettings, type License } from "@/lib/generateScript";
import { checkMyPurchase, checkMyPremium, getMyLicense } from "@/lib/purchases.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Heruso AI — Your Gmail inbox, managed by AI" },
      { name: "description", content: "A personal AI agent that lives inside your own Google account. Stars important emails, deletes spam, and unsubscribes you from forgotten newsletters." },
      { property: "og:title", content: "Heruso AI — Your Gmail inbox, managed by AI" },
      { property: "og:description", content: "A personal AI agent that lives inside your own Google account. Stars important emails, deletes spam, and unsubscribes you from forgotten newsletters." },
    ],
    links: [{ rel: "stylesheet", href: landingCss }],
  }),
  component: Index,
});

type PurchaseState = "unknown" | "checking" | "verified" | "missing" | "error";

function Index() {
  const [stage, setStage] = useState<1 | 2 | 3>(1);
  const [script, setScript] = useState("");
  // Kept here so going Back from the script page doesn't empty the form
  const [settings, setSettings] = useState<AgentSettings | null>(null);
  const [retry, setRetry] = useState(0);
  const [user, setUser] = useState<User | null>(null);
  const [purchase, setPurchase] = useState<PurchaseState>("unknown");
  const [hasAutoAdvanced, setHasAutoAdvanced] = useState(false);
  const navigate = useNavigate();
  const check = useServerFn(checkMyPurchase);
  const checkPremium = useServerFn(checkMyPremium);
  // Premium buyers get the Priority Inbox dashboard built into their script
  const [isPremium, setIsPremium] = useState(false);
  const fetchLicense = useServerFn(getMyLicense);
  // Lets the script check once a day that the subscription is still active
  const [license, setLicense] = useState<License | null>(null);

  useEffect(() => {
    // Supabase reports the same user again every time this tab regains focus. Keep the old
    // object then, or the purchase re-check would close the form and wipe what was typed.
    const update = (next: User | null) =>
      setUser((prev) => (prev && next && prev.id === next.id && prev.email === next.email ? prev : next));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => update(session?.user ?? null));
    supabase.auth.getSession().then(({ data }) => update(data.session?.user ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  // When signed in, verify purchase server-side.
  useEffect(() => {
    if (!user) { setPurchase("unknown"); return; }
    let cancelled = false;
    setPurchase("checking");
    // All three are needed for a correct script: a failed Premium check would otherwise
    // quietly build a Basic one
    Promise.all([check(), checkPremium(), fetchLicense()])
      .then(([p, prem, lic]) => {
        if (cancelled) return;
        setIsPremium(prem.isPremium);
        setLicense(lic);
        setPurchase(p.hasPurchase ? "verified" : "missing");
      })
      .catch((e) => {
        console.error("Subscription check failed", e);
        if (!cancelled) setPurchase("error");
      });
    return () => { cancelled = true; };
  }, [user, retry, check, checkPremium, fetchLicense]);

  // After OAuth redirect back, advance to stage 2 only if purchase is verified.
  useEffect(() => {
    if (user && purchase === "verified" && stage === 1 && !hasAutoAdvanced) {
      setHasAutoAdvanced(true);
      setStage(2);
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [user, purchase, stage, hasAutoAdvanced]);

  const handleBuild = (s: AgentSettings): string | void => {
    if (purchase !== "verified") {
      return "We could not find an active Heruso AI subscription. Please make sure you signed in with the Google account for the email you used at checkout. If you need help, email herusoaidfw@gmail.com";
    }
    setSettings(s);
    setScript(generateScript(s, { premium: isPremium, license }));
    setStage(3);
    window.scrollTo({ top: 0, behavior: "instant" });
  };


  const go = (s: 1 | 2 | 3) => {
    setStage(s);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setStage(1);
    setSettings(null);
    setScript("");
    setHasAutoAdvanced(false);
  };

  if (user && purchase === "error") {
    return (
      <main className="min-h-screen bg-background text-foreground flex items-center justify-center px-6 py-20">
        <div className="w-full max-w-lg rounded-3xl border border-border bg-card/80 backdrop-blur p-8 shadow-2xl text-center">
          <h1 className="text-2xl font-bold tracking-tight">We couldn't check your subscription</h1>
          <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
            This is a problem on our side or with your connection, not with your subscription. You don't need to
            subscribe again. If it keeps happening, email herusoaidfw@gmail.com.
          </p>
          <div className="mt-8 flex flex-col gap-3">
            <button
              onClick={() => setRetry((n) => n + 1)}
              className="w-full px-6 py-3 rounded-xl bg-primary text-primary-foreground font-medium text-sm"
            >
              Try again
            </button>
            <button onClick={() => void handleSignOut()} className="w-full px-6 py-3 rounded-xl border border-border text-sm">
              Sign out
            </button>
          </div>
        </div>
      </main>
    );
  }

  // Signed in but purchase not verified → block access to Stage 2/3.
  if (user && purchase === "missing") {
    return (
      <main className="min-h-screen bg-background text-foreground flex items-center justify-center px-6 py-20">
        <div className="w-full max-w-lg rounded-3xl border border-border bg-card/80 backdrop-blur p-8 shadow-2xl text-center">
          <h1 className="text-2xl font-bold tracking-tight">No active subscription found</h1>
          <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
            You're signed in as <span className="font-medium text-foreground">{user.email}</span>, but no
            active Heruso AI subscription is on file for this email. If your subscription ended, subscribe again
            with this same email to pick up where you left off. If you just subscribed, it can take up to a minute to
            show up. Still stuck? Email herusoaidfw@gmail.com.
          </p>
          <div className="mt-8 flex flex-col gap-3">
            <button
              onClick={() => setRetry((n) => n + 1)}
              className="w-full px-6 py-3 rounded-xl border border-border text-sm"
            >
              Check again
            </button>
            <button
              onClick={async () => {
                // Signing out swaps this screen for the landing page; then jump to its pricing
                await handleSignOut();
                setTimeout(() => document.getElementById("pricing")?.scrollIntoView(), 100);
              }}
              className="w-full px-6 py-3 rounded-xl bg-primary text-primary-foreground font-medium text-sm"
            >
              See pricing
            </button>
            <button
              onClick={() => { void handleSignOut(); void navigate({ to: "/" }); }}
              className="w-full px-6 py-3 rounded-xl border border-border text-sm"
            >
              Sign out
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (user && purchase === "checking") {
    return (
      <main className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <p className="text-sm text-muted-foreground">Checking your subscription…</p>
      </main>
    );
  }

  // The landing page paints its own animated background, so it skips the app shell
  if (stage === 1) return <Landing />;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div key={stage} className="animate-in fade-in duration-500">
        {stage === 2 && <StageForm onBack={() => go(1)} onSubmit={handleBuild} userEmail={user?.email ?? null} initial={settings} />}
        {stage === 3 && <StageScript script={script} premium={isPremium} onBack={() => go(2)} />}
      </div>
    </main>
  );
}
