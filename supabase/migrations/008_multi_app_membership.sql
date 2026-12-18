-- =====================================================================
--  008 · عضوية متعددة التطبيقات: shared.app() = 'x'  ←  shared.in_app('x')
--  (حساب واحد قد يكون عضواً في أكثر من تطبيق إذا استعمل البريد نفسه)
--  ملاحظة: الـ hub يضيف أيضاً سياسة RESTRICTIVE باسم app_isolation على كل جدول.
-- =====================================================================
create or replace function clinic_space.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select (select shared.in_app('clinic_space'))
     and exists (select 1 from clinic_space.profiles p where p.id = (select auth.uid()) and p.role = 'admin');
$$;


-- السياسات
drop policy if exists cases_select on clinic_space.cases;
drop policy if exists cases_insert on clinic_space.cases;
drop policy if exists cases_admin  on clinic_space.cases;
drop policy if exists cases_delete on clinic_space.cases;
create policy cases_select on clinic_space.cases for select to anon, authenticated
  using (is_published or ((select shared.in_app('clinic_space'))
         and (created_by = (select auth.uid()) or (select clinic_space.is_admin()))));
create policy cases_insert on clinic_space.cases for insert to authenticated
  with check ((select shared.in_app('clinic_space')) and created_by = (select auth.uid())
              and is_ai_generated and not is_published);
create policy cases_admin on clinic_space.cases for update to authenticated
  using ((select clinic_space.is_admin())) with check ((select clinic_space.is_admin()));
create policy cases_delete on clinic_space.cases for delete to authenticated
  using ((select shared.in_app('clinic_space'))
         and (created_by = (select auth.uid()) or (select clinic_space.is_admin())));

drop policy if exists profiles_select on clinic_space.profiles;
drop policy if exists profiles_update on clinic_space.profiles;
create policy profiles_select on clinic_space.profiles for select to authenticated
  using ((select shared.in_app('clinic_space')) and (id = (select auth.uid()) or (select clinic_space.is_admin())));
create policy profiles_update on clinic_space.profiles for update to authenticated
  using ((select shared.in_app('clinic_space')) and (id = (select auth.uid()) or (select clinic_space.is_admin())))
  with check ((select shared.in_app('clinic_space')) and (id = (select auth.uid()) or (select clinic_space.is_admin())));

drop policy if exists sessions_all on clinic_space.sessions;
drop policy if exists sessions_admin_select on clinic_space.sessions;
create policy sessions_all on clinic_space.sessions for all to authenticated
  using ((select shared.in_app('clinic_space')) and user_id = (select auth.uid()))
  with check ((select shared.in_app('clinic_space')) and user_id = (select auth.uid()));
create policy sessions_admin_select on clinic_space.sessions for select to authenticated
  using ((select clinic_space.is_admin()));

drop policy if exists saved_all on clinic_space.saved_cases;
create policy saved_all on clinic_space.saved_cases for all to authenticated
  using ((select shared.in_app('clinic_space')) and user_id = (select auth.uid()))
  with check ((select shared.in_app('clinic_space')) and user_id = (select auth.uid()));

