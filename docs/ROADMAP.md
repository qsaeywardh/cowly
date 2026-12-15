# COWLY Roadmap

## Phase 1 — Foundation (done, pushed to GitHub)
Monorepo, mobile shell with identity/onboarding/tabs/core screens, admin
shell with real gate + payment review, full PostgreSQL schema + RLS + seed,
offline queue design + implementation, shared domain logic + unit tests,
EAS build profiles, documentation. Live Supabase project `cowly`
(Free, Frankfurt) created; 39 tables, RLS, 4 plans, storage buckets and API
grants applied.

## Phase 2 — Core farm operations (done, pushed to GitHub; device test pending)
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

## Phase 3 — Portals, commerce & reports (done, pushed; migration
202612150005 applied live + verified; device test pending)
- Veterinarian portal: professional profile (credentials/license/
  specialization, opt-in directory), discover opt-in farms, pending
  cooperation requests, approved-farm cows/health/vaccination read views,
  visits schedule/complete-with-report/cancel.
- Dairy company portal: company profile, link requests with contract
  notes, approved farms, milk deliveries with fat/protein quality,
  per-farm period totals (quantity-weighted quality), invoices + paid.
- Farm link requests screen: discoverability toggle, approve/reject/revoke
  vet and dairy requests, directory of opted-in professionals.
- Seller order management: incoming orders with actor-scoped transitions
  (confirm/ship/deliver/cancel) enforced in shared logic, RLS and a DB
  guard trigger; buyer cancel; counterparty in-app notifications via
  security-definer RPCs (no client insert policy on notifications).
- Charts (react-native-svg): daily milk 14/30 days, monthly revenue vs
  expense per currency; honest empty states.
- Reports export: CSV (UTF-8 BOM for Excel) and PDF (expo-print HTML)
  for milk/finance/cows via expo-file-system + expo-sharing.
- Push: expo-notifications permission + Expo token saved to push_tokens,
  foreground handler, Android channel; local reminders for vaccination
  due dates and expected calvings. Remote sending still needs an EAS
  project + push credentials.
- Hardening in migration 202612150005: profile directory fields, farm
  discoverability, dairy-scoped RLS (deliveries/invoices only), link
  party/decision guard triggers (no self-approval), vet-visit write
  tightening, order transition guard, atomic consume_feed RPC,
  farm-member cow-photo storage policy (farm-prefixed paths + legacy
  photo_url matching), revoke TRUNCATE/REFERENCES/TRIGGER from API roles.
- Role-aware navigation: More/home/account differ for farmer, vet, dairy
  company, supplier; platform admin directed to the web admin.
- 21 unit tests (order transitions, chart aggregation, CSV/HTML escaping,
  delivery totals added).

## Phase 4 — Release preparation (implemented in code; not yet published)
- App assets generated from the logo identity (PIL, script kept at
  `apps/mobile/assets/generate_assets.py`): icon 1024×1024, adaptive
  foreground 1024×1024, splash 1284×2778, favicon 64×64, notification
  icon 96×96; wired into app.json (icon/splash/adaptiveIcon/web
  favicon/notification + expo-notifications plugin), bundle id unchanged.
- Market favorites wired to the existing `market_favorites` table + RLS
  (toggle on product cards, favorites-only filter); product photo upload
  (up to 6) to the public `product-images` bucket under the seller folder,
  thumbnails in the market list. No new migration needed.
- Admin depth: product review/publish, user role + activation, feature
  flags per plan, CMS page create/edit/delete, new media manager with
  upload to the `media` bucket + publish/delete.
- Dependency fixes found by verification: package-lock was inconsistent
  with package.json (hoisted Expo 58 / React Native 0.89 / React 19
  types broke mobile typecheck); admin pinned to React 18.3.1, root
  overrides unify react/react-dom/@types/react, lockfile regenerated
  (Expo SDK 52), missing `query-string` dependency added after
  `expo export` failed to resolve it.
- Verified: 25 unit tests, typecheck shared+mobile+admin, Next.js admin
  build (12 routes incl. /admin/media), `expo config` SDK 52,
  `expo export --platform android` bundle succeeds.
- Docs: `docs/PUBLISHING.md` (EAS/Play/App Store steps, store listing
  draft AR+EN, pre-launch checklist), `docs/PRIVACY_POLICY.md` draft.
- Owner inputs stay empty by design and are edited in `/admin`: plan
  prices/currency/limits, Sham Cash QR + beneficiary + instructions,
  founder photo/bio. Nothing invented.

Still open: on-device E2E testing (Android/iOS) against the live
project, EAS project + push credentials, store accounts and submission,
Cow AI as a server-side function, offline conflict UX, monitoring and
backups, hosted privacy-policy URL.
