# Custom Membership V1

This directory is an isolated development implementation of a reusable Framer membership and private client portal. Existing static HTML on the repository main branch remains unchanged.

## Local test

Use Node 22 and Java 21. From this directory:

```sh
npm install
npm test
```

The script starts a local Firestore emulator with the synthetic `demo-membership` project. It needs no live credentials and does not deploy. The tests intentionally fail if the emulator is absent. A GitHub Actions job is configured to run these same checks.

See `docs/SCHEMA.md` for the initial document model and `docs/BASELINE.md` for scope and legacy findings. This is a development draft, not a completed production membership system. Do not deploy until the full suite passes and the real project's current database, rules and authentication configuration have been reviewed.

## Reusable code components

`src/membership.ts` provides authenticated sessions, a verified membership listener, registration/recovery, membership requests and server-only content reads. `src/Portal.tsx` provides the account and gated-content UI. `framer/Membership.tsx` exposes configurable Framer properties. See `docs/FRAMER-INSTALL.md` for the development install procedure; the Framer adapter requires live preview validation.

Run `npm run typecheck` to check the SDK and React UI. The Framer runtime/adapter itself is intentionally not part of that standalone TypeScript check.

The workspace and administration views cover the initial text submission workflow, private review, assignments, member approval and direct article publishing. They are not yet a complete CMS integration or dynamic multi-field form builder.
