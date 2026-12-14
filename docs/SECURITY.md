# COWLY Security

- **Authentication**: Supabase Auth (email/password, verification, reset).
  Profile auto-created by trigger; `platform_admin` can never be
  self-assigned at signup, and a guard trigger blocks non-admin role changes.
- **Authorization**: RLS enabled on every table, default deny. Farm data is
  limited to farm members; veterinarians and dairy companies see a farm only
  through an approved link. Deleting farm data requires farm admin.
- **Money**: users can only create `pending` payment requests for themselves;
  only a platform admin can decide, via the `review_payment_request` RPC
  (atomic activation + audit + notification). Subscriptions are admin-write
  only, so the client cannot self-activate. Sham Cash verification is manual
  and happens outside the app — the system never claims automatic proof of
  money arrival.
- **Admin panel**: server-side gate on every `/admin` page (session +
  `platform_admin` role + active account), middleware session refresh,
  anon key only. There is no demo/bypass mode.
- **Files**: payment proofs and cow images are in private buckets with
  owner-folder policies; admin can read proofs. Public buckets are read-only
  for the public; media writes are admin-only.
- **Offline**: sensitive operations (payment decisions, role changes,
  subscription activation) are refused offline in shared logic and in the
  SQLite queue. Idempotency keys + unique constraints prevent duplicates.
- **Secrets**: environment variables only; `.env` files are git-ignored;
  service-role key never ships to clients.
- **Audit**: payment decisions write to `audit_logs` (admin read-only).
- **Still to do before production**: rate limiting/abuse controls, backup
  policy verification in Supabase, signed-URL flows for private media in the
  app, penetration review of RLS policies, and privacy policy / store
  data-safety declarations.
