/** Phase 2 domain logic: breeding, finance, stock and Cow AI aggregations.
 * Pure functions over the signed-in user's own authorized farm data.
 * Cow AI here is rule-based arithmetic over recorded data only — it never
 * diagnoses disease or prescribes treatment. */
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Average bovine gestation used for the expected-calving estimate. */
export const GESTATION_DAYS = 283;

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}
export function addDays(date: string, days: number): string {
  if (!isValidDateString(date)) throw new Error(`Invalid date: ${date}`);
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
/** Expected calving date from an insemination date (~283 days). Estimate only. */
export function expectedCalvingDate(inseminationDate: string): string {
  return addDays(inseminationDate, GESTATION_DAYS);
}
/** Whole days from `today` until `date` (negative when overdue). */
export function daysUntil(date: string, today: string): number {
  const ms = Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

// ---------- finance ----------
export type FinanceKind =
  | "income" | "expense" | "sale" | "purchase" | "salary" | "milk_sale";
export const INCOME_KINDS: readonly FinanceKind[] = ["income", "sale", "milk_sale"];
export const EXPENSE_KINDS: readonly FinanceKind[] = ["expense", "purchase", "salary"];
export interface FinanceEntry {
  kind: FinanceKind; amount: number; currency: string;
  category?: string | null; occurredOn?: string;
}
export interface FinanceSummary {
  currency: string; income: number; expenses: number; profit: number;
  byCategory: Record<string, number>;
}
/** Totals per currency — currencies are never mixed into one number. */
export function summarizeFinance(entries: readonly FinanceEntry[]): FinanceSummary[] {
  const map = new Map<string, FinanceSummary>();
  for (const e of entries) {
    if (!Number.isFinite(e.amount) || e.amount < 0)
      throw new Error(`Invalid finance amount: ${e.amount}`);
    const cur = e.currency || "SYP";
    const s = map.get(cur) ?? { currency: cur, income: 0, expenses: 0, profit: 0, byCategory: {} };
    if (INCOME_KINDS.includes(e.kind)) s.income += e.amount; else s.expenses += e.amount;
    const cat = (e.category ?? "").trim() || "غير مصنّف";
    s.byCategory[cat] = round2((s.byCategory[cat] ?? 0) + e.amount);
    map.set(cur, s);
  }
  return [...map.values()].map((s) => ({
    ...s, income: round2(s.income), expenses: round2(s.expenses),
    profit: round2(s.income - s.expenses),
  })).sort((a, b) => a.currency.localeCompare(b.currency));
}
/** Feed spend = finance expenses in feed categories + recorded feed purchases
 *  valued at unit price. Returns null when nothing was recorded. */
export function feedCost(
  entries: readonly FinanceEntry[],
  feedItems: readonly { quantity: number; unitPrice?: number | null }[],
): number | null {
  let total = 0; let seen = false;
  for (const e of entries) {
    if (EXPENSE_KINDS.includes(e.kind) && /علف|أعلاف|feed/i.test(e.category ?? "")) {
      total += e.amount; seen = true;
    }
  }
  if (!seen) {
    for (const f of feedItems) {
      if (f.unitPrice != null && f.unitPrice > 0) { total += f.quantity * f.unitPrice; seen = true; }
    }
  }
  return seen ? round2(total) : null;
}

// ---------- stock ----------
export interface StockItem {
  quantity: number; lowStockThreshold?: number | null;
}
export function isLowStock(item: StockItem): boolean {
  return item.lowStockThreshold != null && item.quantity <= item.lowStockThreshold;
}
export function lowStockItems<T extends StockItem>(items: readonly T[]): T[] {
  return items.filter(isLowStock);
}
/** Stock remaining after a consumption; throws instead of going negative. */
export function deductStock(quantity: number, consumed: number): number {
  if (!Number.isFinite(consumed) || consumed <= 0)
    throw new Error("Consumption quantity must be positive.");
  if (consumed > quantity)
    throw new Error("Consumption exceeds available stock.");
  return round2(quantity - consumed);
}

// ---------- follow-ups / Cow AI ----------
export interface FollowUp {
  cowId: string; cowLabel: string; reason: string; dueOn: string; overdue: boolean;
}
export function collectFollowUps(input: {
  today: string; withinDays?: number;
  health: readonly { cowId: string; cowLabel: string; title: string; followUpOn?: string | null }[];
  vaccinations: readonly { cowId: string; cowLabel: string; vaccineName: string; nextDueOn?: string | null }[];
}): FollowUp[] {
  const within = input.withinDays ?? 14;
  const out: FollowUp[] = [];
  const push = (cowId: string, cowLabel: string, reason: string, dueOn?: string | null) => {
    if (!dueOn || !isValidDateString(dueOn)) return;
    const d = daysUntil(dueOn, input.today);
    if (d <= within) out.push({ cowId, cowLabel, reason, dueOn, overdue: d < 0 });
  };
  for (const h of input.health) push(h.cowId, h.cowLabel, `متابعة صحية: ${h.title}`, h.followUpOn);
  for (const v of input.vaccinations) push(v.cowId, v.cowLabel, `لقاح مستحق: ${v.vaccineName}`, v.nextDueOn);
  return out.sort((a, b) => a.dueOn.localeCompare(b.dueOn));
}
export interface CowAiInsights {
  milkThisWeekLiters: number; milkLastWeekLiters: number;
  milkChangePercent: number | null;
  followUps: FollowUp[];
  feedCost: number | null;
  lowStockCount: number;
  upcomingCalvings: { cowLabel: string; expectedOn: string }[];
  missingDataHints: string[];
}
export function buildCowAiInsights(input: {
  today: string;
  milk: readonly { recordedOn: string; quantityLiters: number }[];
  cows: readonly { id: string; label: string; breed?: string | null; birthDate?: string | null }[];
  health: readonly { cowId: string; cowLabel: string; title: string; followUpOn?: string | null }[];
  vaccinations: readonly { cowId: string; cowLabel: string; vaccineName: string; nextDueOn?: string | null }[];
  finance: readonly FinanceEntry[];
  feedItems: readonly { quantity: number; unitPrice?: number | null; lowStockThreshold?: number | null }[];
  breeding: readonly { cowLabel: string; expectedCalvingOn?: string | null; kind: string }[];
}): CowAiInsights {
  const weekStart = addDays(input.today, -6);
  const lastWeekStart = addDays(input.today, -13);
  let thisWeek = 0, lastWeek = 0;
  for (const m of input.milk) {
    if (m.recordedOn >= weekStart && m.recordedOn <= input.today) thisWeek += m.quantityLiters;
    else if (m.recordedOn >= lastWeekStart && m.recordedOn < weekStart) lastWeek += m.quantityLiters;
  }
  const hints: string[] = [];
  if (input.cows.length === 0) hints.push("لا توجد أبقار مسجلة بعد في مزرعتك.");
  const noBreed = input.cows.filter((c) => !c.breed).length;
  if (noBreed) hints.push(`${noBreed} بقرة دون سلالة مسجلة.`);
  const noBirth = input.cows.filter((c) => !c.birthDate).length;
  if (noBirth) hints.push(`${noBirth} بقرة دون تاريخ ميلاد مسجل.`);
  if (input.milk.length === 0) hints.push("لا توجد سجلات إنتاج حليب بعد.");
  if (input.feedItems.length === 0) hints.push("لا توجد أصناف أعلاف مسجلة بعد.");
  if (input.finance.length === 0) hints.push("لا توجد عمليات مالية مسجلة بعد.");
  return {
    milkThisWeekLiters: round2(thisWeek),
    milkLastWeekLiters: round2(lastWeek),
    milkChangePercent: lastWeek > 0 ? round2(((thisWeek - lastWeek) / lastWeek) * 100) : null,
    followUps: collectFollowUps({ today: input.today, health: input.health, vaccinations: input.vaccinations }),
    feedCost: feedCost(input.finance, input.feedItems),
    lowStockCount: lowStockItems(input.feedItems).length,
    upcomingCalvings: input.breeding
      .filter((b) => b.expectedCalvingOn && b.expectedCalvingOn >= input.today)
      .map((b) => ({ cowLabel: b.cowLabel, expectedOn: b.expectedCalvingOn! }))
      .sort((a, b) => a.expectedOn.localeCompare(b.expectedOn)),
    missingDataHints: hints,
  };
}

// ---------- market cart ----------
export interface CartLine {
  productId: string; sellerId: string; name: string;
  unitPrice: number; currency: string; quantity: number;
}
export function cartTotal(lines: readonly CartLine[]): { currency: string; total: number }[] {
  const map = new Map<string, number>();
  for (const l of lines) map.set(l.currency, (map.get(l.currency) ?? 0) + l.unitPrice * l.quantity);
  return [...map.entries()].map(([currency, total]) => ({ currency, total: round2(total) }));
}
/** One order per (seller, currency) — an order row has a single seller. */
export function groupCartBySeller(lines: readonly CartLine[]): CartLine[][] {
  const map = new Map<string, CartLine[]>();
  for (const l of lines) {
    const key = `${l.sellerId}|${l.currency}`;
    map.set(key, [...(map.get(key) ?? []), l]);
  }
  return [...map.values()];
}
