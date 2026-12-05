# Architecture rules

- Treatment estimates group each procedure's first N occurrences into chronological visits; share one copay and visit-limit count across services on that visit, because procedure counts are not separate patient appointments.
- Keep financial calculation regression tests beside the calculator and run them with `bun test src/lib/estimateCalculator.test.ts`.
- Render the single verification report at `/verification/:id/output`; redirect the legacy compact URL there to preserve existing links without maintaining two report layouts.
- Share report-only HTML snapshots through an authenticated owner-checked edge function and private table; public reads require a hashed random bearer token, expiry, and revocation checks, and render in a script-free sandbox to protect PHI and isolate HTML.

- Read buyer branding from the singleton practice_settings row through the shared React Query hook; any signed-in user may edit it or upload logos (user removed admin-only gating), because public branding must not grant access to patient data.
- Resolve patient links from the configured public app origin or the current origin; include clinic branding inside captured shared snapshots and retain script-free sandboxing, because links and reports must survive buyer deployment without fixed domains.

- Keep the independent buyer distribution under standalone/ without importing parent managed-preview files; its configuration and installer target a buyer-owned database, because managed files here must remain intact.
