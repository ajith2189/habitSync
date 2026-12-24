# CLAUDE.md

Persistent development instructions for HabitSync. Source of truth for Claude Code.

## Project Overview

HabitSync is an accountability-partner habit tracker built on SAP CAP (Node.js) with SQLite persistence and an OData V4 API. Two users share a habit and track daily completions together.

## Architecture

```
db/schema.cds            → Domain model (namespace habitSync, 5 entities)
srv/catalog-service.cds  → CatalogService projection + 3 unbound actions
srv/catalog-service.js   → All business logic (cds.ApplicationService subclass)
srv/lib/auth.js          → getCurrentUser(req) helper (exists but unused — see Known Issues)
app/                     → Vanilla HTML/CSS/JS frontend (no UI5, no React)
docs/                    → Project documentation (mostly empty placeholders)
```

**Data flow:** CDS schema → CDS service projection → JS handler class → SQLite.

## Entities and Associations

| Entity | Key | Aspect | Associations |
|---|---|---|---|
| User | UUID | managed | — |
| Habit | UUID | managed | owner → User |
| HabitMember | UUID | — | habit → Habit, user → User |
| Invitation | UUID | — | habit → Habit |
| Completion | UUID | — | habit → Habit, user → User |

## Service Actions

- `acceptInvitation(token: String)` — Validate token, check 7-day expiry, create HabitMember, mark invitation ACCEPTED.
- `habitCompletion(habit_ID: UUID)` — Toggle today's Completion record (create or delete). Date uses Europe/Berlin timezone.
- `getHabitStats(habit_ID: UUID)` — Returns completionPercentage, currentStreak, longestStreak, totalCompletions.

## Key Business Rules

- **Max 2 members per habit** — enforced in both `CREATE HabitMembers` and `acceptInvitation`.
- **Invitation expiry** — 7 days from `createdAt`.
- **Completion toggle** — `habitCompletion` creates or deletes (not idempotent create).
- **Habit duration** — `targetDays` (default 21, range 21-365; 66 = automaticity). `startDate` is set by the server on create and cannot be changed. Owner may extend `targetDays`.
- **Completions are write-protected** — direct CREATE/UPDATE on `Completions` is rejected (405); only `habitCompletion` records them, always for today and the caller, so the history is trustworthy proof.
- **UI rationale** — every important UI decision is justified in `docs/ui-psychology.md`; add a row when adding a feature.
- **Ownership** — Only habit owner can update a habit (checked in `before UPDATE Habits`).

## Authentication

Password auth with scrypt. `POST /auth/register|login|set-password|change-password` (`srv/lib/auth-routes.js`) issue an HMAC-signed session token (`srv/lib/sessions.js`, needs `SESSION_SECRET` in production); the CAP middleware (`srv/lib/password-auth.js`) accepts `Bearer <token>` or Basic with the real password. Password fields are excluded from the `Users` projection. Accounts created before passwords existed have no hash and claim one through `set-password` on first sign-in. Tests (`NODE_ENV=test`) keep CAP mocked auth; set `HABITSYNC_MOCK_AUTH=true` for password-free local development. Auth checked programmatically: `req.user.id` → email `{username}@example.com` → User entity lookup.

## Development Commands

```bash
cds watch                # Dev server with live reload (OData at /odata/v4/catalog, frontend at /)
cds deploy --to sqlite   # Deploy CDS schema to local SQLite
```

Dependencies are globally installed (`npm i -g @sap/cds-dk`). No local `node_modules` or `package-lock.json`. See Known Issues.

## Development Rules

1. **Read before writing.** Inspect relevant files and understand existing patterns before making changes.
2. **Reuse what exists.** Follow established conventions: CQL fluent API, before-hooks for validation, on-handlers for actions, same error message style.
3. **No unnecessary dependencies.** Do not add packages, frameworks, or architectural layers unless the task requires it and I approve.
4. **No breaking API changes** without explicit approval. Existing OData entity sets, action signatures, and response shapes must remain stable.
5. **Incremental implementation.** Small, reviewable steps — not large rewrites.

## Development Workflow

For every new feature or significant change:

1. Inspect the relevant files and understand the current state.
2. Explain your implementation approach in plain terms.
3. Present a short implementation plan (what changes, which files, in what order).
4. **Wait for my approval** before making significant changes.
5. Implement incrementally.
6. Run available tests (if any exist — see Testing).
7. Report: which files changed, what was added/modified, test results.

## Safety Rules

- **Never overwrite existing work** without approval.
- **Never delete files** or reset Git changes.
- **Never run destructive database operations** (`DROP`, `DELETE FROM` on tables, `cds deploy` to overwrite) without approval.
- **Never expose secrets** or modify `.env` / credential files.
- **Never commit, push, or deploy** without my explicit approval.
- **Preserve the current Git branch** and any existing uncommitted changes.

## Security Rules

- Every data-write handler (CREATE, UPDATE, DELETE) must verify the caller is authenticated and authorized (ownership or membership).
- Never assume frontend restrictions provide backend security.
- Review all data access for proper row-level filtering — users should only see their own data.
- Flag security vulnerabilities before implementing new features near affected code.
- Invitation tokens must be unpredictable. Any new token generation must use `crypto.randomUUID()` or equivalent.

## Testing

```bash
npm test    # Jest + @cap-js/cds-test, runs against in-memory SQLite ([test] profile)
```

- Tests are in `test/catalog-service.test.js` (30 tests covering CRUD, security, actions, data isolation).
- Never claim tests passed without actually running them.
- When adding functionality, include appropriate tests.
- Tests use in-memory SQLite via the `[test]` CDS profile — they do not touch `db.sqlite`.

## Known Outstanding Issues

### Still open
- One app-wide timezone (default `Europe/Berlin`), not per user. Set `APP_TIMEZONE` (backend, `srv/lib/dates.js`) and `VITE_APP_TIMEZONE` (frontend build, `frontend/src/lib/dates.ts`) to the same value.
- No password reset or email verification (no email service). A legacy account without a password can be claimed by whoever signs in first.
- No CI/CD, no linting. Deployment: Docker + Caddy on a VM, see `docs/DEPLOYMENT.md`.
- Database schema changes (Phase 4) have not been migrated to `db.sqlite` — run `cds deploy --to sqlite` to apply. Backup exists at `db.sqlite.backup`.

### Resolved
- ~~No CDS-level `@requires`~~ → `@requires: 'authenticated-user'` on CatalogService.
- ~~No DELETE handlers~~ → `before DELETE` on all 5 entities with ownership/membership checks.
- ~~HabitMember creation unguarded~~ → Only habit owner can add members.
- ~~Client-generated invitation tokens~~ → Server-side `crypto.randomUUID()`.
- ~~No row-level filtering~~ → `before READ` on all entities restricts data to accessible records.
- ~~`auth.js` unused~~ → `getCurrentUser()` imported and used throughout.
- ~~Invitation status free-form String~~ → `InvitationStatus` enum.
- ~~No Composition relationships~~ → Habit composes HabitMembers and Invitations.
- ~~No unique constraints~~ → `@assert.unique` on HabitMember, Completion, Invitation.
- ~~Zero dependencies in package.json~~ → `@sap/cds`, `@cap-js/sqlite`, test tooling added.
- ~~Corrupted style.css~~ → Heredoc wrapper removed.
- ~~No tests~~ → 30 tests covering CRUD, security, actions, data isolation.
