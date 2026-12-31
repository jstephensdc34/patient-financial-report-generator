# Architecture rules
- This directory is an independent buyer-owned React/Vite application; never import managed-preview files from its parent, because buyers deploy it separately.
- Read clinic branding through the shared singleton settings hook; all signed-in staff may edit settings.
- Share patient rows clinic-wide: every signed-in account may read, update and delete all of them while inserts record the creator; never reintroduce per-login scoping, because staff share one worklist.
- Run retention purges in the browser from the dashboard with ordinary deletes and database cascades; no Edge Functions or scheduled jobs.
- Take every patient identifier label from getPatientLabels so Privacy Mode relabels all screens and captured reports together.
- Authenticate public report requests with an isolated client and a bearer-token header independently checked by RLS; filters alone are not authorization.
- Store only token hashes, immutable patient-facing signing payloads and script-free HTML snapshots; database triggers enforce expiry and signature transitions atomically.
- Keep two complete repeat-safe installers, setup_chiropractic.sql and setup_physical_therapy.sql, identical above the starter-data marker (release_audit.py enforces it); apply every schema or policy change to both. No Edge Functions or client RPC workflows are required.
- Group each procedure's first N occurrences into chronological visits, with one shared copay and visit count; run calculator regression tests when calculations change.
- Preserve canonical verification output links and browser-only letter-size printing; no server PDF service is required.

- Keep service identity in stable slugs and saved report coverage in ordered snapshots; catalog changes must not rewrite patient-facing signing payloads or shared HTML.
