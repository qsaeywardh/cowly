import type { PlanCode, PlanLimits } from "./types.ts";
/**
 * Default plan structure only. Prices are deliberately NOT defined here:
 * they are set by the platform admin in the database (plans table) and
 * seeded as 0 with price_configured=false until the owner sets real prices.
 */
export const PLAN_CODES: PlanCode[] = ["free", "starter", "pro", "enterprise"];
export const DEFAULT_PLAN_LIMITS: Record<PlanCode, PlanLimits> = {
  free:       { maxCows: 10,   maxFarms: 1,    maxMembers: 1 },
  starter:    { maxCows: 100,  maxFarms: 1,    maxMembers: 3 },
  pro:        { maxCows: 1000, maxFarms: 3,    maxMembers: 15 },
  enterprise: { maxCows: null, maxFarms: null, maxMembers: null },
};
export const FEATURE_FLAGS = [
  "cow_management", "milk_production", "vet_care", "breeding", "feed_inventory",
  "finance", "market", "cow_ai", "offline_mode", "advanced_reports",
  "multi_farm", "team_members", "dairy_company", "vet_portal",
] as const;
export type FeatureFlag = (typeof FEATURE_FLAGS)[number];
