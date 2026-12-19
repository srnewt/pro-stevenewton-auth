# Firestore draft schema (v0.1)

Every document lives beneath `sites/{siteId}`. Auth UID is the membership/profile key. Server-side security rules, not rendered page components, govern access. A verified email is required for private data. Inactive members cannot read private content or work; they can still read their own enrollment and profile.

| Path | Data | Access |
|---|---|---|
| `sites/{siteId}` | site configuration and enabled flag | public read; trusted provisioning only |
| `members/{uid}` | role (`member` or `admin`), status, tier (0–3), expiry, timestamps | own get, scoped admin management; initial admin trusted provision only |
| `profiles/{uid}` | verified email, displayName, timestamps | verified owner with membership and scoped admin |
| `catalog/{contentId}` | title, teaser, slug, public cover URL, published, requiredTier (0–3), publicAccess, timestamps | published metadata public; admin drafts |
| `bodies/{contentId}` | bounded plain text body, timestamps | catalog-derived access; no private body in CMS |
| `forms/{formId}` | title, instructions, published, optional structured field definitions, timestamps | active members, admin |
| `members/{uid}/submissions/{id}` | formId, responseText or typed answers with field snapshot, status, timestamps | active owner and scoped admin |
| `members/{uid}/assignments/{id}` | title, prompt, dueAt, status, timestamps | active owner read, scoped admin write |
| `members/{uid}/feedback/{id}` | submissionId, message, timestamps | active owner read, scoped admin write |

Rich text and file inputs are intentionally excluded. Rendering private rich text will require a safe renderer; arbitrary HTML is not supported. Admin inbox can use scoped per-member reads; cross-site collection group reads are not permitted by this design. Admin role transfer and erasure/export remain trusted operator workflows. A Firebase project must not contain unrelated existing collections without a reviewed merged rule set.

Form definitions now optionally carry up to five structured field definitions: short text, long text, dropdown (up to four distinct choices), checkbox and date. A typed submission stores an immutable copy of that definition and a same-length answer list, preserving interpretation if a form is edited later. The rules reject forged definitions, incorrect element types, invalid dropdown values, missing required final responses and overlong text. Dates use a bounded YYYY-MM-DD shape; native input checks actual calendar dates. Drafts may be incomplete. A form without fields retains the original single-text workflow. Changes require expanded emulator validation before deployment.
