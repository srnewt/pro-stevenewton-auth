# CMS and optional Notion publishing design

The direct admin article editor is the canonical writer to Firestore. Framer CMS is a public catalog, never a protected-body database. The catalog projection module `src/catalogSync.mjs` defines a stable field schema and filters unpublished items. It outputs title, teaser, content ID, access label and deliberately public cover URL only. It rejects tokenized/private-host cover URLs and duplicate slugs. A managed collection is pinned to one internal site ID, and an unrelated existing collection is refused. Explicit preview/confirmation precedes removal of stale public entries; no auto-publish or DNS changes occur.

## Framer plugin integration

Use an official Framer CMS starter plugin in a disposable development project. Define `configureManagedCollection` and `syncManagedCollection` modes and obtain the managed collection via `framer.getManagedCollection()`. Authenticate the administrator to the same site's Firebase project; use the admin-protected `listCatalog` method (without fetching bodies). `previewManagedSync(collection, siteId, records)` produces an explicit safe preview. `applyManagedSync(collection, plan, {confirmStaleRemoval:true})` applies only that collection's safe metadata after editor approval. Initial setup requires an empty plugin-managed collection; never point it at an existing unrelated collection. In the CMS detail template, bind Content ID to the secure-body component. For public bodies, use an intentionally public component or public publication workflow; already public content cannot be recalled. This integration is an uninstalled draft until Framer compatibility and editor permissions are verified.

## Optional Notion authoring mapping

If selected, use a *private* Notion database with stable Notion page IDs mapped to Firestore content IDs; title, slug, short public teaser, approved public cover, publish status, public-access flag and required membership tier are explicit fields. Fetch content in a trusted local publisher using the owner's scoped Notion integration; never send the token to Framer. Preview every selected page and project only the allowlisted public metadata to the catalog. Private page bodies become sanitized text in Firestore. Notion pages, attachment URLs, tokens and private embeds are never copied into public metadata. Unsupported blocks must be flagged. A Notion database has not been chosen or accessed; actual integration is optional and pending.

`framer-plugin/Publisher.tsx` is the React adapter for the CMS starter: it renders the authenticated account/editor and a preview-confirm-apply CMS workflow. It accepts the active managed collection supplied by the official plugin API. A second source read before apply prevents publishing a changed catalog without refreshing the preview. The adapter never calls a site publish action. Its TypeScript-level collection contract can be checked in CI; only a real Framer development project verifies host API behavior.

## Manual Notion export publisher (staging only)

`scripts/publish-notion-export.mjs` accepts a local JSON array (maximum 50 pages per run). Export or transcribe selected Notion pages as plain text; no Notion token is accessed. Each record requires `notionPageId`, `title`, `slug`, `teaser`, `published`, `publicAccess`, `requiredTier` and `bodyText`; optional `coverUrl` must be public HTTPS without credentials or query parameters. A public published body additionally requires `confirmPublicBody: true`. Dry run prints metadata and body length, never the body:

```sh
node scripts/publish-notion-export.mjs --file /path/to/manifest.json
```

Review the preview and confirm your catalog text is intentionally public. A trusted operator with staging-only ADC can apply with `--apply --project bsh-membership-staging --confirm bsh-membership-staging`. The script atomically updates each batch, preserves creation timestamps, prevents duplicate slugs and uses stable Notion page IDs. Production writes are deliberately refused. Unsupported Notion blocks must be omitted or converted manually; no specific database was selected and no live Notion sync is configured.
