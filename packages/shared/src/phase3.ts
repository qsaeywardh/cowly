/** Phase 3 domain logic: order transitions, chart aggregation, CSV export
 * and dairy-delivery totals. Pure functions over real recorded data. */
import { addDays, isValidDateString, INCOME_KINDS, type FinanceEntry } from "./farm.ts";
const round2 = (n: number) => Math.round(n * 100) / 100;

// ---------- market order status transitions ----------
export type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";
export type OrderActor = "buyer" | "seller" | "admin";
const TRANSITIONS: Record<OrderActor, Partial<Record<OrderStatus, OrderStatus[]>>> = {
  seller: {
    pending: ["confirmed", "cancelled"],
    confirmed: ["shipped", "cancelled"],
    shipped: ["delivered"],
  },
  buyer: { pending: ["cancelled"], confirmed: ["cancelled"] },
  admin: {
    pending: ["confirmed", "cancelled"], confirmed: ["shipped", "cancelled"],
    shipped: ["delivered", "cancelled"],
  },
};
export function allowedOrderTransitions(status: OrderStatus, actor: OrderActor): OrderStatus[] {
  return TRANSITIONS[actor][status] ?? [];
}
export function canTransitionOrder(from: OrderStatus, to: OrderStatus, actor: OrderActor): boolean {
  return allowedOrderTransitions(from, actor).includes(to);
}
export const ORDER_STATUS_AR: Record<OrderStatus, string> = {
  pending: "بانتظار تأكيد البائع", confirmed: "مؤكد", shipped: "قيد الشحن",
  delivered: "تم التسليم", cancelled: "ملغى",
};

// ---------- charts ----------
export interface DayPoint { date: string; total: number }
/** Daily milk totals for the last `days` days ending at `today` (inclusive).
 * Days with no records are honest zeros, never interpolated. */
export function milkDailySeries(
  records: readonly { recordedOn: string; quantityLiters: number }[],
  today: string, days: number,
): DayPoint[] {
  if (!isValidDateString(today)) throw new Error(`Invalid date: ${today}`);
  if (!Number.isInteger(days) || days < 1 || days > 366) throw new Error("days out of range");
  const totals = new Map<string, number>();
  for (const r of records) {
    if (!isValidDateString(r.recordedOn) || !Number.isFinite(r.quantityLiters)) continue;
    totals.set(r.recordedOn, (totals.get(r.recordedOn) ?? 0) + r.quantityLiters);
  }
  const out: DayPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(today, -i);
    out.push({ date, total: round2(totals.get(date) ?? 0) });
  }
  return out;
}
export interface MonthFinance { month: string; currency: string; income: number; expenses: number }
/** Revenue vs expense per calendar month and currency (never mixed). */
export function financeMonthlySeries(
  entries: readonly (FinanceEntry & { occurredOn: string })[],
  months: number, today: string,
): MonthFinance[] {
  if (!isValidDateString(today)) throw new Error(`Invalid date: ${today}`);
  const keys: string[] = [];
  const base = new Date(`${today.slice(0, 7)}-01T00:00:00Z`);
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(base); d.setUTCMonth(d.getUTCMonth() - i);
    keys.push(d.toISOString().slice(0, 7));
  }
  const map = new Map<string, MonthFinance>();
  for (const e of entries) {
    const month = (e.occurredOn ?? "").slice(0, 7);
    if (!keys.includes(month) || !Number.isFinite(e.amount)) continue;
    const currency = e.currency || "SYP";
    const key = `${month}|${currency}`;
    const row = map.get(key) ?? { month, currency, income: 0, expenses: 0 };
    if (INCOME_KINDS.includes(e.kind)) row.income += e.amount; else row.expenses += e.amount;
    map.set(key, row);
  }
  const currencies = [...new Set([...map.values()].map((r) => r.currency))].sort();
  const out: MonthFinance[] = [];
  for (const currency of currencies)
    for (const month of keys) {
      const row = map.get(`${month}|${currency}`);
      out.push(row
        ? { ...row, income: round2(row.income), expenses: round2(row.expenses) }
        : { month, currency, income: 0, expenses: 0 });
    }
  return out;
}

// ---------- CSV export (Excel-openable, UTF-8 BOM added by caller/file) ----------
export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const s = String(value);
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export function toCsv(headers: readonly string[], rows: readonly (readonly unknown[])[]): string {
  const lines = [headers.map(csvCell).join(",")];
  for (const row of rows) lines.push(row.map(csvCell).join(","));
  return lines.join("\r\n") + "\r\n";
}
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
/** Simple printable HTML table for expo-print PDF generation. */
export function reportHtml(title: string, headers: readonly string[],
  rows: readonly (readonly unknown[])[]): string {
  const head = headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("");
  const body = rows.map((r) =>
    `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`).join("");
  return `<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="utf-8">` +
    `<style>body{font-family:sans-serif;padding:24px;color:#14231B}` +
    `h1{color:#123D2D;font-size:22px}table{width:100%;border-collapse:collapse}` +
    `th{background:#123D2D;color:#fff;padding:8px;text-align:right}` +
    `td{border-bottom:1px solid #ccc;padding:8px;text-align:right}</style></head>` +
    `<body><h1>${escapeHtml(title)}</h1><table><thead><tr>${head}</tr></thead>` +
    `<tbody>${body}</tbody></table></body></html>`;
}

// ---------- dairy deliveries ----------
export interface Delivery {
  farmId: string; farmName?: string; deliveredOn: string; quantityLiters: number;
  fatPercent?: number | null; proteinPercent?: number | null;
}
export interface DeliveryTotals {
  farmId: string; farmName: string; deliveries: number; totalLiters: number;
  avgFatPercent: number | null; avgProteinPercent: number | null;
}
/** Per-farm totals over an inclusive date range; quality averages are
 * quantity-weighted and null when no quality was recorded. */
export function summarizeDeliveries(
  deliveries: readonly Delivery[], from: string, to: string,
): DeliveryTotals[] {
  const map = new Map<string, DeliveryTotals & { fatW: number; fatQ: number; proW: number; proQ: number }>();
  for (const d of deliveries) {
    if (d.deliveredOn < from || d.deliveredOn > to) continue;
    if (!Number.isFinite(d.quantityLiters) || d.quantityLiters < 0) continue;
    const row = map.get(d.farmId) ?? {
      farmId: d.farmId, farmName: d.farmName ?? d.farmId, deliveries: 0,
      totalLiters: 0, avgFatPercent: null, avgProteinPercent: null,
      fatW: 0, fatQ: 0, proW: 0, proQ: 0,
    };
    row.deliveries += 1; row.totalLiters += d.quantityLiters;
    if (d.fatPercent != null) { row.fatW += d.fatPercent * d.quantityLiters; row.fatQ += d.quantityLiters; }
    if (d.proteinPercent != null) { row.proW += d.proteinPercent * d.quantityLiters; row.proQ += d.quantityLiters; }
    map.set(d.farmId, row);
  }
  return [...map.values()].map((r) => ({
    farmId: r.farmId, farmName: r.farmName, deliveries: r.deliveries,
    totalLiters: round2(r.totalLiters),
    avgFatPercent: r.fatQ > 0 ? round2(r.fatW / r.fatQ) : null,
    avgProteinPercent: r.proQ > 0 ? round2(r.proW / r.proQ) : null,
  })).sort((a, b) => b.totalLiters - a.totalLiters);
}
