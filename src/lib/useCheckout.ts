import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { startCheckout, type Tier } from "@/lib/checkout.functions";
import { PREMIUM_ON_SALE } from "@/lib/features";

// Discount-code field + buy button logic shared by the Basic and Premium pages.
// Codes are never checked in the browser (anything here is public); Stripe
// validates them at checkout.
export function useCheckout(tier: Tier) {
  const start = useServerFn(startCheckout);
  const [discountCode, setDiscountCode] = useState("");
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [busy, setBusy] = useState<Tier | false>(false);
  // The buyer must tick the agreement box (18+, Terms, Privacy, Refunds, monthly renewal) before checkout
  const [agreed, setAgreedState] = useState(false);
  const [agreeError, setAgreeError] = useState<string | null>(null);
  const setAgreed = (v: boolean) => {
    setAgreedState(v);
    if (v) setAgreeError(null);
  };
  const showAgreeError = () =>
    setAgreeError("Please tick the box to confirm you're 18 or older and agree to the terms before checking out.");

  // Browsers can bring this page back exactly as it was left when someone presses Back
  // from Stripe, with the button still stuck on "Opening checkout…"
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setBusy(false);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const applyCode = () => {
    const code = discountCode.replace(/\s/g, "").toUpperCase();
    if (!code) return;
    if (!/^[A-Z0-9_-]{2,64}$/.test(code)) {
      setAppliedCode(null);
      setCodeError("Codes only use letters, numbers, - and _.");
      return;
    }
    setAppliedCode(code);
    setCodeError(null);
  };

  // plan lets one shared code field drive several buy buttons
  const buy = async (plan: Tier = tier) => {
    if (busy) return;
    if (plan === "premium" && !PREMIUM_ON_SALE) return;
    if (!agreed) {
      showAgreeError();
      return;
    }
    const code = appliedCode;
    setBusy(plan);
    setCodeError(null);
    try {
      const r = await start({ data: { tier: plan, code: code ?? undefined, agreed: true } });
      if (r.url) {
        window.location.href = r.url;
        return;
      }
      setCodeError(r.error ?? "Checkout is unavailable right now. Please email herusoaidfw@gmail.com.");
      if (r.error && code) setAppliedCode(null);
    } catch (e) {
      console.error("Stripe checkout failed", e);
      setCodeError("Checkout is unavailable right now. Please try again or email herusoaidfw@gmail.com.");
    }
    setBusy(false);
  };

  const onCodeChange = (value: string) => {
    setDiscountCode(value);
    if (codeError) setCodeError(null);
    // Editing the box drops the old code, so it can be removed or replaced
    setAppliedCode(null);
  };

  return {
    discountCode,
    onCodeChange,
    appliedCode,
    codeError,
    applyCode,
    buy,
    busy,
    agreed,
    setAgreed,
    agreeError,
    showAgreeError,
  };
}
