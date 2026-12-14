# COWLY Roadmap

## Phase 1 — Foundation (this delivery)
Monorepo, mobile shell with identity/onboarding/tabs/core screens, admin
shell with real gate + payment review, full PostgreSQL schema + RLS + seed,
offline queue design + implementation, shared domain logic + unit tests,
EAS build profiles, documentation.

## Phase 2 — Core farm operations (needs live Supabase)
Farm creation flow in-app, cow CRUD with photos, bulk milk entry + charts,
health/vaccination/breeding/feed/finance forms wired to repositories,
role-based home variants (vet, dairy company, supplier), push notification
registration + scheduled reminders (vaccines, calving, low stock, expiry).

## Phase 3 — Commerce & AI
Market seller flow, cart/orders, favorites; Cow AI over the user's own
authorized data (server-side function, no veterinary diagnosis/prescription);
PDF/Excel report export; admin CMS/media managers with uploads.

## Phase 4 — Hardening & release
RLS test suite against a staging project, E2E tests on Android/iOS,
offline conflict UX, performance, store assets/listings, privacy policy,
Google Play + App Store submission, monitoring and backups.
