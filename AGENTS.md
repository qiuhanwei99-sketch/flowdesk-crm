# FlowDesk CRM Project Instructions

## Mission
Build and document FlowDesk CRM as a small but usable portfolio project for learning React, Supabase, GitHub, and Vercel workflows. Keep changes minimal, reviewable, secure, and free-tier compatible.

## Scope and Success Criteria
- Build a Chinese-language B2B sales CRM with a bilingual README.
- Support anonymous demo access and email/password accounts.
- Keep every user's business data isolated with Supabase Row Level Security.
- Cover companies, contacts, deals, activities, tasks, pipeline stages, dashboard metrics, demo data import, and reset.
- Verify local development, tests, production build, Supabase policies, and the deployed Vercel flow.
- Use synthetic data only; never commit credentials or real customer information.

## Working Agreements
- Restate the current goal and acceptance criteria before each implementation phase.
- Inspect relevant files, manifests, migrations, and tests before editing.
- Use the smallest coherent change and keep unrelated cleanup separate.
- Explain each phase in plain Chinese, give the user concrete operations, and wait at agreed checkpoints for external account actions or confirmation.
- Ask before expanding the approved feature scope, changing public interfaces, adding paid services, or changing authentication, permissions, or production data behavior.
- Record verified repository-specific lessons in docs/agent/lessons.md.

## Technical Stack
- React + TypeScript + Vite.
- Supabase Auth, Postgres, RLS, and Storage only if later approved.
- React Router for routes and TanStack Query for server state.
- React Hook Form + Zod for forms and validation.
- Tailwind CSS + shadcn/ui-style components, Lucide icons, Recharts, date-fns, and dnd-kit.
- Vitest + React Testing Library for automated tests.
- Use npm through npm.cmd and npx.cmd because PowerShell may block npm.ps1.
- Supabase development is cloud-first; do not require Docker or a local Supabase stack.

## Repository Structure
- Keep application code under src/ with app/, components/, features/, lib/, and types/ boundaries.
- Keep SQL migrations and Supabase configuration under supabase/.
- Keep architecture, setup, testing, security, and portfolio material under docs/.
- Keep UI components presentational; put Supabase access in feature data services or hooks.
- Do not scatter raw Supabase queries through page components.

## Data and Security Invariants
- Every business table must contain owner_id and enable RLS before client usage.
- Every policy must restrict access to owner_id = auth.uid() unless a reviewed function explicitly enforces the same boundary.
- Never expose or commit a Supabase service-role key. Browser code may use only the public/publishable key with RLS enabled.
- Store local secrets only in ignored .env.local; maintain .env.example with placeholders.
- Database changes must be represented by checked-in migrations; do not rely on undocumented dashboard-only edits.
- Demo seed and reset operations may affect only the current user's rows and must be idempotent or explicitly confirmed.
- Use synthetic Chinese sample data and CNY values.

## UX Requirements
- Chinese UI; use English identifiers and a bilingual README.
- Provide loading, empty, error, retry, success, validation, and destructive-action confirmation states.
- Keep layouts responsive and keyboard-accessible.
- Pipeline stages: new, qualified, proposal, negotiation, won, lost.
- Dragging a deal must persist the stage and recover gracefully if the mutation fails.
- Use clear terminology: 客户公司、联系人、商机、跟进活动、任务、销售管道。

## Commands and Verification
- Install: npm.cmd install
- Development: npm.cmd run dev
- Lint: npm.cmd run lint
- Type check: npm.cmd run typecheck
- Tests: npm.cmd run test:run
- Build: npm.cmd run build
- Supabase CLI: npx.cmd supabase ...
- Before completion run focused checks plus the broadest practical project check, and report exact commands and outcomes.
- If no hooks exist, report HOOKS_NOT_CONFIGURED; CI checks remain authoritative once configured.

## Git and Release
- Keep commits small and use Conventional Commits such as feat:, fix:, docs:, and chore:.
- Do not commit .env, .env.local, credentials, generated secrets, or real personal data.
- Public release target is GitHub plus Vercel Hobby and a Supabase free project.
- Do not buy a domain, enable paid usage, or publish personal data without explicit approval.
- README must explain the free-tier inactivity pause and required environment variables.

## Definition of Done
- Requested behavior works locally and on the deployed preview.
- RLS isolation has been checked with two user contexts or an equivalent documented test.
- Lint, type check, tests, and production build pass.
- Documentation and portfolio materials are updated.
- Diff is focused and reversible; remaining risks and rollback steps are reported.

## Compatibility
For Claude Code compatibility, the repository root may contain CLAUDE.md with only @AGENTS.md.
