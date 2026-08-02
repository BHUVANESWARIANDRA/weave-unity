DO $$ BEGIN
  CREATE TYPE public.scheme_status AS ENUM ('pending','approved','rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE public.govt_schemes
  ADD COLUMN IF NOT EXISTS category text,
  ADD COLUMN IF NOT EXISTS benefit_amount numeric;

ALTER TABLE public.scheme_enrollments
  ADD COLUMN IF NOT EXISTS eligible boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS applied_date date NOT NULL DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS status public.scheme_status NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS amount_received numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS next_renewal_date date,
  ADD COLUMN IF NOT EXISTS remarks text,
  ADD COLUMN IF NOT EXISTS reviewed_by uuid,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_scheme_enrollments_status ON public.scheme_enrollments(status);
CREATE INDEX IF NOT EXISTS idx_scheme_enrollments_applied ON public.scheme_enrollments(applied_date);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $fn$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $fn$;

DROP TRIGGER IF EXISTS update_scheme_enrollments_updated_at ON public.scheme_enrollments;
CREATE TRIGGER update_scheme_enrollments_updated_at
BEFORE UPDATE ON public.scheme_enrollments
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.govt_schemes (name, description, category, active)
SELECT v.name, v.description, v.category, true
FROM (VALUES
  ('Chenetha Pathakam', 'Welfare assistance scheme for handloom weaver families.', 'chenetha_pathakam'),
  ('Weaver Insurance', 'Life and accident insurance coverage for registered weavers.', 'insurance'),
  ('Weaver Pension', 'Monthly pension support for senior handloom weavers.', 'pension'),
  ('Yarn Subsidy', 'Subsidy on cotton yarn purchase through NHDC.', 'subsidy')
) AS v(name, description, category)
WHERE NOT EXISTS (SELECT 1 FROM public.govt_schemes g WHERE g.category = v.category);

DROP POLICY IF EXISTS "Staff manage scheme enrollments" ON public.scheme_enrollments;
DROP POLICY IF EXISTS "Staff view scheme enrollments" ON public.scheme_enrollments;
DROP POLICY IF EXISTS "Weavers view own scheme enrollments" ON public.scheme_enrollments;

CREATE POLICY "Staff manage scheme enrollments"
ON public.scheme_enrollments FOR ALL TO authenticated
USING (private.is_staff(auth.uid()))
WITH CHECK (private.is_staff(auth.uid()));

CREATE POLICY "Weavers view own scheme enrollments"
ON public.scheme_enrollments FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.weavers w
  WHERE w.id = scheme_enrollments.weaver_id AND w.user_id = auth.uid()
));
