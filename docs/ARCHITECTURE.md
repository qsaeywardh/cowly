# COWLY Architecture

## Overview
Monorepo with three deployables sharing one Supabase (PostgreSQL) backend:

| Part | Stack | Purpose |
|---|---|---|
| `apps/mobile` | Expo SDK 52, React Native, TypeScript, Expo Router | Real Android/iOS app (no WebView) |
| `apps/admin` | Next.js 15, TypeScript | Platform admin at `/admin` |
| `packages/shared` | TypeScript, zero deps | Domain types + pure logic (milk, plans, payments, offline) |
| `supabase/` | PostgreSQL migrations | Schema, RLS, storage buckets, seed |

## Mobile
- File-based routing (Expo Router): splash → 3-screen onboarding (completion
  persisted in AsyncStorage) → bottom tabs الرئيسية/أبقاري/الإنتاج/السوق/حسابي,
  with a hidden More route for health, breeding, feed, finance, Cow AI,
  notifications, subscriptions, founder.
- Theme: COWLY palette (Deep Forest `#123D2D`, Emerald `#1D7652`, Soft Sage
  `#A7C4AF`, Ivory `#F7F8F3`, white glass, dark `#101C17`, gold `#C6AA72`),
  glass cards, light/dark toggle, IBM Plex Sans Arabic + Inter fonts,
  inline SVG logo (`assets/logo.svg`).
- Data layer: `src/lib/supabase.ts` (env-only config, null when unconfigured),
  `src/lib/repositories.ts` (auth/farms/cows/milk/market/billing/founder),
  `src/lib/useFarmData.ts` (honest loading/empty/error states).
- Offline: `src/lib/offlineQueue.ts` — SQLite (`expo-sqlite`) mutation queue
  with idempotency keys, FIFO sync, conflict marking, and a hard refusal of
  sensitive operations (payment approval, role change, subscription
  activation). Server-side uniqueness on `(farm_id, client_mutation_id)`
  makes replays safe.

## Backend (Supabase)
- Auth: email/password, verification, password reset; a trigger creates the
  profile and refuses self-assigned `platform_admin`.
- ~35 tables: profiles/roles, organizations/farms/members, cows/attachments,
  milk records (with quality fields), health/vaccinations/treatments/vet
  visits/links, breeding, feed/inventory/suppliers, finance/invoices/milk
  deliveries, dairy links, market products/orders/favorites,
  plans/subscriptions/feature flags, Sham Cash settings/payment requests,
  notifications/preferences/push tokens, CMS/media/founder, audit logs,
  sync metadata.
- RLS on every table; helper functions `is_platform_admin`,
  `is_farm_member`, `is_farm_admin`, `has_approved_vet_link`, `can_read_farm`.
- `review_payment_request()` RPC: admin-only, atomic approve/reject +
  subscription activation + notification + audit entry.
- Storage buckets: `cow-images` (private), `payment-proofs` (private,
  owner-folder + admin read), `product-images`/`media` (public read).

## Admin
Next.js App Router. `/admin` is gated server-side by session +
`profiles.role = 'platform_admin'` (plus middleware session refresh).
Pages: dashboard counts, users, farms, products, plans/prices/subscriptions,
Sham Cash settings + payment review, CMS, founder, feature flags.
All data is real Supabase data; unconfigured state is explicit.

## Payments (Sham Cash, manual)
Choose plan → official QR + beneficiary + instructions (admin-managed) →
transfer outside the app → upload proof + sender name + transaction ref →
request is `pending` → admin verifies the transfer outside the app →
approve (subscription activates) or reject with reason. No fake direct
integration and no claimed automatic verification.
