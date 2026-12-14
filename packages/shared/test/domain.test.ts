import { test } from "node:test";
import assert from "node:assert/strict";
import { summarizeMilk, milkChangePercent, costPerLiter } from "../src/milk.ts";
import { isSubscriptionActive, canTransitionPayment, checkPlanLimit } from "../src/subscriptions.ts";
import { dedupeMutations, nextSyncBatch, isSensitiveOperation, assertQueueableOffline, retryDelaySeconds } from "../src/offline.ts";
import { DEFAULT_PLAN_LIMITS } from "../src/plans.ts";
import type { QueuedMutation } from "../src/offline.ts";

const rec = (cowId: string, session: "morning" | "evening", q: number) =>
  ({ farmId: "f1", cowId, recordedOn: "2026-12-14", session, quantityLiters: q });

test("milk summary totals, sessions and per-cow average", () => {
  const s = summarizeMilk([rec("a", "morning", 12.5), rec("a", "evening", 9.5), rec("b", "morning", 10)]);
  assert.equal(s.totalLiters, 32);
  assert.equal(s.morningLiters, 22.5);
  assert.equal(s.eveningLiters, 9.5);
  assert.equal(s.producingCows, 2);
  assert.equal(s.averagePerCowLiters, 16);
});
test("milk summary rejects negative quantities and handles empty input", () => {
  assert.throws(() => summarizeMilk([rec("a", "morning", -1)]));
  assert.equal(summarizeMilk([]).totalLiters, 0);
  assert.equal(milkChangePercent(110, 100), 10);
  assert.equal(milkChangePercent(110, 0), null);
  assert.equal(costPerLiter(500, 0), null);
  assert.equal(costPerLiter(500, 250), 2);
});
test("subscription activity respects status and end date", () => {
  const now = new Date("2026-12-14T00:00:00Z");
  assert.equal(isSubscriptionActive("active", "2027-01-01T00:00:00Z", now), true);
  assert.equal(isSubscriptionActive("active", "2026-01-01T00:00:00Z", now), false);
  assert.equal(isSubscriptionActive("expired", null, now), false);
  assert.equal(isSubscriptionActive("trialing", null, now), true);
});
test("payment can only be decided once, from pending", () => {
  assert.equal(canTransitionPayment("pending", "approved"), true);
  assert.equal(canTransitionPayment("pending", "rejected"), true);
  assert.equal(canTransitionPayment("approved", "rejected"), false);
  assert.equal(canTransitionPayment("rejected", "approved"), false);
});
test("plan limits block usage beyond the cap; null means unlimited", () => {
  assert.equal(checkPlanLimit(DEFAULT_PLAN_LIMITS.free, "maxCows", 9).allowed, true);
  assert.equal(checkPlanLimit(DEFAULT_PLAN_LIMITS.free, "maxCows", 10).allowed, false);
  assert.equal(checkPlanLimit(DEFAULT_PLAN_LIMITS.enterprise, "maxCows", 99999).allowed, true);
});
const mut = (key: string, at: string, status: QueuedMutation["status"] = "queued"): QueuedMutation =>
  ({ idempotencyKey: key, type: "milk_record.create", payload: {}, createdAt: at, attempts: 0, status });
test("offline dedupe keeps earliest per idempotency key", () => {
  const out = dedupeMutations([mut("k1", "2026-12-14T10:00:00Z"), mut("k1", "2026-12-14T09:00:00Z"), mut("k2", "2026-12-14T11:00:00Z")]);
  assert.equal(out.length, 2);
  assert.equal(out[0].createdAt, "2026-12-14T09:00:00Z");
});
test("sync batch is FIFO and excludes synced/conflict rows", () => {
  const batch = nextSyncBatch([mut("a", "2026-12-14T09:00:00Z", "synced"), mut("b", "2026-12-14T10:00:00Z"), mut("c", "2026-12-14T08:00:00Z", "failed")]);
  assert.deepEqual(batch.map((m) => m.idempotencyKey), ["c", "b"]);
});
test("sensitive operations are refused offline; backoff is capped", () => {
  assert.equal(isSensitiveOperation("payment.approve"), true);
  assert.throws(() => assertQueueableOffline("role.change"));
  assert.doesNotThrow(() => assertQueueableOffline("milk_record.create"));
  assert.equal(retryDelaySeconds(0), 5);
  assert.equal(retryDelaySeconds(20), 300);
});
