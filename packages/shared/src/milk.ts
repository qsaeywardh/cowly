import type { MilkRecord } from "./types.ts";
export interface MilkSummary {
  totalLiters: number; morningLiters: number; eveningLiters: number;
  recordCount: number; producingCows: number; averagePerCowLiters: number;
}
const round2 = (n: number) => Math.round(n * 100) / 100;
export function summarizeMilk(records: readonly MilkRecord[]): MilkSummary {
  let total = 0, morning = 0, evening = 0;
  const cows = new Set<string>();
  for (const r of records) {
    if (!Number.isFinite(r.quantityLiters) || r.quantityLiters < 0)
      throw new Error(`Invalid milk quantity: ${r.quantityLiters}`);
    total += r.quantityLiters;
    if (r.session === "morning") morning += r.quantityLiters;
    if (r.session === "evening") evening += r.quantityLiters;
    if (r.cowId) cows.add(r.cowId);
  }
  return {
    totalLiters: round2(total), morningLiters: round2(morning),
    eveningLiters: round2(evening), recordCount: records.length,
    producingCows: cows.size,
    averagePerCowLiters: cows.size ? round2(total / cows.size) : 0,
  };
}
/** Percentage change vs a previous total; null when there is no baseline. */
export function milkChangePercent(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return round2(((current - previous) / previous) * 100);
}
/** Estimated cost per liter; null when production is zero (never divide by zero). */
export function costPerLiter(totalCost: number, totalLiters: number): number | null {
  if (totalLiters <= 0) return null;
  return round2(totalCost / totalLiters);
}
