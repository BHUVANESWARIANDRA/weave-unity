
ALTER TYPE public.dispatch_status ADD VALUE IF NOT EXISTS 'collected';

ALTER TABLE public.finished_products
  ADD COLUMN IF NOT EXISTS product_type text,
  ADD COLUMN IF NOT EXISTS quality_grade text CHECK (quality_grade IN ('A','B','C')),
  ADD COLUMN IF NOT EXISTS received_by uuid REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS remarks text;

CREATE INDEX IF NOT EXISTS idx_finished_products_weaver ON public.finished_products(weaver_id);
CREATE INDEX IF NOT EXISTS idx_finished_products_work_order ON public.finished_products(work_order_id);
CREATE INDEX IF NOT EXISTS idx_finished_products_finished_on ON public.finished_products(finished_on);
