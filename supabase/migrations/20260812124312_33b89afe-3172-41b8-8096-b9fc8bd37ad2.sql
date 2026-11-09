ALTER TABLE public.weavers ADD COLUMN IF NOT EXISTS village text;
ALTER TABLE public.weavers ADD COLUMN IF NOT EXISTS district text;

CREATE TABLE IF NOT EXISTS public.production_photos (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  work_order_id uuid NOT NULL REFERENCES public.work_orders(id) ON DELETE CASCADE,
  weaver_id uuid REFERENCES public.weavers(id) ON DELETE SET NULL,
  stage text NOT NULL,
  storage_path text NOT NULL,
  caption text,
  taken_on date NOT NULL DEFAULT current_date,
  uploaded_by uuid REFERENCES auth.users(id),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.production_photos TO authenticated;
GRANT ALL ON public.production_photos TO service_role;

ALTER TABLE public.production_photos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "photos_staff_all" ON public.production_photos FOR ALL TO authenticated
  USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));

CREATE POLICY "photos_weaver_select_own" ON public.production_photos FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.weavers w WHERE w.id = production_photos.weaver_id AND w.user_id = auth.uid()));

CREATE POLICY "photos_weaver_insert_own" ON public.production_photos FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.weavers w WHERE w.id = production_photos.weaver_id AND w.user_id = auth.uid()));

CREATE TRIGGER trg_production_photos_updated BEFORE UPDATE ON public.production_photos
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_production_photos_wo ON public.production_photos(work_order_id);

CREATE POLICY "prodphotos_staff_all" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'production-photos' AND private.is_staff(auth.uid()))
  WITH CHECK (bucket_id = 'production-photos' AND private.is_staff(auth.uid()));

CREATE POLICY "prodphotos_own_folder_select" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'production-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "prodphotos_own_folder_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'production-photos' AND (storage.foldername(name))[1] = auth.uid()::text);