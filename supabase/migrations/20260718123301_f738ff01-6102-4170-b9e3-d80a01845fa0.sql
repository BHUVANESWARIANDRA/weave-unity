
CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

CREATE OR REPLACE FUNCTION private.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role); $$;

CREATE OR REPLACE FUNCTION private.is_staff(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('admin','officer')); $$;

REVOKE ALL ON FUNCTION private.has_role(uuid, public.app_role) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.is_staff(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.is_staff(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "fp viewable" ON public.finished_products;
DROP POLICY IF EXISTS "staff manage fp" ON public.finished_products;
DROP POLICY IF EXISTS "gs viewable" ON public.govt_schemes;
DROP POLICY IF EXISTS "staff manage gs" ON public.govt_schemes;
DROP POLICY IF EXISTS "pay viewable" ON public.payments;
DROP POLICY IF EXISTS "staff manage pay" ON public.payments;
DROP POLICY IF EXISTS "profiles readable to authenticated" ON public.profiles;
DROP POLICY IF EXISTS "se viewable" ON public.scheme_enrollments;
DROP POLICY IF EXISTS "staff manage se" ON public.scheme_enrollments;
DROP POLICY IF EXISTS "admins manage roles" ON public.user_roles;
DROP POLICY IF EXISTS "admins read all roles" ON public.user_roles;
DROP POLICY IF EXISTS "weavers viewable by authenticated" ON public.weavers;
DROP POLICY IF EXISTS "staff manage weavers" ON public.weavers;
DROP POLICY IF EXISTS "woe viewable" ON public.work_order_events;
DROP POLICY IF EXISTS "staff manage woe" ON public.work_order_events;
DROP POLICY IF EXISTS "wo viewable" ON public.work_orders;
DROP POLICY IF EXISTS "staff manage wo" ON public.work_orders;
DROP POLICY IF EXISTS "yd viewable" ON public.yarn_distributions;
DROP POLICY IF EXISTS "staff manage yd" ON public.yarn_distributions;
DROP POLICY IF EXISTS "yarn_receipts viewable" ON public.yarn_receipts;
DROP POLICY IF EXISTS "staff manage yarn_receipts" ON public.yarn_receipts;
DROP POLICY IF EXISTS "staff insert notifications" ON public.notifications;

DROP FUNCTION IF EXISTS public.has_role(uuid, public.app_role);
DROP FUNCTION IF EXISTS public.is_staff(uuid);

CREATE POLICY "admins manage roles" ON public.user_roles FOR ALL TO authenticated
  USING (private.has_role(auth.uid(),'admin')) WITH CHECK (private.has_role(auth.uid(),'admin'));
CREATE POLICY "admins read all roles" ON public.user_roles FOR SELECT TO authenticated
  USING (private.has_role(auth.uid(),'admin'));

CREATE POLICY "profiles read own or staff" ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = id OR private.is_staff(auth.uid()));

CREATE POLICY "gs viewable" ON public.govt_schemes FOR SELECT TO authenticated USING (true);
CREATE POLICY "staff manage gs" ON public.govt_schemes FOR ALL TO authenticated
  USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));

CREATE POLICY "staff manage weavers" ON public.weavers FOR ALL TO authenticated
  USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "weavers read own or staff" ON public.weavers FOR SELECT TO authenticated
  USING (private.is_staff(auth.uid()) OR user_id = auth.uid());

CREATE POLICY "staff manage pay" ON public.payments FOR ALL TO authenticated
  USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "payments read staff or own" ON public.payments FOR SELECT TO authenticated
  USING (private.is_staff(auth.uid()) OR EXISTS (
    SELECT 1 FROM public.weavers w WHERE w.id = payments.weaver_id AND w.user_id = auth.uid()));

CREATE POLICY "staff manage fp" ON public.finished_products FOR ALL TO authenticated
  USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "fp read staff or own" ON public.finished_products FOR SELECT TO authenticated
  USING (private.is_staff(auth.uid()) OR EXISTS (
    SELECT 1 FROM public.weavers w WHERE w.id = finished_products.weaver_id AND w.user_id = auth.uid()));

CREATE POLICY "staff manage se" ON public.scheme_enrollments FOR ALL TO authenticated
  USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "se read staff or own" ON public.scheme_enrollments FOR SELECT TO authenticated
  USING (private.is_staff(auth.uid()) OR EXISTS (
    SELECT 1 FROM public.weavers w WHERE w.id = scheme_enrollments.weaver_id AND w.user_id = auth.uid()));

CREATE POLICY "staff manage wo" ON public.work_orders FOR ALL TO authenticated
  USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "wo read staff or own" ON public.work_orders FOR SELECT TO authenticated
  USING (private.is_staff(auth.uid()) OR EXISTS (
    SELECT 1 FROM public.weavers w WHERE w.id = work_orders.weaver_id AND w.user_id = auth.uid()));

CREATE POLICY "staff manage woe" ON public.work_order_events FOR ALL TO authenticated
  USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "woe read staff or own" ON public.work_order_events FOR SELECT TO authenticated
  USING (private.is_staff(auth.uid()) OR EXISTS (
    SELECT 1 FROM public.work_orders wo JOIN public.weavers w ON w.id = wo.weaver_id
    WHERE wo.id = work_order_events.work_order_id AND w.user_id = auth.uid()));

CREATE POLICY "staff manage yd" ON public.yarn_distributions FOR ALL TO authenticated
  USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY "yd read staff or own" ON public.yarn_distributions FOR SELECT TO authenticated
  USING (private.is_staff(auth.uid()) OR EXISTS (
    SELECT 1 FROM public.weavers w WHERE w.id = yarn_distributions.weaver_id AND w.user_id = auth.uid()));

CREATE POLICY "staff manage yarn_receipts" ON public.yarn_receipts FOR ALL TO authenticated
  USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));

CREATE POLICY "staff insert notifications" ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (private.is_staff(auth.uid()));
