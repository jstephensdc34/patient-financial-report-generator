# Architecture rules
- This directory is an independent buyer-owned React/Vite application; never import managed-preview files from its parent, because buyers deploy it separately.
- Read clinic branding through the shared singleton settings hook; all signed-in staff may edit settings, while patient rows remain owner-scoped.
- Authenticate public report requests with an isolated client and a bearer-token header independently checked by RLS; filters alone are not authorization.
- Store only token hashes, immutable patient-facing signing payloads and script-free HTML snapshots; database triggers enforce expiry and signature transitions atomically.
- Keep the complete repeat-safe installer in setup.sql; no Edge Functions or client RPC workflows are required.
- Group each procedure's first N occurrences into chronological visits, with one shared copay and visit count; run calculator regression tests when calculations change.
- Preserve canonical verification output links and browser-only letter-size printing; no server PDF service is required.
