# Patient Financial Report Generator — audit and refactoring plan

## Goal
Buyer-owned Vercel template: email/password auth, dynamic branding, browser-only printing, zero Edge Functions/Lovable runtime. **Audit only:** application and live backend unchanged.

## Audit: all function dependencies in the source

All function paths below are under `supabase/functions/`:
- **`create-signing-link/index.ts`:** authenticated token creation/reuse (48 hours); called by `BenefitsOutput.tsx` for both copy actions.
- **`get-verification-for-signing/index.ts`:** server-privileged report assembly; `SignDocument.tsx` GET.
- **`record-signature/index.ts`:** token checks and signature/initials/time/IP/browser writes; `SignDocument.tsx` POST.
- **`share-report/index.ts`:** owner-checked snapshot create/revoke and hashed-token reads; `ShareReportButton.tsx` and `SharedReport.tsx`.
- **`share-report/policy.ts`:** shared security rules imported by `src/lib/sharedReportPolicy.test.ts`.
- **`_shared/cron-auth.ts`:** generated secret-based cron helper; no callers found.

`supabase/config.toml` has the fixed project binding and two public-function entries. Complete deployed inventory remains unverified. Removed `send-signature-request`/Resend key have no source references. Replacement flows are detailed below.

## Audit: Lovable/platform dependencies

- Tracked `.env`: Cloud binding via `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`.
- `src/integrations/supabase/client.ts`: publishable-key variable, opaque-key header handling and `previewAuthStorage.ts` import. That storage file brokers editor sessions and recognizes Lovable domains. `SignDocument.tsx` also reads the publishable-key variable.
- `vite.config.ts`: `lovable-tagger`. `package.json`: tagger, `@lovable.dev/vite-plugin-dev-server-bridge`, `@lovable.dev/vite-plugin-hmr-gate`. Generated `.lovable/vite.config.ts` uses these and the preview asset proxy.
- `drizzle.config.ts`, `drizzle/`, Drizzle/postgres tooling: platform migration workflow; the two SQL files assume existing tables/helpers and cannot bootstrap an empty project.
- Managed secrets: `LOVABLE_API_KEY`, `LOVABLE_CRON_SECRET`; no app AI calls or cron-helper callers found. Functions also use backend URL/anon/service-role variables; buyers must never put service-role secrets in frontend configuration.
- `README.md`: Lovable setup/publishing instructions and placeholder links. `index.html`: Lovable author/Twitter attribution.
- Live backend is managed Cloud. Exporting code does not migrate or disconnect it.

### Managed-file boundary
Generated client/auth storage, `.env`, types and backend configuration cannot be hand-edited here. Prepare a **clean standalone buyer source tree**, replacing/removing those files there while preserving the managed preview. No Lovable dependencies will remain in the commercial template; do not destroy the live database to export it.

## Audit: branding, auth and exports

- Dashboard: **ChiroBenefits Insurance Verification System**. Copy Email subject: **Chiropractic Benefits Verification**. Zustand key: `chiro-benefits-storage`; review its reference/disclosure seeds.
- Unused personal asset: `public/images/chiropractic_specialists_logo.jpg`; inspect favicon before retaining it.
- Sidebar/login/reports/signing/email/shared-error state already use Practice Settings. Signup needs consistent branding. Live clinic settings are generic; logo/public domain are blank; disclosures table is empty.
- Auth source is email/password; no social OAuth calls found.
- Report and estimate use `window.print()`; HTML capture is client-side and shared output is script-free sandboxed. No server PDF generator found.

## Security findings

- Anonymous signature SELECT checks token presence/expiry/unsigned status, **not the exact presented token**. Catalog checks showed no anonymous table/column grants, so a public leak is not established; adding grants without fixing this policy would be unsafe.
- Frontend token filters are not authorization: attackers can omit them. RLS must validate the token independently, without exposing patient source tables or lists.
- Patient RLS still has admin bypasses; standalone patient access must remain owner-only while clinic administration remains open to signed-in staff.
- Logo writes allow signed-in staff; logo-object SELECT still has an admin-only policy.
- Browser-only signing cannot reliably capture trusted signer IP: retain database timestamps/initials/browser details but leave IP unset.
- Free plans are not automatically HIPAA-compliant; buyers must confirm suitable agreements/hosting before storing real patient data.

## Refactoring steps

### 1. Prepare buyer source
Exclude repository metadata, managed preview files, migrations, generated output, dependencies, real environment files and clinic media. Preserve the live project.

