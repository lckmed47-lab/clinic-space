-- =====================================================================
--  006 · نقل Clinic Space إلى schema معزولة: clinic_space
--  المشروع المضيف الموحّد (qbhqtkxpqjdqctmqnmza) يستضيف عدة تطبيقات،
--  كل تطبيق في schema خاصة، وكل سياسة تتحقق من shared.app() = 'clinic_space'.
--  من الآن: كل migration جديدة لهذا التطبيق تكتب داخل clinic_space فقط.
-- =====================================================================
create schema if not exists clinic_space;
revoke all on schema clinic_space from public;
grant usage on schema clinic_space to anon, authenticated, service_role;

-- 1) الجداول (البيانات والقيود والفهارس تنتقل معها)
alter table if exists public.profiles    set schema clinic_space;
alter table if exists public.cases       set schema clinic_space;
alter table if exists public.sessions    set schema clinic_space;
alter table if exists public.saved_cases set schema clinic_space;

-- 2) الدوال
alter function public.is_admin()        set schema clinic_space;
alter function public.is_trusted()      set schema clinic_space;
alter function public.guard_profile()   set schema clinic_space;
alter function public.admin_stats()     set schema clinic_space;
alter function public.handle_new_user() set schema clinic_space;

create or replace function clinic_space.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select (select shared.app()) = 'clinic_space'
     and exists (select 1 from clinic_space.profiles p where p.id = (select auth.uid()) and p.role = 'admin');
$$;

create or replace function clinic_space.is_trusted()
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce(auth.role(), '') in ('', 'service_role') or clinic_space.is_admin();
$$;

create or replace function clinic_space.guard_profile()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.role is distinct from old.role and not clinic_space.is_trusted() then
    new.role := old.role;
  end if;
  new.updated_at := now();
  return new;
end $$;

create or replace function clinic_space.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into clinic_space.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), new.email)
  on conflict (id) do nothing;
  return new;
end $$;

create or replace function clinic_space.admin_stats()
returns json language plpgsql stable security definer set search_path = ''
as $$
declare r json;
begin
  if not clinic_space.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  select json_build_object(
    'trainees', (select count(*) from clinic_space.profiles where role = 'trainee'),
    'admins', (select count(*) from clinic_space.profiles where role = 'admin'),
    'sessions', (select count(*) from clinic_space.sessions),
    'sessions_7d', (select count(*) from clinic_space.sessions where created_at > now() - interval '7 days'),
    'avg_diagnosis', (select round(avg(score)) from clinic_space.sessions where kind = 'diagnosis'),
    'avg_interview', (select round(avg(score)) from clinic_space.sessions where kind = 'interview'),
    'by_level', (select coalesce(json_object_agg(coalesce(level, 'none'), n), '{}') from (select level, count(*) n from clinic_space.profiles group by level) x),
    'by_case', (select coalesce(json_agg(x order by x.n desc), '[]') from (select case_id, kind, count(*) n, round(avg(score)) avg from clinic_space.sessions group by case_id, kind) x)
  ) into r;
  return r;
end $$;

revoke all on all functions in schema clinic_space from public, anon, authenticated;
grant execute on function clinic_space.is_admin(), clinic_space.admin_stats() to authenticated;

-- 3) إنشاء الملف الشخصي فقط لمستخدمي هذا التطبيق
drop trigger if exists on_auth_user_created on auth.users;
drop trigger if exists clinic_space_on_user_created on auth.users;
create trigger clinic_space_on_user_created after insert on auth.users
  for each row when (new.raw_app_meta_data ->> 'app' = 'clinic_space')
  execute function clinic_space.handle_new_user();

-- 4) السياسات: كل شيء مشروط بأن المستخدم من clinic_space
drop policy if exists cases_select on clinic_space.cases;
drop policy if exists cases_insert on clinic_space.cases;
drop policy if exists cases_admin  on clinic_space.cases;
drop policy if exists cases_delete on clinic_space.cases;
create policy cases_select on clinic_space.cases for select to anon, authenticated
  using (is_published or ((select shared.app()) = 'clinic_space'
         and (created_by = (select auth.uid()) or (select clinic_space.is_admin()))));
create policy cases_insert on clinic_space.cases for insert to authenticated
  with check ((select shared.app()) = 'clinic_space' and created_by = (select auth.uid())
              and is_ai_generated and not is_published);
create policy cases_admin on clinic_space.cases for update to authenticated
  using ((select clinic_space.is_admin())) with check ((select clinic_space.is_admin()));
create policy cases_delete on clinic_space.cases for delete to authenticated
  using ((select shared.app()) = 'clinic_space'
         and (created_by = (select auth.uid()) or (select clinic_space.is_admin())));

drop policy if exists profiles_select on clinic_space.profiles;
drop policy if exists profiles_update on clinic_space.profiles;
create policy profiles_select on clinic_space.profiles for select to authenticated
  using ((select shared.app()) = 'clinic_space' and (id = (select auth.uid()) or (select clinic_space.is_admin())));
create policy profiles_update on clinic_space.profiles for update to authenticated
  using ((select shared.app()) = 'clinic_space' and (id = (select auth.uid()) or (select clinic_space.is_admin())))
  with check ((select shared.app()) = 'clinic_space' and (id = (select auth.uid()) or (select clinic_space.is_admin())));

drop policy if exists sessions_all on clinic_space.sessions;
drop policy if exists sessions_admin_select on clinic_space.sessions;
create policy sessions_all on clinic_space.sessions for all to authenticated
  using ((select shared.app()) = 'clinic_space' and user_id = (select auth.uid()))
  with check ((select shared.app()) = 'clinic_space' and user_id = (select auth.uid()));
create policy sessions_admin_select on clinic_space.sessions for select to authenticated
  using ((select clinic_space.is_admin()));

drop policy if exists saved_all on clinic_space.saved_cases;
create policy saved_all on clinic_space.saved_cases for all to authenticated
  using ((select shared.app()) = 'clinic_space' and user_id = (select auth.uid()))
  with check ((select shared.app()) = 'clinic_space' and user_id = (select auth.uid()));

-- 5) الصلاحيات: لا شيء افتراضياً، ثم ما يحتاجه التطبيق فقط
revoke all on all tables in schema clinic_space from anon, authenticated;
grant select on clinic_space.cases to anon;
grant select, insert, update, delete on all tables in schema clinic_space to authenticated;
grant all on all tables in schema clinic_space to service_role;
grant all on all sequences in schema clinic_space to service_role;
