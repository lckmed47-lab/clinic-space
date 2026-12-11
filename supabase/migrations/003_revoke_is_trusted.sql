-- is_trusted() is only used inside definer triggers; is_admin() stays callable (used by RLS policies).
revoke execute on function public.is_trusted() from public, anon, authenticated;
