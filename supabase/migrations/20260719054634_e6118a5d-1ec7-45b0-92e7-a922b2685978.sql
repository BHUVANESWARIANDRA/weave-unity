-- Ensure role helper functions exist in a non-public schema used by RLS policies
CREATE SCHEMA IF NOT EXISTS private;

CREATE OR REPLACE FUNCTION private.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  );
$$;

CREATE OR REPLACE FUNCTION private.is_staff(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('admin'::public.app_role, 'officer'::public.app_role)
  );
$$;

-- Keep role helper functions callable by authenticated sessions for RLS evaluation only.
REVOKE ALL ON FUNCTION private.has_role(uuid, public.app_role) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.is_staff(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.is_staff(uuid) TO authenticated, service_role;

-- Backfill missing profile and role rows for existing users.
INSERT INTO public.profiles (id, full_name, society_name, phone)
SELECT
  u.id,
  COALESCE(u.raw_user_meta_data->>'full_name', u.email),
  u.raw_user_meta_data->>'society_name',
  u.raw_user_meta_data->>'phone'
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL;

INSERT INTO public.user_roles (user_id, role)
SELECT
  u.id,
  CASE
    WHEN u.raw_user_meta_data->>'role' IN ('admin', 'officer', 'weaver')
      THEN (u.raw_user_meta_data->>'role')::public.app_role
    ELSE 'weaver'::public.app_role
  END
FROM auth.users u
LEFT JOIN public.user_roles ur ON ur.user_id = u.id
WHERE ur.user_id IS NULL;

-- Required Data API grants: RLS still decides which rows are visible/editable.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.finished_products TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.govt_schemes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payments TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.scheme_enrollments TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.weavers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.work_order_events TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.work_orders TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.yarn_distributions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.yarn_receipts TO authenticated;

GRANT ALL ON public.finished_products TO service_role;
GRANT ALL ON public.govt_schemes TO service_role;
GRANT ALL ON public.notifications TO service_role;
GRANT ALL ON public.payments TO service_role;
GRANT ALL ON public.profiles TO service_role;
GRANT ALL ON public.scheme_enrollments TO service_role;
GRANT ALL ON public.user_roles TO service_role;
GRANT ALL ON public.weavers TO service_role;
GRANT ALL ON public.work_order_events TO service_role;
GRANT ALL ON public.work_orders TO service_role;
GRANT ALL ON public.yarn_distributions TO service_role;
GRANT ALL ON public.yarn_receipts TO service_role;

REVOKE ALL ON public.finished_products FROM anon;
REVOKE ALL ON public.govt_schemes FROM anon;
REVOKE ALL ON public.notifications FROM anon;
REVOKE ALL ON public.payments FROM anon;
REVOKE ALL ON public.profiles FROM anon;
REVOKE ALL ON public.scheme_enrollments FROM anon;
REVOKE ALL ON public.user_roles FROM anon;
REVOKE ALL ON public.weavers FROM anon;
REVOKE ALL ON public.work_order_events FROM anon;
REVOKE ALL ON public.work_orders FROM anon;
REVOKE ALL ON public.yarn_distributions FROM anon;
REVOKE ALL ON public.yarn_receipts FROM anon;

ALTER TABLE public.finished_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.govt_schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheme_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weavers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_order_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.yarn_distributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.yarn_receipts ENABLE ROW LEVEL SECURITY;

-- Drop old policies so this migration is authoritative and idempotent.
DO $$
DECLARE
  p record;
BEGIN
  FOR p IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'finished_products', 'govt_schemes', 'notifications', 'payments',
        'profiles', 'scheme_enrollments', 'user_roles', 'weavers',
        'work_order_events', 'work_orders', 'yarn_distributions', 'yarn_receipts'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', p.policyname, p.schemaname, p.tablename);
  END LOOP;
END $$;

-- PROFILES: staff manage all; users may read/update their own profile.
CREATE POLICY "profiles_staff_select" ON public.profiles FOR SELECT TO authenticated
USING (private.is_staff(auth.uid()));
CREATE POLICY "profiles_own_select" ON public.profiles FOR SELECT TO authenticated
USING (id = auth.uid());
CREATE POLICY "profiles_staff_insert" ON public.profiles FOR INSERT TO authenticated
WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "profiles_own_insert" ON public.profiles FOR INSERT TO authenticated
WITH CHECK (id = auth.uid());
CREATE POLICY "profiles_staff_update" ON public.profiles FOR UPDATE TO authenticated
USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "profiles_own_update" ON public.profiles FOR UPDATE TO authenticated
USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "profiles_staff_delete" ON public.profiles FOR DELETE TO authenticated
USING (private.is_staff(auth.uid()));

-- USER ROLES: users read their role; admins manage role assignments.
CREATE POLICY "user_roles_own_select" ON public.user_roles FOR SELECT TO authenticated
USING (user_id = auth.uid());
CREATE POLICY "user_roles_admin_select" ON public.user_roles FOR SELECT TO authenticated
USING (private.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "user_roles_admin_insert" ON public.user_roles FOR INSERT TO authenticated
WITH CHECK (private.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "user_roles_admin_update" ON public.user_roles FOR UPDATE TO authenticated
USING (private.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (private.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "user_roles_admin_delete" ON public.user_roles FOR DELETE TO authenticated
USING (private.has_role(auth.uid(), 'admin'::public.app_role));

-- WEAVERS: staff manage all; linked weaver users read only their own record.
CREATE POLICY "weavers_staff_select" ON public.weavers FOR SELECT TO authenticated
USING (private.is_staff(auth.uid()));
CREATE POLICY "weavers_own_select" ON public.weavers FOR SELECT TO authenticated
USING (user_id = auth.uid());
CREATE POLICY "weavers_staff_insert" ON public.weavers FOR INSERT TO authenticated
WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "weavers_staff_update" ON public.weavers FOR UPDATE TO authenticated
USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "weavers_staff_delete" ON public.weavers FOR DELETE TO authenticated
USING (private.is_staff(auth.uid()));

-- RAW MATERIALS / YARN RECEIPTS: staff only.
CREATE POLICY "yarn_receipts_staff_select" ON public.yarn_receipts FOR SELECT TO authenticated
USING (private.is_staff(auth.uid()));
CREATE POLICY "yarn_receipts_staff_insert" ON public.yarn_receipts FOR INSERT TO authenticated
WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "yarn_receipts_staff_update" ON public.yarn_receipts FOR UPDATE TO authenticated
USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "yarn_receipts_staff_delete" ON public.yarn_receipts FOR DELETE TO authenticated
USING (private.is_staff(auth.uid()));

-- YARN DISTRIBUTIONS: staff manage all; weavers read their assigned distributions.
CREATE POLICY "yarn_distributions_staff_select" ON public.yarn_distributions FOR SELECT TO authenticated
USING (private.is_staff(auth.uid()));
CREATE POLICY "yarn_distributions_own_select" ON public.yarn_distributions FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.weavers w WHERE w.id = yarn_distributions.weaver_id AND w.user_id = auth.uid()));
CREATE POLICY "yarn_distributions_staff_insert" ON public.yarn_distributions FOR INSERT TO authenticated
WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "yarn_distributions_staff_update" ON public.yarn_distributions FOR UPDATE TO authenticated
USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "yarn_distributions_staff_delete" ON public.yarn_distributions FOR DELETE TO authenticated
USING (private.is_staff(auth.uid()));

-- WORK ORDERS / PRODUCTION TRACKING: staff manage all; weavers read and update only their own assigned production progress.
CREATE POLICY "work_orders_staff_select" ON public.work_orders FOR SELECT TO authenticated
USING (private.is_staff(auth.uid()));
CREATE POLICY "work_orders_own_select" ON public.work_orders FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.weavers w WHERE w.id = work_orders.weaver_id AND w.user_id = auth.uid()));
CREATE POLICY "work_orders_staff_insert" ON public.work_orders FOR INSERT TO authenticated
WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "work_orders_staff_update" ON public.work_orders FOR UPDATE TO authenticated
USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "work_orders_own_progress_update" ON public.work_orders FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.weavers w WHERE w.id = work_orders.weaver_id AND w.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.weavers w WHERE w.id = work_orders.weaver_id AND w.user_id = auth.uid()));
CREATE POLICY "work_orders_staff_delete" ON public.work_orders FOR DELETE TO authenticated
USING (private.is_staff(auth.uid()));

