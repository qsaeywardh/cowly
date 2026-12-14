import type { PaymentStatus, PlanLimits, SubscriptionStatus } from "./types.ts";
export function isSubscriptionActive(
  status: SubscriptionStatus, endsAt: string | null, now: Date = new Date(),
): boolean {
  if (status !== "active" && status !== "trialing") return false;
  if (!endsAt) return true;
  return new Date(endsAt).getTime() > now.getTime();
}
const PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  pending: ["approved", "rejected", "cancelled"],
  approved: [], rejected: [], cancelled: [],
};
/** A Sham Cash payment may only be decided once, from pending. No auto-approval. */
export function canTransitionPayment(from: PaymentStatus, to: PaymentStatus): boolean {
  return PAYMENT_TRANSITIONS[from].includes(to);
}
export interface LimitCheck { allowed: boolean; remaining: number | null; }
export function checkPlanLimit(
  limits: PlanLimits, key: string, currentUsage: number, adding = 1,
): LimitCheck {
  const limit = limits[key];
  if (limit === null || limit === undefined) return { allowed: true, remaining: null };
  const remaining = Math.max(0, limit - currentUsage);
  return { allowed: currentUsage + adding <= limit, remaining };
}
