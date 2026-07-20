CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE requested text; role_val public.app_role;
BEGIN
  INSERT INTO public.profiles (id, full_name, society_name, phone)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.raw_user_meta_data->>'society_name', NEW.raw_user_meta_data->>'phone')
  ON CONFLICT (id) DO NOTHING;
  requested := COALESCE(NEW.raw_user_meta_data->>'role', 'weaver');
  IF requested NOT IN ('admin','officer','weaver','government') THEN requested := 'weaver'; END IF;
  role_val := requested::public.app_role;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, role_val) ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $function$;

CREATE POLICY "Government can view weavers" ON public.weavers
  FOR SELECT TO authenticated USING (private.has_role(auth.uid(), 'government'));
CREATE POLICY "Government can view yarn_receipts" ON public.yarn_receipts
  FOR SELECT TO authenticated USING (private.has_role(auth.uid(), 'government'));
CREATE POLICY "Government can view yarn_distributions" ON public.yarn_distributions
  FOR SELECT TO authenticated USING (private.has_role(auth.uid(), 'government'));
CREATE POLICY "Government can view work_orders" ON public.work_orders
  FOR SELECT TO authenticated USING (private.has_role(auth.uid(), 'government'));
CREATE POLICY "Government can view finished_products" ON public.finished_products
  FOR SELECT TO authenticated USING (private.has_role(auth.uid(), 'government'));
CREATE POLICY "Government can view payments" ON public.payments
  FOR SELECT TO authenticated USING (private.has_role(auth.uid(), 'government'));
CREATE POLICY "Government can view scheme_enrollments" ON public.scheme_enrollments
  FOR SELECT TO authenticated USING (private.has_role(auth.uid(), 'government'));

CREATE TABLE IF NOT EXISTS public.production_stages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  work_order_id uuid NOT NULL REFERENCES public.work_orders(id) ON DELETE CASCADE,
  stage text NOT NULL CHECK (stage IN ('assigned','ratnam','aasu','banda','aachhu','handloom','finished')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','in_progress','completed')),
  completed_at timestamptz,
  remarks text,
  updated_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (work_order_id, stage)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.production_stages TO authenticated;
GRANT ALL ON public.production_stages TO service_role;

ALTER TABLE public.production_stages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff manage all production stages" ON public.production_stages
  FOR ALL TO authenticated
  USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));

CREATE POLICY "Weavers view own stages" ON public.production_stages
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.work_orders wo JOIN public.weavers w ON w.id = wo.weaver_id
    WHERE wo.id = production_stages.work_order_id AND w.user_id = auth.uid()));

CREATE POLICY "Weavers update own stages" ON public.production_stages
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.work_orders wo JOIN public.weavers w ON w.id = wo.weaver_id
    WHERE wo.id = production_stages.work_order_id AND w.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.work_orders wo JOIN public.weavers w ON w.id = wo.weaver_id
    WHERE wo.id = production_stages.work_order_id AND w.user_id = auth.uid()));

CREATE POLICY "Government view stages" ON public.production_stages
  FOR SELECT TO authenticated USING (private.has_role(auth.uid(), 'government'));

CREATE TRIGGER trg_production_stages_updated
  BEFORE UPDATE ON public.production_stages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.seed_production_stages()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.production_stages (work_order_id, stage, status) VALUES
    (NEW.id, 'assigned', 'completed'), (NEW.id, 'ratnam', 'pending'),
    (NEW.id, 'aasu', 'pending'), (NEW.id, 'banda', 'pending'),
    (NEW.id, 'aachhu', 'pending'), (NEW.id, 'handloom', 'pending'),
    (NEW.id, 'finished', 'pending')
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_work_orders_seed_stages
  AFTER INSERT ON public.work_orders
  FOR EACH ROW EXECUTE FUNCTION public.seed_production_stages();

-- Backfill for existing work orders
INSERT INTO public.production_stages (work_order_id, stage, status)
SELECT wo.id, s.stage, CASE WHEN s.stage = 'assigned' THEN 'completed' ELSE 'pending' END
FROM public.work_orders wo
CROSS JOIN (VALUES ('assigned'),('ratnam'),('aasu'),('banda'),('aachhu'),('handloom'),('finished')) AS s(stage)
ON CONFLICT DO NOTHING;