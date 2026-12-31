# Architecture rules

- Treatment estimates group each procedure's first N occurrences into chronological visits; share one copay and visit-limit count across services on that visit, because procedure counts are not separate patient appointments.
- Keep financial calculation regression tests beside the calculator and run them with `bun test src/lib/estimateCalculator.test.ts`.
- Render the single verification report at `/verification/:id/output`; redirect the legacy compact URL there to preserve existing links without maintaining two report layouts.
- Share report-only HTML snapshots through an edge function that requires a signed-in staff member and private table; public reads require a hashed random bearer token, expiry, and revocation checks, and render in a script-free sandbox to protect PHI and isolate HTML.

- Read buyer branding from the singleton practice_settings row through the shared React Query hook; any signed-in user may edit it or upload logos (user removed admin-only gating), because public branding must not grant access to patient data.
- Resolve patient links from the configured public app origin or the current origin; include clinic branding inside captured shared snapshots and retain script-free sandboxing, because links and reports must survive buyer deployment without fixed domains.

- Share patient records clinic-wide: any signed-in user may read, update and delete all verifications, plans and signatures while inserts record the creator; do not reintroduce per-login scoping, because the user wants every login to see the same worklist.
- Run retention purges client-side from the dashboard with ordinary deletes and database cascades, and take patient identifier labels from getPatientLabels; no edge functions or cron for purging, because the buyer template has neither.

- Keep the independent buyer distribution under standalone/ without importing parent managed-preview files; its configuration and installer target a buyer-owned database, because managed files here must remain intact.

- Keep service identity in stable slugs, payer defaults in JSON and report labels/status/order in per-verification snapshots; catalog edits must never rewrite historical reports or captured signing/sharing HTML.
