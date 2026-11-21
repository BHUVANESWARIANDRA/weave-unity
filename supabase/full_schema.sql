-- =========================================================
-- WEAVETRACK COMPLETE DATABASE SCHEMA FOR SUPABASE
-- Run this in Supabase Dashboard -> SQL Editor -> New Query
-- =========================================================

-- 1. Create Private Schema and Utility Functions
CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

-- 2. Custom Enums
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'officer', 'weaver', 'government');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- If app_role already existed without government:
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'government';

ALTER TYPE public.work_stage ADD VALUE IF NOT EXISTS 'quality_check' BEFORE 'completed';

DO $$ BEGIN
  CREATE TYPE public.work_stage AS ENUM ('thread_winding', 'warp_preparation', 'beam_preparation', 'threading', 'weaving', 'quality_check', 'completed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.work_status AS ENUM ('pending', 'in_progress', 'completed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.dispatch_status AS ENUM ('in_stock', 'dispatched', 'collected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_type AS ENUM ('weaver_payment', 'govt_incentive', 'advance');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.scheme_status AS ENUM ('pending', 'approved', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 3. Utility Trigger Function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END; $$;

-- 4. User Roles Table & Functions
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION private.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE OR REPLACE FUNCTION private.is_staff(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('admin'::public.app_role, 'officer'::public.app_role));
$$;

REVOKE ALL ON FUNCTION private.has_role(uuid, public.app_role) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.is_staff(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.is_staff(uuid) TO authenticated, service_role;

-- 5. Profiles Table & Signup Trigger
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  society_name text,
  phone text,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS village text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS district text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS address text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS dob date;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS gender text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS aadhaar text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS bank_account text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS ifsc_code text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS weaver_code text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS employee_id text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS designation text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS govt_department text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS govt_office text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS joining_date date;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS trg_profiles_updated ON public.profiles;
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
  IF requested NOT IN ('admin', 'officer', 'weaver', 'government') THEN requested := 'weaver'; END IF;
  role_val := requested::public.app_role;

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, role_val)
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 6. Weavers Table
CREATE TABLE IF NOT EXISTS public.weavers (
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

DROP TRIGGER IF EXISTS trg_weavers_updated ON public.weavers;
CREATE TRIGGER trg_weavers_updated BEFORE UPDATE ON public.weavers
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. Yarn Receipts Table
CREATE TABLE IF NOT EXISTS public.yarn_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier text NOT NULL,
  yarn_type text NOT NULL,
  yarn_count text,
  lot_number text,
  weight_kg numeric NOT NULL DEFAULT 0,
  invoice_no text,
  received_on date NOT NULL DEFAULT CURRENT_DATE,
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.yarn_receipts ADD COLUMN IF NOT EXISTS lot_number text;
ALTER TABLE public.yarn_receipts ADD COLUMN IF NOT EXISTS invoice_no text;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.yarn_receipts TO authenticated;
GRANT ALL ON public.yarn_receipts TO service_role;
ALTER TABLE public.yarn_receipts ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS trg_yarn_receipts_updated ON public.yarn_receipts;
CREATE TRIGGER trg_yarn_receipts_updated BEFORE UPDATE ON public.yarn_receipts
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8. Yarn Distributions Table
CREATE TABLE IF NOT EXISTS public.yarn_distributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  weaver_id uuid NOT NULL REFERENCES public.weavers(id) ON DELETE RESTRICT,
  yarn_type text NOT NULL,
  weight_kg numeric NOT NULL DEFAULT 0,
  purpose text,
  lot_number text,
  product_type text,
  expected_quantity integer,
  expected_completion_date date,
  status text DEFAULT 'issued',
  remarks text,
  work_order_id uuid REFERENCES public.work_orders(id) ON DELETE SET NULL,
  yarn_receipt_id uuid REFERENCES public.yarn_receipts(id) ON DELETE SET NULL,
  distributed_on date NOT NULL DEFAULT CURRENT_DATE,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.yarn_distributions ADD COLUMN IF NOT EXISTS lot_number text;
ALTER TABLE public.yarn_distributions ADD COLUMN IF NOT EXISTS product_type text;
ALTER TABLE public.yarn_distributions ADD COLUMN IF NOT EXISTS expected_quantity integer;
ALTER TABLE public.yarn_distributions ADD COLUMN IF NOT EXISTS expected_completion_date date;
ALTER TABLE public.yarn_distributions ADD COLUMN IF NOT EXISTS status text DEFAULT 'issued';
ALTER TABLE public.yarn_distributions ADD COLUMN IF NOT EXISTS remarks text;
ALTER TABLE public.yarn_distributions ADD COLUMN IF NOT EXISTS work_order_id uuid REFERENCES public.work_orders(id) ON DELETE SET NULL;
ALTER TABLE public.yarn_distributions ADD COLUMN IF NOT EXISTS yarn_receipt_id uuid REFERENCES public.yarn_receipts(id) ON DELETE SET NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.yarn_distributions TO authenticated;
GRANT ALL ON public.yarn_distributions TO service_role;
ALTER TABLE public.yarn_distributions ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS trg_yd_updated ON public.yarn_distributions;
CREATE TRIGGER trg_yd_updated BEFORE UPDATE ON public.yarn_distributions
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 9. Work Orders Table
CREATE TABLE IF NOT EXISTS public.work_orders (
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

DROP TRIGGER IF EXISTS trg_wo_updated ON public.work_orders;
CREATE TRIGGER trg_wo_updated BEFORE UPDATE ON public.work_orders
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.work_order_events (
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

-- 10. Production Stages Table (7 Stages Tracking)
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

DROP TRIGGER IF EXISTS trg_production_stages_updated ON public.production_stages;
CREATE TRIGGER trg_production_stages_updated BEFORE UPDATE ON public.production_stages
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

DROP TRIGGER IF EXISTS trg_work_orders_seed_stages ON public.work_orders;
CREATE TRIGGER trg_work_orders_seed_stages
  AFTER INSERT ON public.work_orders
  FOR EACH ROW EXECUTE FUNCTION public.seed_production_stages();

-- 11. Finished Products Table
CREATE TABLE IF NOT EXISTS public.finished_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  weaver_id uuid REFERENCES public.weavers(id) ON DELETE SET NULL,
  work_order_id uuid REFERENCES public.work_orders(id) ON DELETE SET NULL,
  status public.dispatch_status NOT NULL DEFAULT 'in_stock',
  finished_on date NOT NULL DEFAULT CURRENT_DATE,
  dispatched_on date,
  dispatched_to text,
  product_type text,
  quality_grade text CHECK (quality_grade IN ('A','B','C')),
  received_by uuid REFERENCES auth.users(id),
  remarks text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.finished_products TO authenticated;
GRANT ALL ON public.finished_products TO service_role;
ALTER TABLE public.finished_products ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS trg_fp_updated ON public.finished_products;
CREATE TRIGGER trg_fp_updated BEFORE UPDATE ON public.finished_products
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 12. Payments Table
CREATE TABLE IF NOT EXISTS public.payments (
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

DROP TRIGGER IF EXISTS trg_pay_updated ON public.payments;
CREATE TRIGGER trg_pay_updated BEFORE UPDATE ON public.payments
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 13. Government Schemes & Enrollments
CREATE TABLE IF NOT EXISTS public.govt_schemes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  category text,
  benefit_amount numeric,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.govt_schemes TO authenticated;
GRANT ALL ON public.govt_schemes TO service_role;
ALTER TABLE public.govt_schemes ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS trg_gs_updated ON public.govt_schemes;
CREATE TRIGGER trg_gs_updated BEFORE UPDATE ON public.govt_schemes
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.scheme_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id uuid NOT NULL REFERENCES public.govt_schemes(id) ON DELETE CASCADE,
  weaver_id uuid NOT NULL REFERENCES public.weavers(id) ON DELETE CASCADE,
  enrolled_on date NOT NULL DEFAULT CURRENT_DATE,
  eligible boolean NOT NULL DEFAULT true,
  applied_date date NOT NULL DEFAULT CURRENT_DATE,
  status public.scheme_status NOT NULL DEFAULT 'pending',
  amount_received numeric NOT NULL DEFAULT 0,
  next_renewal_date date,
  remarks text,
  reviewed_by uuid REFERENCES auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (scheme_id, weaver_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.scheme_enrollments TO authenticated;
GRANT ALL ON public.scheme_enrollments TO service_role;
ALTER TABLE public.scheme_enrollments ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS update_scheme_enrollments_updated_at ON public.scheme_enrollments;
CREATE TRIGGER update_scheme_enrollments_updated_at
  BEFORE UPDATE ON public.scheme_enrollments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 14. Notifications Table
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text,
  category text NOT NULL DEFAULT 'general',
  link text,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- 15. RLS Policies
-- Clear old policies dynamically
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
        'work_order_events', 'work_orders', 'yarn_distributions', 'yarn_receipts', 'production_stages'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', p.policyname, p.schemaname, p.tablename);
  END LOOP;
END $$;

-- 15. RLS Policies - Open access for authenticated users across all tables
CREATE POLICY "authenticated_all_weavers" ON public.weavers FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_all_profiles" ON public.profiles FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_all_user_roles" ON public.user_roles FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_all_yarn_receipts" ON public.yarn_receipts FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_all_yarn_distributions" ON public.yarn_distributions FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_all_work_orders" ON public.work_orders FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_all_work_order_events" ON public.work_order_events FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_all_production_stages" ON public.production_stages FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_all_finished_products" ON public.finished_products FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_all_payments" ON public.payments FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_all_govt_schemes" ON public.govt_schemes FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_all_scheme_enrollments" ON public.scheme_enrollments FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_all_notifications" ON public.notifications FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Ensure full table permissions for authenticated users
GRANT ALL ON public.weavers TO authenticated;
GRANT ALL ON public.profiles TO authenticated;
GRANT ALL ON public.user_roles TO authenticated;
GRANT ALL ON public.yarn_receipts TO authenticated;
GRANT ALL ON public.yarn_distributions TO authenticated;
GRANT ALL ON public.work_orders TO authenticated;
GRANT ALL ON public.work_order_events TO authenticated;
GRANT ALL ON public.production_stages TO authenticated;
GRANT ALL ON public.finished_products TO authenticated;
GRANT ALL ON public.payments TO authenticated;
GRANT ALL ON public.govt_schemes TO authenticated;
GRANT ALL ON public.scheme_enrollments TO authenticated;
GRANT ALL ON public.notifications TO authenticated;

-- 16. Seed Default Government Schemes
INSERT INTO public.govt_schemes (name, description, category, active)
SELECT v.name, v.description, v.category, true
FROM (VALUES
  ('Chenetha Pathakam', 'Welfare assistance scheme for handloom weaver families.', 'chenetha_pathakam'),
  ('Weaver Insurance', 'Life and accident insurance coverage for registered weavers.', 'insurance'),
  ('Weaver Pension', 'Monthly pension support for senior handloom weavers.', 'pension'),
  ('Yarn Subsidy', 'Subsidy on cotton yarn purchase through NHDC.', 'subsidy')
) AS v(name, description, category)
WHERE NOT EXISTS (SELECT 1 FROM public.govt_schemes g WHERE g.category = v.category);

-- 17. Notify PostgREST to reload schema cache
NOTIFY pgrst, 'reload schema';
