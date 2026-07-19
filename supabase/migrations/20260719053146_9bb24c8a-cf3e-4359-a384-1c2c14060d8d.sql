
ALTER TABLE public.yarn_distributions
  ADD COLUMN IF NOT EXISTS yarn_receipt_id uuid REFERENCES public.yarn_receipts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS product_type text,
  ADD COLUMN IF NOT EXISTS expected_quantity integer,
  ADD COLUMN IF NOT EXISTS expected_completion_date date,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'assigned',
  ADD COLUMN IF NOT EXISTS remarks text,
  ADD COLUMN IF NOT EXISTS work_order_id uuid REFERENCES public.work_orders(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS yarn_distributions_yarn_receipt_id_idx ON public.yarn_distributions(yarn_receipt_id);
CREATE INDEX IF NOT EXISTS yarn_distributions_work_order_id_idx ON public.yarn_distributions(work_order_id);

-- Auto-create a work order for each distribution and link it back
CREATE OR REPLACE FUNCTION public.create_work_order_for_distribution()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_order_no text;
  new_wo_id uuid;
BEGIN
  IF NEW.work_order_id IS NOT NULL THEN
    RETURN NEW;
  END IF;

  new_order_no := 'WO-' || to_char(now(), 'YYYYMMDD') || '-' || lpad((floor(random() * 10000))::text, 4, '0');

  INSERT INTO public.work_orders (order_no, product, quantity, weaver_id, delivery_date, status, created_by)
  VALUES (
    new_order_no,
    COALESCE(NEW.product_type, NEW.yarn_type),
    COALESCE(NEW.expected_quantity, 1),
    NEW.weaver_id,
    NEW.expected_completion_date,
    'pending',
    NEW.created_by
  )
  RETURNING id INTO new_wo_id;

  NEW.work_order_id := new_wo_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_yarn_distributions_create_wo ON public.yarn_distributions;
CREATE TRIGGER trg_yarn_distributions_create_wo
BEFORE INSERT ON public.yarn_distributions
FOR EACH ROW
EXECUTE FUNCTION public.create_work_order_for_distribution();
