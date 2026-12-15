import { test } from "node:test";
import assert from "node:assert/strict";
import {
  allowedOrderTransitions, canTransitionOrder, csvCell, financeMonthlySeries,
  milkDailySeries, reportHtml, summarizeDeliveries, toCsv,
} from "../src/phase3.ts";

test("order transitions are actor-scoped", () => {
  assert.deepEqual(allowedOrderTransitions("pending", "seller"), ["confirmed", "cancelled"]);
  assert.equal(canTransitionOrder("pending", "confirmed", "buyer"), false);
  assert.equal(canTransitionOrder("confirmed", "cancelled", "buyer"), true);
  assert.equal(canTransitionOrder("shipped", "delivered", "seller"), true);
  assert.equal(canTransitionOrder("delivered", "cancelled", "seller"), false);
  assert.equal(canTransitionOrder("pending", "shipped", "seller"), false);
});

test("milk daily series fills honest zeros and sums sessions", () => {
  const s = milkDailySeries([
    { recordedOn: "2026-12-14", quantityLiters: 10 },
    { recordedOn: "2026-12-14", quantityLiters: 5.5 },
    { recordedOn: "2026-12-01", quantityLiters: 99 },
  ], "2026-12-15", 3);
  assert.deepEqual(s, [
    { date: "2026-12-13", total: 0 },
    { date: "2026-12-14", total: 15.5 },
    { date: "2026-12-15", total: 0 },
  ]);
});

test("finance monthly series separates currencies and months", () => {
  const s = financeMonthlySeries([
    { kind: "milk_sale", amount: 100, currency: "SYP", occurredOn: "2026-12-02" },
    { kind: "expense", amount: 40, currency: "SYP", occurredOn: "2026-12-20" },
    { kind: "income", amount: 10, currency: "USD", occurredOn: "2026-11-05" },
    { kind: "income", amount: 999, currency: "SYP", occurredOn: "2026-01-05" },
  ], 2, "2026-12-15");
  assert.deepEqual(s, [
    { month: "2026-11", currency: "SYP", income: 0, expenses: 0 },
    { month: "2026-12", currency: "SYP", income: 100, expenses: 40 },
    { month: "2026-11", currency: "USD", income: 10, expenses: 0 },
    { month: "2026-12", currency: "USD", income: 0, expenses: 0 },
  ]);
});

test("csv escapes commas, quotes and newlines", () => {
  assert.equal(csvCell('a,"b"\nc'), '"a,""b""\nc"');
  assert.equal(csvCell(null), "");
  assert.equal(toCsv(["الاسم", "الكمية"], [["بقرة, ١", 3]]),
    'الاسم,الكمية\r\n"بقرة, ١",3\r\n');
});

test("report html escapes markup", () => {
  const html = reportHtml("<تقرير>", ["أ"], [["<script>"]]);
  assert.ok(html.includes("&lt;تقرير&gt;"));
  assert.ok(!html.includes("<script>"));
});

test("delivery totals are per farm, ranged and quality-weighted", () => {
  const t = summarizeDeliveries([
    { farmId: "f1", farmName: "مزرعة أ", deliveredOn: "2026-12-01", quantityLiters: 100, fatPercent: 4, proteinPercent: 3 },
    { farmId: "f1", farmName: "مزرعة أ", deliveredOn: "2026-12-02", quantityLiters: 300, fatPercent: 3, proteinPercent: null },
    { farmId: "f2", farmName: "مزرعة ب", deliveredOn: "2026-12-02", quantityLiters: 50 },
    { farmId: "f2", farmName: "مزرعة ب", deliveredOn: "2026-11-01", quantityLiters: 999 },
  ], "2026-12-01", "2026-12-31");
  assert.equal(t[0].farmId, "f1");
  assert.equal(t[0].totalLiters, 400);
  assert.equal(t[0].avgFatPercent, 3.25);
  assert.equal(t[0].avgProteinPercent, 3);
  assert.equal(t[1].avgFatPercent, null);
});
