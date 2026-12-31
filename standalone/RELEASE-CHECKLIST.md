# Release readiness

## Verified locally
- [x] Independent source with only buyer URL/anon-key configuration and no Edge Functions or platform packages.
- [x] Complete installer runs on an empty PostgreSQL fixture and reruns without erasing settings/patient rows.
- [x] 29 database/API security tests pass, including exact-token checks with query filters omitted, expiry, revocation, clinic-wide staff access with no anonymous access, retention purge cascades, public logo reads, initials, immutable evidence and concurrent signing.
- [x] Upgrading a database installed with the previous single setup.sql removes the per-login record rules and adds the Privacy Mode and retention settings.
- [x] 42 calculator/settings/token/coverage regression tests pass.
- [x] Signed-in browser workflow saves clinic settings, creates a verification, copies an email and signing link, and reads back an anonymous patient's saved signature.
- [x] Verification and estimate snapshots render anonymously; revoked links stop displaying the report.
- [x] Phone and desktop settings/report layouts checked; snapshot direct-link reload checked.
- [x] Browser-generated verification and estimate PDFs each contain one Letter page with no staff navigation, for the synthetic test inputs.
- [x] Source portability scan passes.
- [x] Both clinic installers rerun twice with blank new procedure/fee amounts; upgrades preserve prices, custom payer defaults and historical coverage.
- [x] Covered-service add, rename, hide, reorder, delete, payer defaults, anonymous signing display, shared HTML and combined Letter printing verified in the managed preview with disposable records.

## Required before commercial release
- [x] Add the one-click clone button for https://github.com/jstephensdc34/patient-financial-report-generator, requesting only VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
- [ ] Put this folder's contents at the root of the buyer-facing repository and confirm the repository is publicly accessible for cloning.
- [ ] Run setup_chiropractic.sql in one new buyer-owned hosted project and setup_physical_therapy.sql in another. Local tests use minimal auth/storage compatibility schemas; they are not proof of native hosted-service configuration.
- [ ] In the hosted project, turn off new sign-ups after staff accounts exist, because every account can read all patient records.
- [ ] Confirm native signup/email confirmation/login and upload/read/update/delete of a real clinic logo through storage.
- [ ] Deploy on Vercel and verify HTTPS origins, SPA rewrites, anonymous token headers and direct links on refresh.
- [ ] Review hosting agreements and privacy/compliance requirements before any real patient information is entered.

The managed parent preview and its database/functions are intentionally unchanged. This directory is the independent distribution, not a live backend cutover.