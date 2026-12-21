# Custom Membership punch list — execution tracker

Baseline: 46 tasks from the authorized project blueprint. Branch: `custom-membership-v1`. The root website stevenewton.me, live BSH publish, production Firebase and existing accounts are untouched. The original BSH Framer project now has unpublished draft pages. **Validated** means the named development acceptance check has passed, not production deployed; **Drafted** means code or design exists but its full acceptance check is pending.

| ID | Task | Status | Current evidence / next gate |
|---|---|---|---|
| 01.01 | Inventory original project | Partial | Pinned source recovered; Framer pilot/domain and existing Firebase Auth verified read-only (five accounts, email/password). Vercel deployed commit still unverified. |
| 01.02 | Development branch and backup | Validated | Separate branch and pinned rollback commit; no main merge. |
| 01.03 | Project boundaries | Drafted | Owner clarified the original BSH Framer project is the pilot; root website must remain untouched. Four original-project pages are drafts and use isolated staging only. |
| 01.04 | Test harness | Validated (CI) | GitHub Actions emulator checks; local tools not required for CI. Chromium workflow passed. |
| 02.01 | Firestore schema | Drafted | Site, membership, profile, content, form and private work structures and bounded structured forms; staging database provisioned and locked-down rules deployed; staging site root and one synthetic unverified Auth identity seeded; verified roles/content pending. Guarded staging-only fixture seed now implements synthetic roles and content; emulator dry-run/idempotence test passed. |
| 02.02 | Enable Firestore safely | Partial | Existing production project has no Firestore database. Staging Firebase web app verified; Standard Firestore nam5 created in locked mode on Spark, reviewed rules published successfully. Production remains untouched. |
| 02.03 | Migrate authentication | Drafted | Auth SDK and flows built; existing five accounts and email/password provider confirmed. Real staging email/password sign-in and unverified-user gate passed in original Framer preview; existing production accounts were not used. |
| 02.04 | Bootstrap admin | Drafted | Trusted dry-run-by-default script; owner designated an existing account confirmed in Firebase. Email verification and explicit production approval still required. |
| 02.05 | Memberships | Validated (rules) | Tier/status/expiry and admin-only changes tested. |
| 02.06 | Deny-by-default rules | Validated (rules) | Expanded emulator suite passed; exact tested rules verified by clipboard comparison and published to staging; production rule audit pending. |
| 02.07 | Public index vs private body | Validated (rules) | Direct read, field allowlist and published catalog tests passed. |
| 02.08 | Account privacy | Validated (rules) | Verified email, own profile and cross-user/cross-site isolation tested. |
| 02.09 | Security lifecycle | Partial | Revocation rules tests and documented scoped export/erasure/retention operator procedures; actual retention duration and trusted operator execution remain pending. |
| 03.01 | Shared SDK | Validated (Framer preview) | Typed React/Firebase client and server reads; native Framer adapter now renders successfully on actual BSH draft pages. |
| 03.02 | Login/registration | Drafted | Real staging sign-in, wrong-password denial, email-verification gate and account creation view confirmed; delivery of signup email and real production accounts not tested. |
| 03.03 | Recovery/account | Drafted | Real Framer preview logout and password reset UI passed; actual recovery email delivery and verified profile/account workflows pending. |
| 03.04 | Access gate | Drafted | Anonymous access to account, workspace, admin and secure-content pages prompts sign-in; unverified account denied; authorized/denied verified-role tests pending. |
| 03.05 | Secure content | Drafted | Plain-text server rendering, not rich HTML; integration checks pending. |
| 03.06 | Membership status/navigation | Drafted | Status and tier view; Framer nav integration pending. |
| 03.07 | Component portability | Validated (Framer preview) | Actual BSH original project BSHMembership.tsx recognized, placeable and rendered successfully using tested body + matching named native JSX adapter. Four staging-backed drafts, 390px account layout rechecked. Native BSHMembership.tsx artifact now emitted automatically from tested core; build passed. |
| 04.01 | CMS-free publishing | Drafted | Private body and catalog atomic write, administrator text editor. |
| 04.02 | Framer CMS catalog | Drafted | Safe projected metadata schema; actual collection and detail template need pilot editor. |
| 04.03 | Framer publishing plugin | Drafted | Authenticated CMS adapter and safe preview/apply helper; actual starter plugin installation pending. |
| 04.04 | Notion mapping | Drafted | Private authoring mapping described; no source database chosen. |
| 04.05 | Manual Notion publisher | Validated (unit tests) | Offline JSON export preview, explicit public-body confirmation, stable IDs and isolated staging-only apply implemented; no live Notion database selected. |
| 04.06 | Edits/access changes | Partial | Stable IDs, drafts and private/public controls; revision and purge workflows pending. |
| 04.07 | Assets and embeds | Partial | Plain text prevents unsafe rich embed rendering; private media intentionally unavailable. |
| 05.01 | Private workspace | Drafted | Owner-only view and cross-user isolation validated in synthetic browser workflow. |
| 05.02 | Submission form | Validated (emulator browser/rules) | Required text/dropdown, draft, submission, typed-answer validation passed; live Framer verified-role workflow pending. |
| 05.03 | My submissions | Drafted | Draft/submitted/reviewed views; synthetic submit/review workflow passed. |
| 05.04 | Assignments | Validated (emulator browser/rules) | Administrator assignment and owner display verified; completion rules tested; live Framer verified-role workflow pending. |
| 05.05 | Private feedback | Validated (emulator browser/rules) | Admin feedback on same-owner submission and member display passed; replies and live Framer verification pending. |
| 05.06 | Submission inbox | Drafted | Per-member work and review; advanced filtering pending. |
| 05.07 | Attachment interface | Deferred | No file uploads approved; no binary storage implemented. |
| 06.01 | Admin dashboard | Drafted | Member, form, content and private-work tools; pilot styling/access testing pending. |
| 06.02 | Member administration | Validated (emulator browser/rules) | Verified-user request, pending approval, admin activation/tier assignment and member revocation passed; suspension/expiry rules passed; live Framer verified-role workflow pending. |
| 06.03 | Security/abuse tests | Validated (rules) | 15 rules cases and browser access-denial workflow passed; full live audit pending. |
| 06.04 | Workflow/accessibility tests | Partial | TypeScript and CI browser pass; actual Framer sign-in, wrong password, logout, verification gate and 390px responsive check pass. Verified-role/email-delivery/accessibility testing pending. |
| 06.05 | Domain cutover | Blocked | Framer pilot custom domain connected; Firebase authorized domains still include old subdomain, not current one. No DNS or Auth-domain edits made; Actual BSH original Framer project authorized for edits; release still gated by successful tests. |
| 06.06 | Installation/handover | Drafted | Real BSH installation instructions, operator runbook and lifecycle procedures updated; verified-role staging and final production handover pending. |
| 06.07 | Pilot/production approval | Blocked | Original BSH project integration working against separate staging. Google Cloud Shell requests persistent credential authorization to provision verified synthetic test identities; not granted. A staging-only seed script is ready and validated in emulators. Production release blocked by remaining acceptance checks. |
| 07.01 | Secure file storage | Deferred | Billing not approved. |
| 07.02 | Upload/download | Deferred | Billing not approved. |
| 07.03 | Stripe billing | Deferred | Excluded from release. |
| 07.04 | Backend hosting | Deferred | No added paid infrastructure. |
| 07.05 | Automated workflows | Deferred | After manual workflow and pilot validation. |

