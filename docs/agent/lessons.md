# Repository Lessons

## 2026-08-09

- Symptom: `npx.cmd supabase --version` attempted to install `supabase@2.113.0` but failed with `No matching Supabase CLI binary package found for win32-x64`.
- Root cause: the current Windows + Node 24 environment does not receive a matching Supabase CLI binary through the npm wrapper, and no Scoop, Chocolatey, or Winget package manager is available.
- Minimal fix: keep the migration in `supabase/migrations/` and apply it through the Supabase Dashboard SQL Editor; do not install an unverified system-wide binary.
- Verification command: `npx.cmd supabase --version` (failure reproduced and recorded).
- Prevention rule: check CLI availability before depending on `supabase db push`; use the checked-in SQL migration as the source of truth when the CLI is unavailable.
- Verification: once anonymous sign-ins are enabled in Supabase Authentication settings, `signInAnonymously()` succeeds and the authenticated RLS role can call `seed_demo_data()`.
- Data-shape note: Supabase relationship selects may be typed as an array without generated database types even when the deployed foreign-key relationship returns one object. Normalize the related company name at the data-service boundary instead of making page components handle either shape.
- UX note: use an application-owned confirmation dialog for destructive CRM actions. It is accessible, styled consistently, and avoids relying on browser-native confirmation behavior during automated verification.
- Task verification: task mutations should invalidate the shared `crm-workspace` query so the sidebar count, dashboard metric, task list, and completion rate refresh together after a status change.
- RLS verification: `scripts/verify-rls.mjs` creates two anonymous sessions with the public key and proved that cross-user select, update, and delete on `companies` return no rows while own-row reads succeed. The script cleans up its company rows in `finally`; anonymous Auth users remain by design.
- Release readiness: GitHub Actions is configured to run the same lint, typecheck, test, and build commands used locally. The local `gh` session may expire independently of the Git repository; check `gh auth status` before attempting to create a remote or push.
