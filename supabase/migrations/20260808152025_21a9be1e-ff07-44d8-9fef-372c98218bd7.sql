REVOKE ALL ON FUNCTION public.notify_yarn_receipt() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_yarn_distribution() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_work_order() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_production_stage() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_finished_product() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_payment() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_scheme_decision() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_due_tomorrow() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.notify_due_tomorrow() TO authenticated, service_role;
