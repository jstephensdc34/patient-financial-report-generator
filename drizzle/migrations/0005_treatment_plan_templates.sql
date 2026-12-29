CREATE TABLE public.treatment_plan_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  weeks integer NOT NULL DEFAULT 0 CHECK (weeks >= 0),
  visits_per_week numeric NOT NULL DEFAULT 0 CHECK (visits_per_week >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX treatment_plan_templates_name_key ON public.treatment_plan_templates (lower(btrim(name)));

CREATE TABLE public.treatment_plan_template_procedures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.treatment_plan_templates(id) ON DELETE CASCADE,
  procedure_id uuid NOT NULL REFERENCES public.procedures(id) ON DELETE CASCADE,
  visit_count integer NOT NULL DEFAULT 0 CHECK (visit_count >= 0),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (template_id, procedure_id)
);
CREATE INDEX treatment_plan_template_procedures_procedure_id_idx ON public.treatment_plan_template_procedures(procedure_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.treatment_plan_templates, public.treatment_plan_template_procedures TO authenticated;
GRANT ALL ON public.treatment_plan_templates, public.treatment_plan_template_procedures TO service_role;

ALTER TABLE public.treatment_plan_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.treatment_plan_template_procedures ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff manage plan templates" ON public.treatment_plan_templates FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Staff manage plan template procedures" ON public.treatment_plan_template_procedures FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TRIGGER update_treatment_plan_templates_updated_at BEFORE UPDATE ON public.treatment_plan_templates
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();