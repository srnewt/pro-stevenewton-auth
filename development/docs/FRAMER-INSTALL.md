# Framer installation — actual BSH project

The original BSH project `1zaKWUz4i9ZwUf0Hcunq` is the intended pilot; the root website `stevenewton.me` is excluded. An earlier duplicate serves only as an archive. The original project already contains the native `BSHMembership.tsx` component and these unpublished Draft pages, configured with the staging Firebase web app:

| Page | View | Node |
|---|---|---|
| `/membership` | Account | `qudx586Eb` |
| `/membership-workspace` | Workspace | `TpABbM3i5` |
| `/membership-admin` | Administration | `zcAFaS8NP` |
| `/membership-content` | Secure content (`premium` synthetic ID) | `PRTZwclhx` |

Use the existing pages; do not create duplicates. The account preview, wrong-password rejection, sign-in as an unverified staging user, verified-email gate, logout, guest protected-route gates and 390px account layout have been checked. Verified-role workflows, email delivery, mobile administration and safe publishing are still release gates. Use a neutral account card with Fill width/max 460 and workspace/admin max 820. Do not publish staging-configured pages.

## Rebuild and update

Run `npm run build:framer` from `development/`. CI outputs `dist/Membership.js` (original ESM artifact) and `dist/BSHMembership.tsx` (matching native default JSX adapter, generated from the same bundled core). Firebase's pinned browser modules are imported from the Google SDK CDN; host React and Framer imports remain external. Use the matching file name `BSHMembership.tsx` in Framer. Paste the native output and supply the public Firebase web app settings, internal site ID, view, content ID and accent through property controls. Never paste a service-account JSON or token. The actual first adapter rendered using the same core and configured staging defaults. Verify each instance still points to the intended site after a rebuild. CI artifacts contain no staging or production credentials.

Account handles login, signup, verification, recovery, membership request, status and sign-out. The protected component reads content from Firestore's server and uses server-authorized membership; localStorage is not a membership authority. Workspace and admin views support forms, member approval, private submissions, feedback, assignments and article publishing. Navigation should use the actual local BSH routes after they are published; provide links from the account/member navigation to Workspace and eligible content, and expose Administration only as an authorized convenience (the route remains rules-protected). Do not add staging routes to a currently published navigation menu before cutover. The Framer CMS plugin remains an uninstalled integration and a Notion source database has not been selected; the direct editor and manual staging manifest publisher are alternatives.

Follow `PRODUCTION-GATES.md` before updating production credentials, changing domains, or publishing. All existing Firebase accounts stay intact.
