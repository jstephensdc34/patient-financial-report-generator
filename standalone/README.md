# Patient Financial Report Generator

A white-label clinic application for insurance benefits verification, patient financial reports, treatment estimates, copied signing emails, electronic signatures, and report-only share links.

## Buyer setup — no CLI required

1. Create your own standalone database project using the Supabase service. Keep its database password and service-role keys private; neither is needed by this application.
2. Open that project's SQL editor. Choose the one installer that matches your clinic — **setup_chiropractic.sql** for chiropractic clinics or **setup_physical_therapy.sql** for physical therapy clinics — paste its complete contents, then run it. Run only one of the two: both create the same application, and differ only in the starter procedures, coverage presets disclosures and covered-service lists (all editable afterwards; procedure baseline and fee schedule amounts start blank). The installer creates all required tables, access rules, validation triggers and the public `practice-logos` storage bucket. It is safe to rerun without erasing clinic data. It is a fresh-project installer, not an upgrade script for another application's schema.
3. In authentication settings, keep **Email/password** enabled. No Google/social OAuth configuration is required. Set your application's deployed address as Site URL and allow the deployed origin as an email redirect. Keep email confirmation enabled unless you deliberately choose otherwise. Confirmation/password emails use the provider's auth email settings; Copy Email does not send application emails or need a Resend key.
4. Deploy this folder as a Vercel project. If you deploy from the containing development repository, set **Root Directory** to `standalone`. For the commercial template repository, put this folder's contents at the repository root.
5. In Vercel's environment variables, add these exact names and your own values, **without surrounding quotation marks**:

   ```text
   VITE_SUPABASE_URL=https://your-project-api-origin
   VITE_SUPABASE_ANON_KEY=your-project-anon-key
   ```

   These browser configuration values are public by design; database access rules protect patient records. Never enter a service-role key. No real `.env` file is included in this template. Redeploy after changing these values.
6. Open your deployed application, select **Sign up**, and confirm your email if required. Any signed-in staff member can manage clinic settings, procedures, insurers, fees and disclosures. Patient records are shared across the clinic: **every signed-in account sees, edits and deletes every patient record**, so all staff work from the same list. For that reason, once each staff member has created an account, open your database project's **Authentication → Sign In / Providers** settings and turn off **Allow new users to sign up**; otherwise anyone who finds your application address could create an account and read patient records. To skip the confirmation email for staff, turn off **Confirm email** in the same place — new accounts then go straight to the dashboard.
7. Open **Admin → Practice Settings**, enter your clinic name/contact information, upload a PNG/JPG/WebP logo (up to 5 MB), set your email sign-off, and optionally set your public application URL. Add your procedures, insurance fees and clinic-approved disclosures.

## VOB covered services

In **Admin → Practice Settings → VOB Covered Services**, any signed-in staff member can add, rename, reorder, hide/show or delete services. These edits save immediately, independently of the clinic-profile Save Changes button.

Insurance Companies uses the active list for each payer’s coverage defaults. A new verification uses those defaults; changing payers replaces untouched defaults, and asks before replacing manually edited answers. Checked means Yes, unchecked means No, and Unknown preserves an unconfirmed answer.

Every saved verification retains its own ordered service names and answers. Later catalog renames, hiding or deletion do not change historical reports, signing payloads or shared HTML. The standard seven-service report is compact for Letter printing; longer custom lists may flow to another page without dropping services.

## Privacy Mode and data retention

Both are in **Admin → Practice Settings → Privacy & Data Retention**.

- **De-Identified / Privacy Mode** (off by default) relabels "Patient Name" as "Patient ID / Initials" on intake, estimates, printed reports, signing pages and shared report links, so staff can enter an EHR ID or initials instead of a full name. It changes labels only; it does not alter what was already typed into existing records. Patient email is optional.
- **Data Retention / Auto-Purge** offers Manual Only (Off), 7, 30, 60 or 90 days. When a window is set, signed records older than it (counted from the signing date) are deleted for the whole clinic the next time any signed-in person opens the dashboard, together with their estimates, signatures and shared links. Unsigned records are never removed automatically. There is no background job: nothing is purged while nobody opens the dashboard.
- **Purge Older Signed Records Now** runs the same clean-up on demand after a confirmation. With retention set to Manual Only it removes every signed record.
- Purged records cannot be recovered. Save the PDFs to your EHR first.

## Deploy button

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fjstephensdc34%2Fpatient-financial-report-generator&env=VITE_SUPABASE_URL,VITE_SUPABASE_ANON_KEY&envDescription=Get%20these%20from%20your%20Supabase%20Project%20Settings%20-%20API.)

The button clones **https://github.com/jstephensdc34/patient-financial-report-generator** and prompts for exactly `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Create the database project and run your chosen **setup_chiropractic.sql** or **setup_physical_therapy.sql** using steps 1–3 above; the deploy button does not perform those database setup steps.

## Patient signing and sharing

- **Copy Email** prepares a subject/message and signing URL. Send it through your own email platform; the app sends nothing automatically.
- Signing tokens contain 256 random bits, expire after **48 hours**, and are stored only as hashes. A request header is independently checked by database access rules; changing a browser query cannot enumerate patient records.
- The exact report and selected disclosures are frozen when a signing link is generated. The patient initials each disclosure and draws a signature. The database timestamps the signature and prevents repeat signing. A new page session creates a replacement link for an unsigned report, invalidating its previous link. Signed reports cannot be re-signed.
- **Copy HTML URL** saves a report-only snapshot, not a live link to staff records. Links expire after **90 days**; the adjacent revoke control disables prior links. Public HTML runs in a script-free sandbox.
- Treat all patient links as confidential bearer links: anyone possessing a valid link can view that report. Do not paste them into public channels.
- A browser-only workflow does not capture a trusted signer IP address; the field is intentionally empty. The report, signature, disclosure initials, server timestamp and supplied browser information remain stored.

## Printing / PDF

Open a verification report or treatment estimate, select **Print**, choose **Save as PDF**, and use **Letter (8.5 × 11 in)**. Printing runs entirely in your browser. Staff navigation is hidden; no server PDF service or sending-service key is required.

## Privacy and deployment responsibility

This is not a claim of HIPAA compliance or legal validity for every clinic. Free hosting/database plans are not automatically suitable for protected health information. Before using real patient data, confirm required agreements, access controls, retention, backups, hosting regions and signature/disclosure requirements with your compliance advisers. Review public-logo URLs before adding third-party images; reports embed accessible logo data when possible.

## Developer checks

```text
npm install
npm run dev
npm run build
bun test src/lib
python3 tests/release_audit.py
```

See **tests/README.md** for the isolated database regression suite. No Edge Functions or RPC calls need deployment. The installer contains ordinary database helpers/triggers; these enforce access and signature transitions without a backend application.

## Verification status

The independent source is tested against isolated PostgreSQL/PostgREST with synthetic accounts/data. Authentication browser checks use a local test fixture, not a buyer's live authentication service. Live external authentication, native logo upload, and Vercel deployment still require final verification in the buyer-owned environment. The original managed preview and live backend are not modified by this distribution.
