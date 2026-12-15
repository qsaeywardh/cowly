# Requirements Traceability — honest status after Phase 2

Legend: ✅ implemented in code · 🟡 foundation/partial · ⏳ not yet · 🔑 needs owner input

| Requirement | Status | Notes |
|---|---|---|
| Real Android/iOS app, no WebView | ✅ | Expo/React Native, Expo Router |
| Identity: colors, glass, dark/light, fonts, logo | ✅ | Palette + glass cards + SVG logo; PNG icon still to generate |
| Splash + 3-screen onboarding, persisted | ✅ | AsyncStorage completion flag |
| Auth: email/password, reset, verification | ✅ | Live Supabase project; email confirmations enabled |
| 7 user roles, per-role permissions | 🟡 | Roles in DB + RLS; per-role home variants still Phase 2/3 |
| Home dashboard + quick actions | 🟡 | Real counts when configured; customization later |
| Cow management (list/search/detail/add) | ✅ | + photo upload to private bucket (signed URL), archive |
| Milk production (morning/evening, totals) | ✅ | Quick entry + bulk per-cow entry; charts/reports later |
| Vet care | ✅ | Records, vaccinations + next-due, recorded treatments, vet visits (approved vets); no diagnosis/prescription |
| Breeding & calving | ✅ | Insemination, ~283-day expected calving, pregnancy check, calving registers calf, upcoming calvings |
| Feed & inventory | ✅ | Items, suppliers, consumption deducting stock, low-stock alerts |
| Finance | ✅ | Transactions, per-currency profit/loss, categories, invoices; PDF/Excel export Phase 3 |
| Vet & dairy company portals | 🟡 | Link/approval model in DB+RLS; dedicated UI + link requests Phase 3 |
| COWLY Market | ✅ | Categories, cart, order requests per seller, my orders, seller form → admin review; seller order management/favorites Phase 3 |
| Plans FREE/STARTER/PRO/ENTERPRISE | ✅ | Seeded; prices intentionally unconfigured 🔑 |
| Sham Cash manual QR payment flow | ✅ | Full flow incl. proof upload, pending, admin decision RPC; needs official QR/beneficiary/prices 🔑 |
| My Payments | ✅ | Lists own requests with status/rejection reason |
| Founder page أحمد الحرك | 🟡 | Page + admin editor; real photo/bio not invented 🔑 |
| Cow AI | ✅ | Rule-based over own authorized data + disclaimer; server-side function Phase 3 |
| Notifications (in-app + push) | 🟡 | Real list, mark-read, persisted preferences; push registration/scheduling still open |
| Offline mode + sync, no duplicates | 🟡 | SQLite queue for milk/health/cow; device testing pending |
| Bottom navigation + More | ✅ | 5 tabs + More services, all wired to real screens |
| Web admin /admin | 🟡 | All pages present, gated; CMS/media editing depth Phase 3 |
| Feature flags per plan | ✅ | Table + seed + admin list |
| PostgreSQL + RLS + storage + audit | ✅ | Applied to live project: 39 tables, RLS, buckets, API grants |
| Security (roles, private proofs, no self-activation) | ✅ | See SECURITY.md; staging RLS tests still needed |
| Tests | 🟡 | 15 shared-logic unit tests pass; typecheck shared+mobile+admin pass; device/E2E Phase 4 |
| APK/AAB/iOS build config | ✅ | EAS profiles; actual builds need Expo/store accounts 🔑 |
| GitHub repository | ✅ | Phase 1 pushed to github.com/qsaeywardh/cowly; Phase 2 pending owner review/push |
