-- 1. Schema additions
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'general',
  ADD COLUMN IF NOT EXISTS link text;

CREATE INDEX IF NOT EXISTS notifications_user_created_idx
  ON public.notifications (user_id, created_at DESC);

GRANT SELECT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own" ON public.notifications
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR private.is_staff(auth.uid()));

DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own" ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_delete_own" ON public.notifications;
CREATE POLICY "notifications_delete_own" ON public.notifications
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- 2. Helper functions
CREATE OR REPLACE FUNCTION private.notify_user(_user_id uuid, _title text, _body text, _category text, _link text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _user_id IS NULL THEN RETURN; END IF;
  INSERT INTO public.notifications (user_id, title, body, category, link, read)
  VALUES (_user_id, _title, _body, COALESCE(_category,'general'), _link, false);
END; $$;

CREATE OR REPLACE FUNCTION private.notify_staff(_title text, _body text, _category text, _link text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.notifications (user_id, title, body, category, link, read)
  SELECT ur.user_id, _title, _body, COALESCE(_category,'general'), _link, false
  FROM public.user_roles ur
  WHERE ur.role IN ('admin','officer');
END; $$;

CREATE OR REPLACE FUNCTION private.weaver_user(_weaver_id uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT user_id FROM public.weavers WHERE id = _weaver_id
$$;

CREATE OR REPLACE FUNCTION private.weaver_name(_weaver_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT full_name FROM public.weavers WHERE id = _weaver_id
$$;

-- 3. Low stock helper: total received - total distributed
CREATE OR REPLACE FUNCTION private.check_low_stock()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE received numeric; distributed numeric; remaining numeric;
BEGIN
  SELECT COALESCE(SUM(weight_kg),0) INTO received FROM public.yarn_receipts;
  SELECT COALESCE(SUM(weight_kg),0) INTO distributed FROM public.yarn_distributions;
  remaining := received - distributed;
  IF remaining < 50 THEN
    PERFORM private.notify_staff(
      'Low yarn stock',
      'Only ' || round(remaining,2) || ' kg of yarn remains in stock. Consider raising a new NHDC indent.',
      'low_stock', '/raw-materials');
  END IF;
END; $$;

-- 4. Triggers
CREATE OR REPLACE FUNCTION public.notify_yarn_receipt()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, private AS $$
BEGIN
  PERFORM private.notify_staff(
    'New yarn received',
    NEW.weight_kg || ' kg of ' || NEW.yarn_type || ' yarn received from ' || NEW.supplier || '.',
    'yarn_received', '/yarn-receipts');
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_notify_yarn_receipt ON public.yarn_receipts;
CREATE TRIGGER trg_notify_yarn_receipt AFTER INSERT ON public.yarn_receipts
FOR EACH ROW EXECUTE FUNCTION public.notify_yarn_receipt();

CREATE OR REPLACE FUNCTION public.notify_yarn_distribution()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, private AS $$
BEGIN
  PERFORM private.notify_user(private.weaver_user(NEW.weaver_id),
    'Yarn assigned to you',
    NEW.weight_kg || ' kg of ' || NEW.yarn_type || ' yarn has been assigned to you.',
    'yarn_received', '/production');
  PERFORM private.check_low_stock();
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_notify_yarn_distribution ON public.yarn_distributions;
CREATE TRIGGER trg_notify_yarn_distribution AFTER INSERT ON public.yarn_distributions
FOR EACH ROW EXECUTE FUNCTION public.notify_yarn_distribution();

CREATE OR REPLACE FUNCTION public.notify_work_order()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, private AS $$
BEGIN
  PERFORM private.notify_staff('New work order',
    'Work order ' || NEW.order_no || ' for ' || NEW.quantity || ' x ' || NEW.product || ' created.',
    'work_order', '/production');
  PERFORM private.notify_user(private.weaver_user(NEW.weaver_id),
    'New work order assigned',
    'Work order ' || NEW.order_no || ': ' || NEW.quantity || ' x ' || NEW.product ||
    COALESCE(' • due ' || NEW.delivery_date::text, '') || '.',
    'work_order', '/production');
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_notify_work_order ON public.work_orders;
CREATE TRIGGER trg_notify_work_order AFTER INSERT ON public.work_orders
FOR EACH ROW EXECUTE FUNCTION public.notify_work_order();

CREATE OR REPLACE FUNCTION public.notify_production_stage()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, private AS $$
DECLARE wo record;
BEGIN
  IF NEW.status = OLD.status THEN RETURN NEW; END IF;
  SELECT * INTO wo FROM public.work_orders WHERE id = NEW.work_order_id;
  PERFORM private.notify_staff('Production stage updated',
    'Order ' || wo.order_no || ' — stage "' || NEW.stage || '" is now ' || NEW.status || '.',
    'production', '/production');
  PERFORM private.notify_user(private.weaver_user(wo.weaver_id),
    'Production stage updated',
    'Order ' || wo.order_no || ' — stage "' || NEW.stage || '" is now ' || NEW.status || '.',
    'production', '/production');
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_notify_production_stage ON public.production_stages;
CREATE TRIGGER trg_notify_production_stage AFTER UPDATE ON public.production_stages
FOR EACH ROW EXECUTE FUNCTION public.notify_production_stage();

CREATE OR REPLACE FUNCTION public.notify_finished_product()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, private AS $$
BEGIN
  PERFORM private.notify_staff('Finished product received',
    NEW.quantity || ' x ' || NEW.product || ' received from ' ||
    COALESCE(private.weaver_name(NEW.weaver_id), 'a weaver') || '.',
    'finished_product', '/finished-products');
  PERFORM private.notify_user(private.weaver_user(NEW.weaver_id),
    'Your finished product was received',
    NEW.quantity || ' x ' || NEW.product || ' has been recorded by the society.',
    'finished_product', '/finished-products');
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_notify_finished_product ON public.finished_products;
CREATE TRIGGER trg_notify_finished_product AFTER INSERT ON public.finished_products
FOR EACH ROW EXECUTE FUNCTION public.notify_finished_product();

CREATE OR REPLACE FUNCTION public.notify_payment()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, private AS $$
BEGIN
  PERFORM private.notify_staff('Payment completed',
    'Rs ' || NEW.amount || ' (' || NEW.payment_type || ') paid to ' ||
    COALESCE(private.weaver_name(NEW.weaver_id), 'a weaver') || '.',
    'payment', '/payments');
  PERFORM private.notify_user(private.weaver_user(NEW.weaver_id),
    'Payment completed',
    'Rs ' || NEW.amount || ' has been paid to you on ' || NEW.paid_on || '.',
    'payment', '/payments');
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_notify_payment ON public.payments;
CREATE TRIGGER trg_notify_payment AFTER INSERT ON public.payments
FOR EACH ROW EXECUTE FUNCTION public.notify_payment();

CREATE OR REPLACE FUNCTION public.notify_scheme_decision()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, private AS $$
DECLARE scheme_name text;
BEGIN
  IF NEW.status = OLD.status OR NEW.status = 'pending' THEN RETURN NEW; END IF;
  SELECT name INTO scheme_name FROM public.govt_schemes WHERE id = NEW.scheme_id;
  IF NEW.status = 'approved' THEN
    PERFORM private.notify_user(private.weaver_user(NEW.weaver_id),
      'Scheme approved',
      'Your application for ' || COALESCE(scheme_name,'a scheme') || ' has been approved.',
      'scheme', '/schemes');
    PERFORM private.notify_staff('Government scheme approved',
      COALESCE(scheme_name,'Scheme') || ' approved for ' ||
      COALESCE(private.weaver_name(NEW.weaver_id),'a weaver') || '.', 'scheme', '/schemes');
  ELSE
    PERFORM private.notify_user(private.weaver_user(NEW.weaver_id),
      'Scheme rejected',
      'Your application for ' || COALESCE(scheme_name,'a scheme') || ' was rejected.' ||
      COALESCE(' Remarks: ' || NEW.remarks, ''),
      'scheme', '/schemes');
    PERFORM private.notify_staff('Government scheme rejected',
      COALESCE(scheme_name,'Scheme') || ' rejected for ' ||
      COALESCE(private.weaver_name(NEW.weaver_id),'a weaver') || '.', 'scheme', '/schemes');
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_notify_scheme_decision ON public.scheme_enrollments;
CREATE TRIGGER trg_notify_scheme_decision AFTER UPDATE ON public.scheme_enrollments
FOR EACH ROW EXECUTE FUNCTION public.notify_scheme_decision();

-- 5. Work orders due tomorrow (callable; idempotent per day)
CREATE OR REPLACE FUNCTION public.notify_due_tomorrow()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, private AS $$
DECLARE r record; n integer := 0;
BEGIN
  FOR r IN
    SELECT wo.* FROM public.work_orders wo
    WHERE wo.delivery_date = (current_date + 1) AND wo.status <> 'completed'
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM public.notifications
      WHERE category = 'due_soon' AND body LIKE '%' || r.order_no || '%'
        AND created_at::date = current_date
    ) THEN
      PERFORM private.notify_staff('Work order due tomorrow',
        'Work order ' || r.order_no || ' (' || r.product || ') is due tomorrow.',
        'due_soon', '/production');
      PERFORM private.notify_user(private.weaver_user(r.weaver_id),
        'Your work order is due tomorrow',
        'Work order ' || r.order_no || ' (' || r.product || ') is due tomorrow.',
        'due_soon', '/production');
      n := n + 1;
    END IF;
  END LOOP;
  RETURN n;
END; $$;

REVOKE ALL ON FUNCTION public.notify_due_tomorrow() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.notify_due_tomorrow() TO authenticated, service_role;

-- 6. Realtime
ALTER TABLE public.notifications REPLICA IDENTITY FULL;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;
END $$;
