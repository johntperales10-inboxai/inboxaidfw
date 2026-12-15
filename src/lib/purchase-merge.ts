import { rawIsPremium } from "@/lib/tier";

// The purchases table holds one row per email, but a person can have more than one
// purchase at once (an old one-time purchase plus a subscription, or two subscriptions
// while switching plans). The best one is the row itself; the rest wait in raw.others,
// so ending one purchase never removes access that another one still pays for.

type Raw = Record<string, unknown>;
export type Purchase = { source: string; order_id: string | null; raw: Raw };
export type PurchaseKey = "subscription_id" | "payment_intent";

export function listPurchases(row: { source: string; order_id: string | null; raw: unknown }): Purchase[] {
  const { others, ...raw } = (row.raw ?? {}) as Raw;
  return [{ source: row.source, order_id: row.order_id, raw }, ...(Array.isArray(others) ? (others as Purchase[]) : [])];
}

// Premium first, otherwise the order they were bought in. Null when nothing is left.
export function packPurchases(list: Purchase[]): Purchase | null {
  const main = list.find((p) => rawIsPremium(p.raw)) ?? list[0];
  if (!main) return null;
  const others = list.filter((p) => p !== main);
  return { ...main, raw: others.length ? { ...main.raw, others } : main.raw };
}

// Stripe can send the same event twice, so an order that's already there isn't added again
export function addPurchase(list: Purchase[], p: Purchase): Purchase[] {
  return list.some((x) => x.order_id && x.order_id === p.order_id) ? list : [...list, p];
}

export function removePurchase(list: Purchase[], key: PurchaseKey, id: string): Purchase[] {
  return list.filter((p) => p.raw[key] !== id);
}

export function switchTier(list: Purchase[], subscriptionId: string, tier: "basic" | "premium"): Purchase[] {
  return list.map((p) =>
    p.raw.subscription_id === subscriptionId
      ? { ...p, raw: { ...p.raw, tier, product_name: tier === "premium" ? "Heruso AI Premium" : "Heruso AI Basic" } }
      : p,
  );
}