### 2. Complete the rebrand
Use **Patient Financial Report Generator** for metadata/navigation/dashboard/auth product identity. Clinic name/contact/logo/sign-off remain settings-driven with generic defaults. Remove old assets/storage seeds and personal disclosures; retain legitimate clinical terms such as “chiropractic adjustment.”

### 3. Standardize configuration and auth
- Standalone client reads only `import.meta.env.VITE_SUPABASE_URL` and `import.meta.env.VITE_SUPABASE_ANON_KEY`; use ordinary persistent browser auth storage, no editor broker.
- Guard missing configuration before initializing the client; no fallback credentials or fixed project URLs.
- Remove real `.env` files from buyer source and ignore future ones. Document unquoted variable assignments in README/Vercel instructions; no publishable-key alias.
- Email/password only; document Site URL, redirects and email-confirmation behavior. Copy Email requires no sending-service key.

### 4. Author one idempotent `setup.sql`
Build every table from scratch: settings, profiles if retained for signup names, procedures, insurers, fees, disclosures, verifications, plans/items, signing records and snapshots. Include extensions, indexes, foreign keys, generic singleton defaults, grants, RLS and public validation triggers. Do not concatenate migrations.

Use repeat-safe tables/helpers/triggers/seeds and `DROP POLICY IF EXISTS` before each recreated table/storage policy. Rerunning must preserve buyer data. Include logo-bucket initialization for the external database; do not execute bucket SQL against managed Cloud here. Omit roles/`has_role`; clinic admin is signed-in, patient records owner-only. SQL validation triggers are permitted; no Edge Functions, server app or required client RPC workflow.

### 5. Replace signing with direct token-specific RLS
Store an immutable patient-facing report/disclosure payload on the signing record; source patient tables remain private. Generate random 256-bit tokens in-browser; store SHA-256 hashes and enforce 48-hour expiry in the database.

An isolated public client without staff sessions sends a dedicated bearer-token header. RLS hashes that header and checks exact match, expiry/revocation; verify against the actual Data API. Grant anonymous SELECT only for necessary payload/status columns and UPDATE only for signature/initials/browser submission—not owner, report, token or expiry.

Database validation freezes protected fields, verifies signature/required initials, assigns signed time and atomically rejects expired/replayed/concurrent submissions. Ensure successful updates do not fail because the resulting row becomes unreadable. Preserve `/sign/:token`, error/already-signed/success states and staff signature read-back. Leave trusted IP unset.

### 6. Replace 90-day snapshots with direct RLS
Capture branded report-only HTML in-browser. Authenticated writes verify the verification owner and matching plan. Use hashed 256-bit tokens and the isolated header client for anonymous SELECT, database-enforced 90-day expiry/revocation, and no anonymous writes. Freeze HTML/tokens except owner revocation. Preserve `/shared-report#token`, script-free sandbox, no-referrer/noindex and size limits.

### 7. Remove platform/function requirements
Remove function tree/config/calls; relocate pure tested rules first. Remove all audited platform packages/config/storage/tooling/secret requirements and rewrite README. Do not delete live functions without tested replacements and explicit live cutover scope.

### 8. Prepare Vercel and client-only PDF/print
Add SPA rewrites for direct visits/refreshes. Buyer instructions: create database project, run `setup.sql`, configure email/password, enter the two Vercel variables, deploy, sign up and enter clinic settings. Prepare the clone-link format; the final working link requires the actual accessible template repository URL.

Keep 8.5×11 exports fully browser-side; verify Save as PDF for reports/estimates and preserve calculation rules/terminology.

### 9. Verify before release
- Run installer twice on a fresh external-compatible database; confirm schema/bucket/grants and unchanged data.
- Two staff accounts: both manage settings/logos; neither accesses the other's patient records, signing records or snapshots.
- Anonymous negative tests: missing/wrong/malformed tokens, omitted filters, expiry/revocation, cross-record changes, forged timestamps, replay and concurrent signing.
- Complete staff verification → Copy Email → anonymous signing → staff signature read-back; create/view/revoke verification and estimate snapshots.
- Check domains/direct-link refreshes, logos, mobile/desktop, letter PDFs and financial regression tests.
- Scan buyer source for old branding, credentials/project bindings, Lovable packages, real `.env` files and function/server-secret dependencies.

## Remaining checks
Fresh-database execution, deployed-function inventory and Vercel deployment are not yet verified. Clone URL needs the repository URL. No buyer credentials needed for this audit; live backend remains intact.
