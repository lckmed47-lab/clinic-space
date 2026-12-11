-- Admin panel: admins read every session and get platform stats in one call.
create policy sessions_admin_select on public.sessions for select to authenticated
  using ((select public.is_admin()));

create or replace function public.admin_stats() returns json
language plpgsql stable security definer set search_path = '' as $$
declare r json;
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  select json_build_object(
    'trainees', (select count(*) from public.profiles where role = 'trainee'),
    'admins', (select count(*) from public.profiles where role = 'admin'),
    'sessions', (select count(*) from public.sessions),
    'sessions_7d', (select count(*) from public.sessions where created_at > now() - interval '7 days'),
    'avg_diagnosis', (select round(avg(score)) from public.sessions where kind = 'diagnosis'),
    'avg_interview', (select round(avg(score)) from public.sessions where kind = 'interview'),
    'by_level', (select coalesce(json_object_agg(coalesce(level, 'none'), n), '{}') from (select level, count(*) n from public.profiles group by level) x),
    'by_case', (select coalesce(json_agg(x order by x.n desc), '[]') from (select case_id, kind, count(*) n, round(avg(score)) avg from public.sessions group by case_id, kind) x)
  ) into r;
  return r;
end $$;
revoke execute on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;

-- Admins can promote / demote other users (guard_profile already allows trusted callers).
drop policy profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));
