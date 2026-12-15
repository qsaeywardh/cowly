import { test } from "node:test";
import assert from "node:assert/strict";
import {
  expectedCalvingDate, isValidDateString, daysUntil, summarizeFinance,
  feedCost, isLowStock, deductStock, collectFollowUps, buildCowAiInsights,
  cartTotal, groupCartBySeller,
} from "../src/farm.ts";

test("expected calving is insemination + 283 days", () => {
  assert.equal(expectedCalvingDate("2026-01-01"), "2026-10-11");
  assert.equal(expectedCalvingDate("2026-12-14"), "2027-09-23");
  assert.throws(() => expectedCalvingDate("14/12/2026"));
  assert.equal(isValidDateString("2026-02-30"), false);
  assert.equal(daysUntil("2026-12-20", "2026-12-14"), 6);
  assert.equal(daysUntil("2026-12-10", "2026-12-14"), -4);
});
test("finance summary separates income/expense and currencies", () => {
  const [syp, usd] = summarizeFinance([
    { kind: "milk_sale", amount: 1000, currency: "SYP", category: "حليب" },
    { kind: "expense", amount: 400, currency: "SYP", category: "أعلاف" },
    { kind: "salary", amount: 100, currency: "SYP", category: "رواتب" },
    { kind: "sale", amount: 50, currency: "USD", category: "عجول" },
  ]);
  assert.equal(syp.income, 1000); assert.equal(syp.expenses, 500);
  assert.equal(syp.profit, 500); assert.equal(usd.profit, 50);
  assert.equal(syp.byCategory["أعلاف"], 400);
  assert.throws(() => summarizeFinance([{ kind: "income", amount: -1, currency: "SYP" }]));
});
test("feed cost prefers recorded feed expenses, else stock value, else null", () => {
  assert.equal(feedCost(
    [{ kind: "purchase", amount: 300, currency: "SYP", category: "أعلاف" }],
    [{ quantity: 10, unitPrice: 5 }]), 300);
  assert.equal(feedCost([], [{ quantity: 10, unitPrice: 5 }]), 50);
  assert.equal(feedCost([], [{ quantity: 10, unitPrice: null }]), null);
});
test("low stock and stock deduction guard", () => {
  assert.equal(isLowStock({ quantity: 5, lowStockThreshold: 10 }), true);
  assert.equal(isLowStock({ quantity: 50, lowStockThreshold: 10 }), false);
  assert.equal(isLowStock({ quantity: 0, lowStockThreshold: null }), false);
  assert.equal(deductStock(100, 25.5), 74.5);
  assert.throws(() => deductStock(10, 11));
  assert.throws(() => deductStock(10, 0));
});
test("follow-ups collect overdue and upcoming health/vaccine dues", () => {
  const out = collectFollowUps({
    today: "2026-12-14",
    health: [{ cowId: "a", cowLabel: "بقرة 1", title: "فحص", followUpOn: "2026-12-10" },
             { cowId: "b", cowLabel: "بقرة 2", title: "فحص", followUpOn: "2027-03-01" }],
    vaccinations: [{ cowId: "a", cowLabel: "بقرة 1", vaccineName: "حمى", nextDueOn: "2026-12-20" }],
  });
  assert.equal(out.length, 2);
  assert.equal(out[0].overdue, true);
  assert.match(out[1].reason, /لقاح/);
});
test("cow AI insights aggregate only supplied farm data", () => {
  const ins = buildCowAiInsights({
    today: "2026-12-14",
    milk: [
      { recordedOn: "2026-12-14", quantityLiters: 100 },
      { recordedOn: "2026-12-08", quantityLiters: 100 },
      { recordedOn: "2026-12-01", quantityLiters: 80 },
      { recordedOn: "2026-12-07", quantityLiters: 20 },
    ],
    cows: [{ id: "a", label: "بقرة 1", breed: null, birthDate: null }],
    health: [], vaccinations: [],
    finance: [{ kind: "expense", amount: 200, currency: "SYP", category: "علف" }],
    feedItems: [{ quantity: 3, unitPrice: 10, lowStockThreshold: 5 }],
    breeding: [{ cowLabel: "بقرة 1", kind: "insemination", expectedCalvingOn: "2027-09-23" }],
  });
  assert.equal(ins.milkThisWeekLiters, 200);
  assert.equal(ins.milkLastWeekLiters, 100);
  assert.equal(ins.milkChangePercent, 100);
  assert.equal(ins.feedCost, 200);
  assert.equal(ins.lowStockCount, 1);
  assert.equal(ins.upcomingCalvings.length, 1);
  assert.ok(ins.missingDataHints.some((h) => h.includes("سلالة")));
});
test("cart totals per currency and grouping per seller", () => {
  const lines = [
    { productId: "p1", sellerId: "s1", name: "علف", unitPrice: 10, currency: "SYP", quantity: 2 },
    { productId: "p2", sellerId: "s1", name: "تبن", unitPrice: 5, currency: "SYP", quantity: 1 },
    { productId: "p3", sellerId: "s2", name: "حساس", unitPrice: 7, currency: "USD", quantity: 3 },
  ];
  assert.deepEqual(cartTotal(lines), [
    { currency: "SYP", total: 25 }, { currency: "USD", total: 21 }]);
  assert.equal(groupCartBySeller(lines).length, 2);
});
