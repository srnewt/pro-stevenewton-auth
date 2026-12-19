# Framer code component installation (development only)

The `src` modules provide React 18-compatible UI and the Firebase modular SDK. `framer/Membership.tsx` is the Framer property-controls adapter: one component can render account flows or a protected body by content ID.

1. Duplicate the intended Framer project or use a disposable test project with no public production domain.
2. Configure a Firebase development/test web app (its public web configuration only) and a provisioned test site ID. The Firebase Auth credentials are handled by Firebase, not by the Framer component itself. Never add service-account JSON or tokens to a code component.
3. Import/bundle the companion code modules into a code component; check the Firebase package in Framer's preview/runtime. Framer npm package support is experimental, so this is a required compatibility gate. If the direct import does not compile, prepare a single versioned ESM bundle instead of making a production change.
4. Use view `Account` for sign-in, sign-up, email verification, recovery, membership request, status, and logout. Use view `Secure content` with a Firestore content ID for eligible members. The default layout is a neutral starting point, not the pilot site's final styling.
5. On sign-in, verified users get a server-observed membership status; unknown users can request pending membership. The UI never trusts localStorage for membership tiers. The database rules are the authority, and protected bodies are fetched from the server.
6. Before deploying, test signup, recovery email, existing-user sign-in, admin-approved tier changes, denied access, logout, mobile layout, and direct Firestore reads. Production domain/Firebase configuration require a separate cutover procedure.

The adapter also includes private workspace and admin views for configurable submission forms, member approval, assignments, feedback and article publishing. Configurable form fields are implemented in the development code; expanded rule testing and full live workflow testing are still required. CMS/plugin publishing and Notion remain future work. The public catalog remains a Framer/CMS responsibility.


## Single-file build

Run `npm run build:framer` from `development/` to produce `dist/Membership.js`, a single ESM code-component candidate. Firebase's pinned browser modules are imported from the official Google SDK CDN; React and Framer stay as host-provided imports. The CI job retains this candidate as an artifact. This reduces dependence on Framer's experimental npm resolution, but Framer preview/publishing compatibility must still be verified before installing on the pilot.
