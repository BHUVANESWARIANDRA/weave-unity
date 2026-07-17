
-- =========================================================
-- Roles
-- =========================================================
CREATE TYPE public.app_role AS ENUM ('admin', 'officer', 'weaver');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('admin','officer'));
$$;

CREATE POLICY "users read own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "admins read all roles" ON public.user_roles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins manage roles" ON public.user_roles
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

-- =========================================================
-- Profiles
-- =========================================================
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  society_name text,
  phone text,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles readable to authenticated" ON public.profiles
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "users update own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "users insert own profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- =========================================================
-- Utility trigger
-- =========================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER trg_profiles_updated
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========================================================
-- Signup handler: create profile + default role
-- =========================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  requested text;
  role_val public.app_role;
BEGIN
  INSERT INTO public.profiles (id, full_name, society_name, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.raw_user_meta_data->>'society_name',
    NEW.raw_user_meta_data->>'phone'
  )
  ON CONFLICT (id) DO NOTHING;

  requested := COALESCE(NEW.raw_user_meta_data->>'role', 'weaver');
  IF requested NOT IN ('admin','officer','weaver') THEN requested := 'weaver'; END IF;
  role_val := requested::public.app_role;

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, role_val)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =========================================================
-- Weavers
-- =========================================================
CREATE TABLE public.weavers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  full_name text NOT NULL,
  phone text,
  address text,
  avatar_url text,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.weavers TO authenticated;
GRANT ALL ON public.weavers TO service_role;
ALTER TABLE public.weavers ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_weavers_updated BEFORE UPDATE ON public.weavers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE POLICY "weavers viewable by authenticated" ON public.weavers FOR SELECT TO authenticated USING (true);
CREATE POLICY "staff manage weavers" ON public.weavers FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

-- =========================================================
-- Yarn receipts
-- =========================================================
CREATE TABLE public.yarn_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier text NOT NULL,
  yarn_type text NOT NULL,
  yarn_count text,
  weight_kg numeric NOT NULL DEFAULT 0,
  invoice_no text,
  received_on date NOT NULL DEFAULT CURRENT_DATE,
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.yarn_receipts TO authenticated;
GRANT ALL ON public.yarn_receipts TO service_role;
ALTER TABLE public.yarn_receipts ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_yarn_receipts_updated BEFORE UPDATE ON public.yarn_receipts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE POLICY "yarn_receipts viewable" ON public.yarn_receipts FOR SELECT TO authenticated USING (true);
CREATE POLICY "staff manage yarn_receipts" ON public.yarn_receipts FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

-- =========================================================
-- Yarn distributions
-- =========================================================
CREATE TABLE public.yarn_distributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  weaver_id uuid NOT NULL REFERENCES public.weavers(id) ON DELETE RESTRICT,
  yarn_type text NOT NULL,
  weight_kg numeric NOT NULL DEFAULT 0,
  purpose text,
  distributed_on date NOT NULL DEFAULT CURRENT_DATE,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.yarn_distributions TO authenticated;
GRANT ALL ON public.yarn_distributions TO service_role;
ALTER TABLE public.yarn_distributions ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_yd_updated BEFORE UPDATE ON public.yarn_distributions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE POLICY "yd viewable" ON public.yarn_distributions FOR SELECT TO authenticated USING (true);
CREATE POLICY "staff manage yd" ON public.yarn_distributions FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

-- =========================================================
-- Work orders
-- =========================================================
CREATE TYPE public.work_stage AS ENUM (
  'thread_winding','warp_preparation','beam_preparation','threading','weaving','completed'
);
CREATE TYPE public.work_status AS ENUM ('pending','in_progress','completed');

CREATE TABLE public.work_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no text UNIQUE NOT NULL,
  weaver_id uuid REFERENCES public.weavers(id) ON DELETE SET NULL,
  product text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  stage public.work_stage NOT NULL DEFAULT 'thread_winding',
  status public.work_status NOT NULL DEFAULT 'pending',
  progress integer NOT NULL DEFAULT 0,
  delivery_date date,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.work_orders TO authenticated;
