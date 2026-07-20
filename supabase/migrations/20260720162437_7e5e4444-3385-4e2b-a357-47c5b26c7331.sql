
CREATE POLICY "Weavers view own scheme enrollments"
ON public.scheme_enrollments
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.weavers w
    WHERE w.id = scheme_enrollments.weaver_id AND w.user_id = auth.uid()
  )
);

CREATE POLICY "Weavers view yarn receipts distributed to them"
ON public.yarn_receipts
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.yarn_distributions d
    JOIN public.weavers w ON w.id = d.weaver_id
    WHERE d.yarn_receipt_id = yarn_receipts.id AND w.user_id = auth.uid()
  )
);
