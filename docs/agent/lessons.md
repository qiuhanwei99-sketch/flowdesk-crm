# Repository Lessons

## 2026-08-09

- Symptom: `npx.cmd supabase --version` attempted to install `supabase@2.113.0` but failed with `No matching Supabase CLI binary package found for win32-x64`.
- Root cause: the current Windows + Node 24 environment does not receive a matching Supabase CLI binary through the npm wrapper, and no Scoop, Chocolatey, or Winget package manager is available.
- Minimal fix: keep the migration in `supabase/migrations/` and apply it through the Supabase Dashboard SQL Editor; do not install an unverified system-wide binary.
- Verification command: `npx.cmd supabase --version` (failure reproduced and recorded).
- Prevention rule: check CLI availability before depending on `supabase db push`; use the checked-in SQL migration as the source of truth when the CLI is unavailable.