-- Restrict non-staff work order updates to production progress fields only.
CREATE OR REPLACE FUNCTION public.validate_work_order_weaver_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private
AS $$
BEGIN
  IF private.is_staff(auth.uid()) THEN
    RETURN NEW;
  END IF;

  IF EXISTS (SELECT 1 FROM public.weavers w WHERE w.id = OLD.weaver_id AND w.user_id = auth.uid()) THEN
    IF NEW.id IS DISTINCT FROM OLD.id
      OR NEW.order_no IS DISTINCT FROM OLD.order_no
      OR NEW.weaver_id IS DISTINCT FROM OLD.weaver_id
      OR NEW.product IS DISTINCT FROM OLD.product
      OR NEW.quantity IS DISTINCT FROM OLD.quantity
      OR NEW.delivery_date IS DISTINCT FROM OLD.delivery_date
      OR NEW.created_by IS DISTINCT FROM OLD.created_by
      OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Weavers can only update production progress fields';
    END IF;
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Not allowed to update this work order';
END;
$$;

REVOKE ALL ON FUNCTION public.validate_work_order_weaver_update() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.validate_work_order_weaver_update() TO service_role;

DROP TRIGGER IF EXISTS aaa_validate_work_order_weaver_update ON public.work_orders;
CREATE TRIGGER aaa_validate_work_order_weaver_update
BEFORE UPDATE ON public.work_orders
FOR EACH ROW
EXECUTE FUNCTION public.validate_work_order_weaver_update();

