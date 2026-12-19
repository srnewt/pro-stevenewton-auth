# Custom Membership punch list — execution tracker

Baseline: 46 tasks from the authorized project blueprint. Branch: `custom-membership-v1`. Production is untouched. **Validated** means the named development acceptance check has passed, not production deployed; **Drafted** means code or design exists but its full acceptance check is pending.

| ID | Task | Status | Current evidence / next gate |
|---|---|---|---|
| 01.01 | Inventory original project | Partial | Pinned GitHub source recovered; Vercel deployed commit and Firebase users still unverified. |
| 01.02 | Development branch and backup | Validated | Separate branch and pinned rollback commit; no main merge. |
| 01.03 | Project boundaries | Drafted | Stable site ID, synthetic demo project and separate unrelated projects documented; real environment pending. |
| 01.04 | Test harness | Validated (CI) | GitHub Actions emulator checks; local tools not required for CI. Browser integration in progress. |
| 02.01 | Firestore schema | Drafted | Site, membership, profile, content, form and private work structures; multi-field forms pending. |
| 02.02 | Enable Firestore safely | Blocked | Firebase console access and existing rules/location review required. |
| 02.03 | Migrate authentication | Drafted | Auth SDK and flows built; verify existing real accounts later. |
| 02.04 | Bootstrap admin | Drafted | Trusted dry-run-by-default script; owner identity and explicit production approval required. |
| 02.05 | Memberships | Validated (rules) | Tier/status/expiry and admin-only changes tested. |
| 02.06 | Deny-by-default rules | Validated (rules) | Expanded emulator suite passed; production rule merge/audit pending. |
| 02.07 | Public index vs private body | Validated (rules) | Direct read, field allowlist and published catalog tests passed. |
| 02.08 | Account privacy | Validated (rules) | Verified email, own profile and cross-user/cross-site isolation tested. |
| 02.09 | Security lifecycle | Partial | Revocation tests and cutover notes; full export/erasure/retention procedures remaining. |
| 03.01 | Shared SDK | Drafted | Typed React/Firebase client, server reads; Framer compatibility gate. |
| 03.02 | Login/registration | Drafted | Source built; email and existing-user workflows not live tested. |
| 03.03 | Recovery/account | Drafted | Reset, logout, profile editing and status; email flow pending. |
| 03.04 | Access gate | Drafted | Verified state + server rules tests; integration checks pending. |
| 03.05 | Secure content | Drafted | Plain-text server rendering, not rich HTML; integration checks pending. |
| 03.06 | Membership status/navigation | Drafted | Status and tier view; Framer nav integration pending. |
| 03.07 | Component portability | Drafted | Framer controls and ESM bundle build; live editor test required. |
| 04.01 | CMS-free publishing | Drafted | Private body and catalog atomic write, administrator text editor. |
| 04.02 | Framer CMS catalog | Drafted | Safe projected metadata schema; actual collection and detail template need pilot editor. |
| 04.03 | Framer publishing plugin | Drafted | Authenticated CMS adapter and safe preview/apply helper; actual starter plugin installation pending. |
| 04.04 | Notion mapping | Drafted | Private authoring mapping described; no source database chosen. |
| 04.05 | Manual Notion publisher | Not started | Optional local trusted publishing workflow. |
| 04.06 | Edits/access changes | Partial | Stable IDs, drafts and private/public controls; revision and purge workflows pending. |
| 04.07 | Assets and embeds | Partial | Plain text prevents unsafe rich embed rendering; private media intentionally unavailable. |
| 05.01 | Private workspace | Drafted | Owner-only views; integration checks pending. |
| 05.02 | Submission form | Partial | Bounded structured form builder drafted; expanded rule tests running. |
| 05.03 | My submissions | Drafted | Draft/submitted/reviewed views; rules tested. |
| 05.04 | Assignments | Drafted | Admin create/complete, owner read; rules tested. |
| 05.05 | Private feedback | Drafted | Admin feedback linked to same-owner submission; rules tested. Replies pending. |
| 05.06 | Submission inbox | Drafted | Per-member work and review; advanced filtering pending. |
| 05.07 | Attachment interface | Deferred | No file uploads approved; no binary storage implemented. |
| 06.01 | Admin dashboard | Drafted | Member, form, content and private-work tools; pilot styling/access testing pending. |
| 06.02 | Member administration | Drafted | Approval, tier, suspension, revocation and expiry; emulator rules pass. |
| 06.03 | Security/abuse tests | Validated (rules) | 11 initial expanded test cases passed; further integration checks pending. |
| 06.04 | Workflow/accessibility tests | Partial | TypeScript passes; synthetic browser suite in progress; accessibility and live device checks pending. |
| 06.05 | Domain cutover | Blocked | Current host and auth domain review required; DNS change not authorized. |
| 06.06 | Installation/handover | Drafted | Build/readme/install/cutover documentation started; pilot verification pending. |
| 06.07 | Pilot/production approval | Blocked | No live deployment until permissions and acceptance checks verified. |
| 07.01 | Secure file storage | Deferred | Billing not approved. |
| 07.02 | Upload/download | Deferred | Billing not approved. |
| 07.03 | Stripe billing | Deferred | Excluded from release. |
| 07.04 | Backend hosting | Deferred | No added paid infrastructure. |
| 07.05 | Automated workflows | Deferred | After manual workflow and pilot validation. |

Publishing progress: CMS-safe catalog projection and guarded managed-collection sync helper drafted, with pure unit tests; actual Framer CMS plugin installation and Notion connector remain pending.
