# Requirements Traceability — honest status after Phase 3

Legend: ✅ implemented in code · 🟡 foundation/partial · ⏳ not yet · 🔑 needs owner input

| Requirement | Status | Notes |
|---|---|---|
| Real Android/iOS app, no WebView | ✅ | Expo/React Native, Expo Router |
| Identity: colors, glass, dark/light, fonts, logo | ✅ | Palette + glass cards + SVG logo; PNG icon still to generate |
| Splash + 3-screen onboarding, persisted | ✅ | AsyncStorage completion flag |
| Auth: email/password, reset, verification | ✅ | Live Supabase project; email confirmations enabled |
| 7 user roles, per-role permissions | ✅ | Roles in DB + RLS; role-aware More/home/account; admin directed to web admin |
| Home dashboard + quick actions | 🟡 | Real counts + role-aware quick actions; customization later |
| Cow management (list/search/detail/add) | ✅ | + photo upload to private bucket (signed URL), archive |
| Milk production (morning/evening, totals) | ✅ | Quick + bulk entry, 14/30-day chart, CSV/PDF reports |
| Vet care | ✅ | Records, vaccinations + next-due, recorded treatments, vet visits (approved vets); no diagnosis/prescription |
| Breeding & calving | ✅ | Insemination, ~283-day expected calving, pregnancy check, calving registers calf, upcoming calvings |
| Feed & inventory | ✅ | Items, suppliers, atomic consume_feed RPC (migration 0005), low-stock alerts |
| Finance | ✅ | Transactions, per-currency profit/loss, monthly chart, invoices, CSV/PDF export |
| Vet & dairy company portals | ✅ | Vet portal (profile/discover/requests/approved records/visits), dairy portal (links/deliveries/quality/totals/invoices), farm approve/reject/revoke; migration 0005 pending live apply |
| COWLY Market | ✅ | Categories, cart, orders, seller order management with guarded transitions + counterparty notifications, buyer cancel, seller form → admin review; favorites/product photos still open |
| Plans FREE/STARTER/PRO/ENTERPRISE | ✅ | Seeded; prices intentionally unconfigured 🔑 |
| Sham Cash manual QR payment flow | ✅ | Full flow incl. proof upload, pending, admin decision RPC; needs official QR/beneficiary/prices 🔑 |
| My Payments | ✅ | Lists own requests with status/rejection reason |
| Founder page أحمد الحرك | 🟡 | Page + admin editor; real photo/bio not invented 🔑 |
| Cow AI | ✅ | Rule-based over own authorized data + disclaimer; server-side function still open |
| Notifications (in-app + push) | 🟡 | Real list/preferences, Expo token registration to push_tokens, local vaccination/calving reminders; remote sending needs EAS project + credentials 🔑 |
| Offline mode + sync, no duplicates | 🟡 | SQLite queue for milk/health/cow; device testing pending |
| Bottom navigation + More | ✅ | 5 tabs + More services, all wired to real screens |
| Web admin /admin | 🟡 | All pages present, gated; CMS/media editing depth still open |
| Feature flags per plan | ✅ | Table + seed + admin list |
| PostgreSQL + RLS + storage + audit | ✅ | Applied to live project: 39 tables, RLS, buckets, API grants |
| Security (roles, private proofs, no self-activation) | ✅ | See SECURITY.md; staging RLS tests still needed |
| Tests | 🟡 | 21 shared-logic unit tests pass; typecheck shared+mobile+admin pass; admin build + expo config pass; device/E2E Phase 4 |
| APK/AAB/iOS build config | ✅ | EAS profiles; actual builds need Expo/store accounts 🔑 |
| GitHub repository | ✅ | Phases 1+2 pushed to github.com/qsaeywardh/cowly (cf8ae3f); Phase 3 pending owner review/push + migration 0005 live apply |
