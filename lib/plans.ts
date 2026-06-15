export type Plan = "free" | "pro" | "business";

export interface PlanLimits {
  autoReplyRules: number; // -1 = unlimited
}

export const PLAN_LIMITS: Record<Plan, PlanLimits> = {
  free:     { autoReplyRules: 0 },
  pro:      { autoReplyRules: 5 },
  business: { autoReplyRules: -1 },
};

/**
 * Returns the plan from the subscriptions.plan column directly.
 * Falls back to "free" when there is no active subscription row.
 */
export function getPlanFromRow(
  sub: { plan: string; status: string } | null | undefined
): Plan {
  if (!sub) return "free";
  // Only count active / trialing subscriptions
  if (sub.status !== "active" && sub.status !== "trialing") return "free";
  if (sub.plan === "business") return "business";
  if (sub.plan === "pro") return "pro";
  return "free";
}

export function canCreateAutoReplyRule(plan: Plan, currentCount: number): boolean {
  const limit = PLAN_LIMITS[plan].autoReplyRules;
  if (limit === -1) return true;
  return currentCount < limit;
}
