-- 007 · سياسة قراءة الحالات للزوار تستدعي is_admin(): تُرجع false دائماً للزائر.
grant execute on function clinic_space.is_admin() to anon;
