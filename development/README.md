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

The workspace and administration views cover the initial private submission workflow, private review, assignments, member approval and direct article publishing. Live CMS integration and editor validation remain pending.

`npm run build:framer` bundles the Framer adapter and companion sources into `dist/Membership.js` using official version-pinned Firebase browser modules. CI publishes the bundle as a build artifact, not as a live site.

## Browser integration validation

Run `npx playwright install chromium`, then `npm run test:e2e`. The suite starts local Auth and Firestore emulators, seeds exclusively synthetic users and records, launches a local React preview, and checks authenticated access, private submission and admin review. The test runner refuses to initialize the admin SDK unless both localhost emulator environment variables are set. Nothing deploys.

Configurable submission fields support short/long text, dropdown, checkbox and date, with server-validated type, required and length constraints plus immutable submission field snapshots. The structured-form suite is part of the emulator checks.

The CMS starter adapter lives in `framer-plugin/Publisher.tsx`, paired with the public-only catalog projection in `src/catalogSync.mjs`. It requires a real managed collection and editor-side testing; see `docs/PUBLISHING.md`.

### Actual BSH Framer component
The build also emits `dist/BSHMembership.tsx`, the native JSX component format that rendered in the original BSH Framer editor. Copy into a code component named `BSHMembership.tsx` and supply the selected Firebase web app's public configuration in the component controls. Keep all four routes drafts while using staging. `scripts/staging-fixtures.mjs` defaults to a dry run and refuses production; see the punch list for the remaining authorization and validation gate.
