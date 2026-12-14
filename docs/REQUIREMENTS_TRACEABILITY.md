# Requirements Traceability — honest status after Phase 1

Legend: ✅ implemented in code · 🟡 foundation/partial · ⏳ not yet · 🔑 needs owner input

| Requirement | Status | Notes |
|---|---|---|
| Real Android/iOS app, no WebView | ✅ | Expo/React Native, Expo Router |
| Identity: colors, glass, dark/light, fonts, logo | ✅ | Palette + glass cards + SVG logo; PNG icon still to generate |
| Splash + 3-screen onboarding, persisted | ✅ | AsyncStorage completion flag |
| Auth: email/password, reset, verification | 🟡 | Screens + Supabase Auth wired; needs live project 🔑 |
| 7 user roles, per-role permissions | 🟡 | Roles in DB + RLS; per-role home variants in Phase 2 |
| Home dashboard + quick actions | 🟡 | Real counts when configured; customization later |
| Cow management (list/search/detail/add) | 🟡 | Core flows; photo upload + edit/archive UI Phase 2 |
| Milk production (morning/evening, totals) | 🟡 | Quick entry + summary; bulk entry/charts/reports Phase 2 |
| Vet care, breeding, feed, finance | 🟡 | Schema + screens with honest empty states; forms Phase 2 |
| Vet & dairy company portals | 🟡 | Link/approval model in DB+RLS; dedicated UI Phase 2 |
| COWLY Market | 🟡 | Categories + published listing; seller/cart/orders Phase 3 |
| Plans FREE/STARTER/PRO/ENTERPRISE | ✅ | Seeded; prices intentionally unconfigured 🔑 |
| Sham Cash manual QR payment flow | ✅ | Full flow incl. proof upload, pending, admin decision RPC; needs official QR/beneficiary/prices 🔑 |
| My Payments | ✅ | Lists own requests with status/rejection reason |
| Founder page أحمد الحرك | 🟡 | Page + admin editor; real photo/bio not invented 🔑 |
| Cow AI | ⏳ | Screen + guardrails defined; engine Phase 3 |
| Notifications (in-app + push) | 🟡 | Tables + screen; push registration/scheduling Phase 2 |
| Offline mode + sync, no duplicates | 🟡 | SQLite queue + idempotency implemented; device testing pending |
| Bottom navigation + More | ✅ | 5 tabs + More services |
| Web admin /admin (dashboard/users/farms/products/subscriptions/payments/cms/founder/flags) | 🟡 | All pages present, gated; CMS/media editing depth Phase 3 |
| Feature flags per plan | ✅ | Table + seed + admin list |
| PostgreSQL + RLS + storage + audit | ✅ | Migrations; must be applied to a real project 🔑 |
| Security (roles, private proofs, no self-activation) | ✅ | See SECURITY.md; staging RLS tests still needed |
| Tests | 🟡 | 8 shared-logic unit tests pass; device/E2E tests Phase 4 |
| APK/AAB/iOS build config | ✅ | EAS profiles; actual builds need Expo/store accounts 🔑 |
| GitHub repository / publishing | ⏳ | Intentionally not done — awaiting owner approval |
