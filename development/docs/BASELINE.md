# Custom Membership — development baseline

Pilot site: `bsh.stevenewton.me`. Stable application site ID: `bsh-personal`. The existing production deployment is untouched.

## Legacy snapshot
- `srnewt/pro-stevenewton-auth`, main, commit `f426640c7f891b1160de3dfebb4e34bbb30f6f80` (`final`, 2025-08-31). This pinned commit is the rollback/reference point. Actual deployed Vercel commit remains to be verified.
- The repository's `index.html` implements Firebase email/password sign-in, signup and password reset. `admin.html` stores member approvals and tiers in browser localStorage: this is not a server authorization mechanism. The legacy code contains no Firestore rules or emulator tests.
- The existing Firebase Auth project is to be preserved. All membership status imports must be reconciled against an owner-approved list, not trusted from localStorage.
- Branch `custom-membership-v1` contains the new implementation without merging into main. No actual production writes, DNS changes or billable upgrades are permitted.

## Boundaries
- First release: Firestore + Firebase Auth + reusable Framer code components. No private uploads, Stripe, paid infrastructure, or privileged secrets in browser code.
- Development uses the isolated local `demo-membership` emulator. Reviewed rules may be applied to the separately provisioned staging project after verifying its identity and no-cost plan; never deploy them to production without release approval.
- Initial admin is provisioned through a trusted operator workflow, never through a self-selected client role.
- Confirm existing Firebase database status, region if unprovisioned, administrator identity, and Framer editor access before pilot deployment.
- Unrelated or sensitive future sites must be configured in separate Firebase projects.

## Status
- Legacy source inventory: completed for repository; deployed-state inventory pending.
- Development branch: created.
- Core Firestore schema and deny-by-default rules: draft.
- Isolated emulator test suite: drafted; execution must be verified before pilot use.
- GitHub Actions first emulator run succeeded: 8 test cases passed, 0 failed. Existing production systems were not used in that run.
- React membership client and Framer adapter: implemented as initial source drafts; TypeScript validation and live Framer compatibility still pending.
- Second GitHub Actions run: emulator security suite passed again, and React membership SDK/UI TypeScript check passed.
- Added private workspace, text submission, member review, assignment, feedback and direct content/form administration drafts; expanded test coverage. These changes require another CI run and live pilot testing.
- Third CI run: 11 Firestore rules test cases and SDK/UI TypeScript validation passed. Next: single-file Framer bundle and synthetic end-to-end browser test harness.
- Single-file Framer bundle build and artifact upload succeeded after module-name collision repair. Auth browser test reached protected content, then timed out locating the workspace form; explicit accessible labels and diagnostic reporting added. Structured configurable forms and immutable answer snapshots are now drafted, pending expanded rules and integration validation.
- Expanded structured-form test exposed Firestore's 1,000-expression evaluation cap when the previously validated field definition was being revalidated on each submission. Removed that redundant check while retaining server validation of each answer, exact published-form equality on creation and immutable snapshots on update. Added a maximum-size form test.
- The first optimization passed the normal typed-form workflow but the maximum 6-by-8 dropdown definition exceeded Firestore's expression limit. Constrained V1 to five questions/four options per dropdown, optimized repeated field and membership expressions, and updated the maximum-size test. The restriction is a conservative initial Spark-compatible design, not a permanent product limit.
- Revised the maximum-choice schema validation to a single bounded joined-list check with round-trip equality, instead of evaluating each option independently. Added negative tests for malformed and duplicate options. Continue treating the maximum-size test as an explicit gate.
- The full rules suite (15 cases), catalog sync suite (4 cases), TypeScript validation and single-file bundle all passed on commit `13aa8fc8f507958b52673272adcb7603546cca05`. The browser test completed all business actions through successful admin review; its last assertion matched both the reviewed label and a dropdown option with identical text. Scoped the assertion to the actual status label; rerun required.

## Green checkpoint

Commit `8ea8133d07e9c9577fd77716bc165ac09ef5d9ff`: [GitHub Actions run 50535822406](https://github.com/srnewt/pro-stevenewton-auth/actions/runs/50535822406) completed successfully: 15 Firestore security cases, four CMS catalog sync unit cases, TypeScript, portable Framer bundle, and one Chromium end-to-end workflow (sign-in, eligible premium read, owner submission, non-admin denial, other-member tier/record denial, scoped admin review). No live Firebase or Framer project was changed. Component artifact `framer-membership-component` is available in that run. Actual Framer host compatibility, recovery/registration email flows, live Firebase configuration, and pilot launch remain unverified.

## Integration checkpoint — December 19

- Access to the actual pilot Framer editor and its connected custom domain verified; production project left unchanged. An isolated duplicate of the personal pilot was created for integration testing. No publish action was taken.
- Production Firebase project inspected read-only: five existing authentication users, email/password enabled, designated initial administrator appears among existing accounts. Do not change existing users or credentials. Email verification and actual sign-in remain untested.
- Existing Auth authorized domains include the former pilot domain and legacy deployment domain; current pilot domain is not present. Preserve existing authorizations; add current/staging domains only in the appropriate reviewed environment.
- No production Firestore database exists. An independent Firebase staging project was created, without optional analytics, Gemini or developer-program enrollment; web app registration was initiated. Staging Firestore and authentication setup remain pending. No billing upgrade was approved or initiated.
- The local connection failed during creation of the Framer code file. On resume verify existing staging app/file before retrying. Do not duplicate the staging resources or assume that registration/code creation succeeded.
