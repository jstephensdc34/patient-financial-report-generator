ALTER TABLE public.treatment_plans
  ADD COLUMN IF NOT EXISTS is_good_faith_estimate boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS include_payment_options boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS pay_in_full_discount_percent numeric NOT NULL DEFAULT 10 CHECK (pay_in_full_discount_percent >= 0 AND pay_in_full_discount_percent <= 100),
  ADD COLUMN IF NOT EXISTS installment_count integer NOT NULL DEFAULT 3 CHECK (installment_count >= 1 AND installment_count <= 24);
ALTER TABLE public.practice_settings
  ADD COLUMN IF NOT EXISTS default_gfe_disclaimer text NOT NULL DEFAULT '';