-- WORK ORDER EVENTS: staff manage all; weavers can read and add/update their own assigned stage records.
CREATE POLICY "work_order_events_staff_select" ON public.work_order_events FOR SELECT TO authenticated
USING (private.is_staff(auth.uid()));
CREATE POLICY "work_order_events_own_select" ON public.work_order_events FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1
  FROM public.work_orders wo
  JOIN public.weavers w ON w.id = wo.weaver_id
  WHERE wo.id = work_order_events.work_order_id
    AND w.user_id = auth.uid()
));
CREATE POLICY "work_order_events_staff_insert" ON public.work_order_events FOR INSERT TO authenticated
WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "work_order_events_own_insert" ON public.work_order_events FOR INSERT TO authenticated
WITH CHECK (
  created_by = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.work_orders wo
    JOIN public.weavers w ON w.id = wo.weaver_id
    WHERE wo.id = work_order_events.work_order_id
      AND w.user_id = auth.uid()
  )
);
CREATE POLICY "work_order_events_staff_update" ON public.work_order_events FOR UPDATE TO authenticated
USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "work_order_events_own_update" ON public.work_order_events FOR UPDATE TO authenticated
USING (
  created_by = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.work_orders wo
    JOIN public.weavers w ON w.id = wo.weaver_id
    WHERE wo.id = work_order_events.work_order_id
      AND w.user_id = auth.uid()
  )
)
WITH CHECK (
  created_by = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.work_orders wo
    JOIN public.weavers w ON w.id = wo.weaver_id
    WHERE wo.id = work_order_events.work_order_id
      AND w.user_id = auth.uid()
  )
);
CREATE POLICY "work_order_events_staff_delete" ON public.work_order_events FOR DELETE TO authenticated
USING (private.is_staff(auth.uid()));

-- FINISHED PRODUCTS: staff manage all; weavers read their own products.
CREATE POLICY "finished_products_staff_select" ON public.finished_products FOR SELECT TO authenticated
USING (private.is_staff(auth.uid()));
CREATE POLICY "finished_products_own_select" ON public.finished_products FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.weavers w WHERE w.id = finished_products.weaver_id AND w.user_id = auth.uid()));
CREATE POLICY "finished_products_staff_insert" ON public.finished_products FOR INSERT TO authenticated
WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "finished_products_staff_update" ON public.finished_products FOR UPDATE TO authenticated
USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "finished_products_staff_delete" ON public.finished_products FOR DELETE TO authenticated
USING (private.is_staff(auth.uid()));

-- PAYMENTS: staff manage all; weavers read their own payments.
CREATE POLICY "payments_staff_select" ON public.payments FOR SELECT TO authenticated
USING (private.is_staff(auth.uid()));
CREATE POLICY "payments_own_select" ON public.payments FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.weavers w WHERE w.id = payments.weaver_id AND w.user_id = auth.uid()));
CREATE POLICY "payments_staff_insert" ON public.payments FOR INSERT TO authenticated
WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "payments_staff_update" ON public.payments FOR UPDATE TO authenticated
USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "payments_staff_delete" ON public.payments FOR DELETE TO authenticated
USING (private.is_staff(auth.uid()));

-- GOVERNMENT SCHEMES: staff only for this app's management tables.
CREATE POLICY "govt_schemes_staff_select" ON public.govt_schemes FOR SELECT TO authenticated
USING (private.is_staff(auth.uid()));
CREATE POLICY "govt_schemes_staff_insert" ON public.govt_schemes FOR INSERT TO authenticated
WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "govt_schemes_staff_update" ON public.govt_schemes FOR UPDATE TO authenticated
USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "govt_schemes_staff_delete" ON public.govt_schemes FOR DELETE TO authenticated
USING (private.is_staff(auth.uid()));

-- SCHEME ENROLLMENTS: staff only.
CREATE POLICY "scheme_enrollments_staff_select" ON public.scheme_enrollments FOR SELECT TO authenticated
USING (private.is_staff(auth.uid()));
CREATE POLICY "scheme_enrollments_staff_insert" ON public.scheme_enrollments FOR INSERT TO authenticated
WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "scheme_enrollments_staff_update" ON public.scheme_enrollments FOR UPDATE TO authenticated
USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "scheme_enrollments_staff_delete" ON public.scheme_enrollments FOR DELETE TO authenticated
USING (private.is_staff(auth.uid()));

-- NOTIFICATIONS: staff manage all; users manage only their own notifications.
CREATE POLICY "notifications_staff_select" ON public.notifications FOR SELECT TO authenticated
USING (private.is_staff(auth.uid()));
CREATE POLICY "notifications_own_select" ON public.notifications FOR SELECT TO authenticated
USING (user_id = auth.uid());
CREATE POLICY "notifications_staff_insert" ON public.notifications FOR INSERT TO authenticated
WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "notifications_staff_update" ON public.notifications FOR UPDATE TO authenticated
USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "notifications_own_update" ON public.notifications FOR UPDATE TO authenticated
USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "notifications_staff_delete" ON public.notifications FOR DELETE TO authenticated
USING (private.is_staff(auth.uid()));
CREATE POLICY "notifications_own_delete" ON public.notifications FOR DELETE TO authenticated
USING (user_id = auth.uid());