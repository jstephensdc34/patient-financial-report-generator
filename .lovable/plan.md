

## Treatment Plan Cost Estimator

### Overview
Add a new "Treatment Plan Estimate" workflow that launches from the verification output page. Staff enter a treatment plan (duration + procedures + visit counts), and the system generates a patient-friendly cost estimate that applies the patient's actual benefits (deductible, co-insurance, copay, visit limits, fee schedule) to project what the patient will owe.

### User Flow

1. From the Benefits Output page (`/verification/:id/output`), add a new action button **"Create Treatment Plan Estimate"** alongside Print, Email for Signature, etc.
2. Clicking opens a new page `/verification/:id/treatment-plan` with a builder form.
3. Staff fills in:
   - **Plan duration**: number of weeks + visits per week (auto-suggests total visits)
   - **Procedures**: pick from the procedures list (only those marked covered or self-pay in the insurance's fee schedule appear, with both options shown)
   - **Visits per procedure**: for each selected procedure, either click visit checkboxes (1 box per planned visit) OR type a number directly. Both stay in sync.
4. Click **"Generate Estimate"** → routes to `/verification/:id/treatment-plan/estimate` which renders a printable, patient-friendly cost estimate.

### Estimate Output (Patient-Friendly)

The estimate page shows:
- Patient name, date, insurance company, plan duration summary
- **Per-procedure breakdown table**: Procedure name | CPT | # Visits | Fee per visit | Total billed | Insurance pays | Patient pays
- **Plain-language calculation logic** applied per procedure:
  - If covered by insurance: use fee schedule rate, apply remaining deductible first, then co-insurance %, then copay (if any), respect visit limits and max dollar coverage
  - If not covered: use baseline cost as self-pay
- **Visit limit warning**: if planned visits exceed `visit_limitations`, flag the overage as 100% patient responsibility
- **Summary block**: Total billed, Estimated insurance portion, **Estimated patient responsibility**, broken into "Toward deductible" / "Co-insurance" / "Copays" / "Self-pay services"
- **Disclaimer**: "This is an estimate based on the benefits verified on [date]. Actual costs may vary based on claim processing, plan changes, or services rendered."
- **Print** button (uses existing print-hide pattern from BenefitsOutput)
- Optionally **Save** the plan so it can be reopened later

### Technical Details

**Database** — new tables:
- `treatment_plans`
  - `id` uuid PK, `verification_id` uuid (references verifications), `user_id` uuid
  - `weeks` int, `visits_per_week` numeric, `total_visits` int
  - `notes` text nullable, `created_at`, `updated_at`
- `treatment_plan_procedures`
  - `id` uuid PK, `treatment_plan_id` uuid, `procedure_id` uuid
  - `visit_count` int (number of times this procedure will be performed)
  - `created_at`
- RLS: same pattern as `verifications` — owner or admin can CRUD via the parent verification's `user_id`.

**Frontend** — new files:
- `src/pages/TreatmentPlanBuilder.tsx` — builder form
- `src/pages/TreatmentPlanEstimate.tsx` — patient-facing printable estimate
- `src/lib/estimateCalculator.ts` — pure function that takes `(verification, feeSchedule, procedures, planItems)` and returns the per-procedure and summary totals; centralizes deductible/co-insurance/copay/visit-limit math so it can be unit-tested
- Route entries in `src/App.tsx` for `/verification/:id/treatment-plan` and `/verification/:id/treatment-plan/estimate/:planId`
- `src/hooks/useTreatmentPlans.ts` — load/save/list plans for a verification

**BenefitsOutput integration**:
- Add a "Treatment Plan Estimate" button in the existing actions row (same styling as Print / Email for Signature)
- If saved plans exist for this verification, show a small list with "Open" links

**Calculation rules** (in `estimateCalculator.ts`):
- For each selected procedure, look up `fee_schedules` row for `(insurance_company_id, procedure_id)`:
  - `is_covered = true` → `feePerVisit = fee_amount`, run through benefits waterfall
  - `is_covered = false` or no row → `feePerVisit = procedures.baseline_cost`, full patient responsibility (self-pay)
- Benefits waterfall per visit (covered services only):
  1. Apply remaining individual deductible until exhausted
  2. After deductible: apply co-insurance % (patient portion stored in `coinsurance_percentage`)
  3. Add copay if set
  4. Track running totals so deductible depletes across visits in order
- Honor `visit_limitations` (numeric portion if parseable) — visits beyond limit = full self-pay at fee schedule rate
- Honor `max_dollar_coverage` similarly when parseable

**UI patterns**:
- Visit checkboxes: row of `n` small toggle squares; clicking toggles count up; manual number input syncs both ways
- Reuse `Card`, `Input`, `Button`, `Table` from existing UI kit; match the typography of `BenefitsOutput.tsx`
- Print styling mirrors existing `BenefitsOutput` (hide sidebar, use the same `@media print` rules)

### Out of Scope (for this iteration)
- Patient e-signature on the estimate (can be added later, mirroring the verification signature flow)
- Family deductible logic (use individual only, matching how current outputs prioritize individual)
- Editing a saved plan after creation (v1 = create + view; edit can be a follow-up)

