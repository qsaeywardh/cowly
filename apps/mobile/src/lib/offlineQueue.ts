import * as SQLite from "expo-sqlite";
import { assertQueueableOffline, type SyncOperationType } from "@cowly/shared";
import { supabase } from "./supabase";
/**
 * Offline mutation queue (SQLite).
 * - Every mutation carries a client-generated idempotency key, unique in the
 *   queue and unique per farm in Postgres, so replays never duplicate rows.
 * - Sensitive operations (payment approval, role changes, subscription
 *   activation) are refused offline by assertQueueableOffline.
 */
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;
async function db() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const d = await SQLite.openDatabaseAsync("cowly.db");
      await d.execAsync(`
        CREATE TABLE IF NOT EXISTS sync_queue (
          idempotency_key TEXT PRIMARY KEY,
          type TEXT NOT NULL, table_name TEXT NOT NULL,
          payload TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'queued',
          attempts INTEGER NOT NULL DEFAULT 0,
          last_error TEXT, created_at TEXT NOT NULL, synced_at TEXT
        );
        CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT);
      `);
      return d;
    })();
  }
  return dbPromise;
}
export function newIdempotencyKey(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}
const TABLE_BY_TYPE: Partial<Record<SyncOperationType, string>> = {
  "milk_record.create": "milk_records",
  "health_event.create": "health_records",
  "cow.create": "cows",
};
export async function enqueueMutation(
  type: SyncOperationType, payload: Record<string, unknown>,
  idempotencyKey: string = newIdempotencyKey(),
): Promise<string> {
  assertQueueableOffline(type);
  const table = TABLE_BY_TYPE[type];
  if (!table) throw new Error(`No offline table mapping for ${type}`);
  const d = await db();
  await d.runAsync(
    `INSERT OR IGNORE INTO sync_queue
       (idempotency_key, type, table_name, payload, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [idempotencyKey, type, table,
     JSON.stringify({ ...payload, client_mutation_id: idempotencyKey }),
     new Date().toISOString()],
  );
  return idempotencyKey;
}
export interface SyncResult { synced: number; failed: number; conflicts: number; }
export async function syncQueue(): Promise<SyncResult> {
  const result: SyncResult = { synced: 0, failed: 0, conflicts: 0 };
  if (!supabase) return result;
  const d = await db();
  const rows = await d.getAllAsync<{
    idempotency_key: string; table_name: string; payload: string; attempts: number;
  }>(`SELECT * FROM sync_queue WHERE status IN ('queued','failed')
      ORDER BY created_at ASC LIMIT 25`);
  for (const row of rows) {
    const payload = JSON.parse(row.payload) as Record<string, unknown>;
    const { error } = await supabase.from(row.table_name)
      .upsert(payload, { onConflict: "farm_id,client_mutation_id" });
    if (!error) {
      await d.runAsync(
        `UPDATE sync_queue SET status='synced', synced_at=? WHERE idempotency_key=?`,
        [new Date().toISOString(), row.idempotency_key]);
      result.synced++;
    } else if (error.code === "23505") {
      await d.runAsync(
        `UPDATE sync_queue SET status='conflict', last_error=? WHERE idempotency_key=?`,
        [error.message, row.idempotency_key]);
      result.conflicts++;
    } else {
      await d.runAsync(
        `UPDATE sync_queue SET status='failed', attempts=attempts+1, last_error=?
         WHERE idempotency_key=?`,
        [error.message, row.idempotency_key]);
      result.failed++;
    }
  }
  return result;
}
export async function pendingSyncCount(): Promise<number> {
  const d = await db();
  const row = await d.getFirstAsync<{ n: number }>(
    `SELECT COUNT(*) AS n FROM sync_queue WHERE status IN ('queued','failed')`);
  return row?.n ?? 0;
}
