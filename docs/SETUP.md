# COWLY Setup

## 1. Prerequisites
Node.js ≥ 20, npm, an Expo account (for EAS builds later), and a Supabase
account. For store release later: Google Play Console + Apple Developer.

## 2. Install
```bash
cd cowly
npm install
npm test
```

## 3. Create the Supabase project
1. Create a project at supabase.com (choose a region close to your users).
2. Apply migrations in order — either with the Supabase CLI:
   ```bash
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
   or paste each file in `supabase/migrations/` into the SQL editor in order
   (`202612140001`, `202612140002`, `202612140003`).
3. In Authentication settings: enable Email provider + email confirmations.

## 4. Environment variables (never commit real values)
- `apps/mobile/.env` from `apps/mobile/.env.example`:
  `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- `apps/admin/.env.local` from `apps/admin/.env.example`:
  `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`

The anon key is public by design; RLS is the security boundary. The
service-role key must never ship in the mobile app or admin client.

## 5. Make yourself platform admin
Register in the app first, then run once in the Supabase SQL editor
(replace the email with the owner's real account):
```sql
update public.profiles set role = 'platform_admin'
where id = (select id from auth.users where email = 'OWNER_EMAIL');
```

## 6. Owner content (required before real use)
In `/admin`: set plan prices (seeded unconfigured on purpose), upload the
official Sham Cash QR + beneficiary name + instructions, and fill/publish
the founder page (أحمد الحرك) with his real photo and bio.

## 7. Run
```bash
npm run mobile     # Expo dev server (scan QR with Expo Go / dev build)
npm run admin      # Next.js admin on http://localhost:3000/admin
```

## 8. Builds (EAS)
`apps/mobile/eas.json` defines development / preview (APK) / production
(AAB + iOS) profiles:
```bash
cd apps/mobile
npx eas build --profile preview --platform android      # APK for testing
npx eas build --profile production --platform android   # AAB for Google Play
npx eas build --profile production --platform ios       # needs Apple Developer
```
Before store submission: replace bundle id `com.cowly.app` if needed,
generate PNG icon/splash from `assets/logo.svg`, and prepare store listings.
