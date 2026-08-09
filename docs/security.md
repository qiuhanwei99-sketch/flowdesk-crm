# Security and RLS Verification

FlowDesk uses Supabase Row Level Security for every business table. Browser code uses only the project URL and publishable key; never add a service-role key to `.env.local` or the repository.

## Ownership boundary

Every business row has an `owner_id`. The migration applies policies requiring `owner_id = auth.uid()` for companies, contacts, deals, activities, and tasks. Deal stage history is read-only to its owner.

## Repeatable verification

With `.env.local` configured and Anonymous Sign-Ins enabled, run:

```bash
npm.cmd run verify:rls
```

The script creates two temporary anonymous users and one synthetic company per user. It checks that user B cannot read, update, or delete user A's company, while both users can read their own company. The script removes both company rows in a `finally` block and prints no credentials or user IDs.

Supabase retains the two anonymous authentication users created by each run. In a portfolio or learning project this is expected; remove them manually from **Authentication → Users** if needed.
