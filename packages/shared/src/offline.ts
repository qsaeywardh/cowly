export type SyncOperationType =
  | "milk_record.create" | "health_event.create" | "note.create"
  | "cow.create" | "cow.update"
  | "payment.approve" | "payment.reject" | "role.change" | "subscription.activate";
export interface QueuedMutation {
  idempotencyKey: string; type: SyncOperationType;
  payload: Record<string, unknown>; createdAt: string;
  attempts: number; status: "queued" | "syncing" | "synced" | "failed" | "conflict";
}
const SENSITIVE: ReadonlySet<SyncOperationType> = new Set([
  "payment.approve", "payment.reject", "role.change", "subscription.activate",
]);
/** Sensitive operations must never run offline (payments, roles, subscriptions). */
export function isSensitiveOperation(type: SyncOperationType): boolean {
  return SENSITIVE.has(type);
}
export function assertQueueableOffline(type: SyncOperationType): void {
  if (isSensitiveOperation(type))
    throw new Error(`Operation ${type} requires an online, authorized session.`);
}
/** Keep the earliest mutation per idempotency key; drop later duplicates. */
export function dedupeMutations(mutations: readonly QueuedMutation[]): QueuedMutation[] {
  const seen = new Map<string, QueuedMutation>();
  for (const m of [...mutations].sort((a, b) => a.createdAt.localeCompare(b.createdAt)))
    if (!seen.has(m.idempotencyKey)) seen.set(m.idempotencyKey, m);
  return [...seen.values()];
}
/** Next FIFO batch of mutations that are due for sync. */
export function nextSyncBatch(
  mutations: readonly QueuedMutation[], batchSize = 25,
): QueuedMutation[] {
  return dedupeMutations(mutations)
    .filter((m) => m.status === "queued" || m.status === "failed")
    .slice(0, batchSize);
}
/** Capped exponential backoff in seconds: 5, 10, 20, ... max 300. */
export function retryDelaySeconds(attempts: number): number {
  return Math.min(300, 5 * 2 ** Math.max(0, attempts));
}
