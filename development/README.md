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