GRANT ALL ON public.work_orders TO service_role;
ALTER TABLE public.work_orders ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_wo_updated BEFORE UPDATE ON public.work_orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE POLICY "wo viewable" ON public.work_orders FOR SELECT TO authenticated USING (true);
CREATE POLICY "staff manage wo" ON public.work_orders FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

CREATE TABLE public.work_order_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  work_order_id uuid NOT NULL REFERENCES public.work_orders(id) ON DELETE CASCADE,
  stage public.work_stage NOT NULL,
  note text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.work_order_events TO authenticated;
GRANT ALL ON public.work_order_events TO service_role;
ALTER TABLE public.work_order_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "woe viewable" ON public.work_order_events FOR SELECT TO authenticated USING (true);
CREATE POLICY "staff manage woe" ON public.work_order_events FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

-- =========================================================
-- Finished products
-- =========================================================
CREATE TYPE public.dispatch_status AS ENUM ('in_stock','dispatched');

CREATE TABLE public.finished_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  weaver_id uuid REFERENCES public.weavers(id) ON DELETE SET NULL,
  work_order_id uuid REFERENCES public.work_orders(id) ON DELETE SET NULL,
  status public.dispatch_status NOT NULL DEFAULT 'in_stock',
  finished_on date NOT NULL DEFAULT CURRENT_DATE,
  dispatched_on date,
  dispatched_to text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.finished_products TO authenticated;
GRANT ALL ON public.finished_products TO service_role;
ALTER TABLE public.finished_products ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_fp_updated BEFORE UPDATE ON public.finished_products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE POLICY "fp viewable" ON public.finished_products FOR SELECT TO authenticated USING (true);
CREATE POLICY "staff manage fp" ON public.finished_products FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

-- =========================================================
-- Payments
-- =========================================================
CREATE TYPE public.payment_type AS ENUM ('weaver_payment','govt_incentive','advance');

CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  weaver_id uuid REFERENCES public.weavers(id) ON DELETE SET NULL,
  amount numeric NOT NULL DEFAULT 0,
  payment_type public.payment_type NOT NULL DEFAULT 'weaver_payment',
  paid_on date NOT NULL DEFAULT CURRENT_DATE,
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_pay_updated BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE POLICY "pay viewable" ON public.payments FOR SELECT TO authenticated USING (true);
CREATE POLICY "staff manage pay" ON public.payments FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

-- =========================================================
-- Government schemes
-- =========================================================
CREATE TABLE public.govt_schemes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.govt_schemes TO authenticated;
GRANT ALL ON public.govt_schemes TO service_role;
ALTER TABLE public.govt_schemes ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_gs_updated BEFORE UPDATE ON public.govt_schemes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE POLICY "gs viewable" ON public.govt_schemes FOR SELECT TO authenticated USING (true);
CREATE POLICY "staff manage gs" ON public.govt_schemes FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

CREATE TABLE public.scheme_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id uuid NOT NULL REFERENCES public.govt_schemes(id) ON DELETE CASCADE,
  weaver_id uuid NOT NULL REFERENCES public.weavers(id) ON DELETE CASCADE,
  enrolled_on date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (scheme_id, weaver_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.scheme_enrollments TO authenticated;
GRANT ALL ON public.scheme_enrollments TO service_role;
ALTER TABLE public.scheme_enrollments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "se viewable" ON public.scheme_enrollments FOR SELECT TO authenticated USING (true);
CREATE POLICY "staff manage se" ON public.scheme_enrollments FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

-- =========================================================
-- Notifications
-- =========================================================
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own notifications read" ON public.notifications FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own notifications update" ON public.notifications FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own notifications delete" ON public.notifications FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "staff insert notifications" ON public.notifications FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()) OR auth.uid() = user_id);
