# COWLY Roadmap

## Phase 1 — Foundation (done, pushed to GitHub)
Monorepo, mobile shell with identity/onboarding/tabs/core screens, admin
shell with real gate + payment review, full PostgreSQL schema + RLS + seed,
offline queue design + implementation, shared domain logic + unit tests,
EAS build profiles, documentation. Live Supabase project `cowly`
(Free, Frankfurt) created; 39 tables, RLS, 4 plans, storage buckets and API
grants applied.

## Phase 2 — Core farm operations (implemented in code, pending push/device test)
- Health: records (offline-queued), vaccinations with next-due dates,
  recorded treatments, vet visits with approved vets only.
- Breeding/calving: insemination with expected calving date (~283 days),
  pregnancy checks updating cow status, calving registering the calf as a
  cow linked to its dam, dry-off, upcoming calvings view.
- Feed & inventory: feed items, suppliers, daily consumption deducting
  stock, inventory items, low-stock indicators/alerts.
- Finance: revenue/expense transactions with per-currency profit/loss and
  category totals; invoices with status updates.
- Cow photo upload to the private `cow-images` bucket, displayed via
  signed URLs; cow archive from the cow profile.
- Bulk milk entry for multiple cows in one session (offline-queued).
- Market: category filter, cart, order requests grouped per seller into
  `market_orders`/`market_order_items`, my orders with status, seller
  add-product form entering admin review, my products.
- Cow AI: rule-based answers over the signed-in user's authorized farm
  data only (weekly milk/change, follow-ups, feed cost, upcoming calvings,
  missing-data hints) with an explicit no-diagnosis/no-prescription
  disclaimer.
- Notifications: real in-app list, mark-as-read, persisted per-kind
  preferences.
- Shared logic + tests for calving dates, finance summary, low stock,
  follow-ups, Cow AI aggregations and cart grouping (15 unit tests).

Still open from the original Phase 2 scope: role-based home variants
(vet, dairy company, supplier), push notification registration +
scheduled reminders, farm creation flow polish, charts, and on-device
testing against the live project.

## Phase 3 — Commerce & AI hardening
Seller order management (confirm/ship/deliver), favorites, product photos,
Cow AI as a server-side function, PDF/Excel report export, admin
CMS/media managers with uploads, atomic feed-consumption RPC, farm-member
access to cow photos (storage policy), vet/dairy-company portals and
link-request flows.

## Phase 4 — Hardening & release
RLS test suite against a staging project, E2E tests on Android/iOS,
offline conflict UX, performance, store assets/listings, privacy policy,
Google Play + App Store submission, monitoring and backups.