Publishing progress: CMS-safe catalog projection and guarded managed-collection sync helper validated in unit tests; manual Notion-export staging publisher validated in unit tests; actual Framer CMS plugin installation, live importer apply and Notion connector remain pending.

### Validated development checkpoint

[Successful validation run 50535822406](https://github.com/srnewt/pro-stevenewton-auth/actions/runs/50535822406) — tested commit `8ea8133d07e9c9577fd77716bc165ac09ef5d9ff`: 15 Firestore security tests, four catalog sync tests, one Chromium end-to-end scenario, TypeScript and Framer component build all passed. Framer bundle is in the run artifacts and retained on the development branch at `development/dist/Membership.js` (artifact ZIP SHA-256 `fc060b32f08779f5e05b41db99ca7f8bb87c483f47e3760479dcb4554cafa0df`, verified against GitHub). The isolated browser scenario verified synthetic sign-in, premium retrieval, private submission, wrong-tier and cross-user denial, and administrator review, not a real pilot installation or all possible workflows. The current V1 form constraint is five questions, four choices per dropdown. No real users or client content were used.

### Integration checkpoint — December 19

Read-only production baseline audit confirmed five existing Firebase Auth accounts and email/password provider, no Cloud Firestore database, and an old custom domain authorization. An isolated Framer duplicate and separate Firebase staging project were created; no custom production domain was attached to the duplicate. Staging app registration and Framer code-file creation were initiated but were not verified before the local connection became unavailable. Do not create duplicates on resume: inspect existing staging resources first. No production users, settings, rules, billing, DNS, or published Framer pages were modified. Next: verify staging app/code file, configure free Firestore in locked mode, enable staging Auth, install tested bundle, deploy reviewed rules only to staging, seed synthetic members, then execute live staging integration tests.

### Staging provisioning checkpoint — December 19 (20:10 CST)

Confirmed Firebase staging project `bsh-membership-staging` on Spark ($0), registered web app, created empty Standard Firestore database in locked mode (nam5), pasted the exact tested 10,997-character rules file and confirmed equality by selecting/copying back; Firebase console reported successful publication. Framer duplicate `F8RjW9Ft41QWjTFM2OhL` has `BSHMembership.tsx` code file; the tested bundle is downloaded and retained at commit `f27d4a9abb7c536586cb1278101b212f7c1d0ac6`, with ZIP digest confirmed. No component import was verified because the browser connection dropped. Next: enable staging email/password authentication, install bundle in duplicate code file, create isolated test page and synthetic data, test Framer preview and staging workflows. No production changes or extra infrastructure charges.

### Framer installation checkpoint — December 19

Reconnected editor, copied the complete 48,352-character verified CI bundle into `BSHMembership.tsx` and verified an exact copy before saving. Reopening the editor confirmed persistence (Framer formats the code). Created isolated `/membership-test` page in the duplicate project, node `kyIGLKk0b`. Tried a direct default exported component declaration and layout annotation in the duplicate only (adapter-only change, not yet validated); placement from Assets did not insert a visible instance. Framer build/render compatibility remains open; no page published or production content/settings changed. Next: diagnose component recognition/import compatibility, place and configure the component, enable staging authentication, execute staging tests.

### Actual BSH integration checkpoint — December 20

Owner clarified `stevenewton.me` is the website to leave unchanged; the original BSH Framer project (ID `1zaKWUz4i9ZwUf0Hcunq`, custom domain `bsh.stevenewton.me`) should receive the real integration. The duplicate remains an archive/test copy. No published page, DNS, production Auth or existing user changed. Added native JSX `BSHMembership.tsx` to the **original BSH project** using the exact tested core bundle and a matching component name with Framer layout controls. Configured **staging only**, and marked the following new pages Draft: `/membership` (node `qudx586Eb`), `/membership-workspace` (`TpABbM3i5`), `/membership-admin` (`zcAFaS8NP`), `/membership-content` (`PRTZwclhx`, synthetic content ID `premium`). Responsive widths fill with maximum 460 account / 820 workspaces. Verified real Framer preview render, real staging synthetic email/password sign-in, unverified-email gate, sign-out, wrong-password rejection, signup and recovery **view navigation** (no email delivery tested), guest gate on all three protected views and corrected 390px account preview. Staging Firestore site `bsh-staging` enabled, email/password Auth enabled, one synthetic unverified account created. Staging Spark $0. Cloud Shell prompts to use user's cloud credentials for this and future API calls; authorization has not been granted. Verified synthetic admin/member seed and approval, tier protection, submission/feedback live tests remain blocked until a trusted staging-only administrative method is available. No live BSH publish until successful acceptance; no root domain or existing Auth user changes.

### Reproducible build and staging tooling checkpoint — December 20

[Successful expanded validation 50721986065](https://github.com/srnewt/pro-stevenewton-auth/actions/runs/50721986065) — commit `0edbd79c4b29ef1c02aa3521669857d2d4040c49`. 15 Firestore rule cases, seven catalog/Notion export tests, two Chromium tests, TypeScript and both Framer bundle formats passed. The second Chromium test confirmed staging fixture seed target guards, dry-run no writes, synthetic role creation and idempotence in the two local emulators. Native adapter artifact `BSHMembership.tsx` is now reproducible. Manual export publisher defaults to metadata-only preview; live apply is intentionally staging-only. The third membership lifecycle scenario subsequently passed after correcting the test locator. Staging authorization and untested live/email flows remain release gates. No production data or site was published.

### Expanded end-to-end lifecycle — December 20

[Successful final validation 50722736947](https://github.com/srnewt/pro-stevenewton-auth/actions/runs/50722736947) — commit `f87f0e65a6b0b2efade38cba61d88f0b06854359`: 15 security-rule tests, seven catalog and Notion export unit tests, three Chromium workflows (9.2s), TypeScript and both Framer formats passed. Additional synthetic workflow verified membership request/pending, administrator approval and tier, assignment, required text/dropdown, draft-to-submitted, private feedback, and immediate revocation/removal of protected UI. A prior run timed out locating the status label; corrected accessible locator and reran successfully. These are emulator results, not a claim of verified-role testing in the actual Framer preview. Staging fixture setup and live verification remain blocked on a trusted staging admin/Cloud Shell authorization. Framer CMS plugin installation and selected Notion source remain pending; no production publish or root site change. Next: authorize scoped administrative staging access, seed only synthetic users, verify real BSH preview state transitions on the current drafts, test delivery and domain configuration, complete the cutover gates and publish only BSH when safe.
