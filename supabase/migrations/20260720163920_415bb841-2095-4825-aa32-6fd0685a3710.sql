REVOKE ALL ON FUNCTION public.seed_production_stages() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.seed_production_stages() TO service_role;