-- Clinic Space core schema: profiles, cases, sessions, saved cases.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  email text,
  level text check (level in ('licence', 'master', 'intern', 'practitioner')),
  role text not null default 'trainee' check (role in ('trainee', 'admin')),
  lang text not null default 'ar' check (lang in ('ar', 'fr', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cases (
  id text primary key,
  category text not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  title text not null,
  data jsonb not null,               -- patient, vignette, answers, symptoms, options, rationale, persona
  is_published boolean not null default true,
  is_ai_generated boolean not null default false,
  created_by uuid references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index cases_category_idx on public.cases(category);
create index cases_created_by_idx on public.cases(created_by);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  case_id text not null references public.cases(id) on delete cascade,
  kind text not null check (kind in ('interview', 'diagnosis')),
  transcript jsonb not null default '[]',
  answers jsonb not null default '{}',
  score int check (score between 0 and 100),
  feedback jsonb not null default '{}',
  duration_s int not null default 0 check (duration_s >= 0),
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create index sessions_user_idx on public.sessions(user_id, created_at desc);
create index sessions_case_idx on public.sessions(case_id);

create table public.saved_cases (
  user_id uuid not null references public.profiles(id) on delete cascade,
  case_id text not null references public.cases(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, case_id)
);
create index saved_cases_case_idx on public.saved_cases(case_id);

-- Helpers ---------------------------------------------------------------
-- SQL console / service role sessions have no JWT: treat them as trusted.
create or replace function public.is_trusted() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.role(), '') in ('', 'service_role')
      or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin');
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin');
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), new.email)
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Users cannot promote themselves.
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.role is distinct from old.role and not public.is_trusted() then
    new.role := old.role;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile();

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.guard_profile() from public, anon, authenticated;

-- RLS ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.cases enable row level security;
alter table public.sessions enable row level security;
alter table public.saved_cases enable row level security;

create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy cases_select on public.cases for select to anon, authenticated
  using (is_published or created_by = (select auth.uid()) or (select public.is_admin()));
create policy cases_insert on public.cases for insert to authenticated
  with check (created_by = (select auth.uid()) and is_ai_generated and not is_published);
create policy cases_admin on public.cases for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy cases_delete on public.cases for delete to authenticated
  using (created_by = (select auth.uid()) or (select public.is_admin()));

create policy sessions_all on public.sessions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy saved_all on public.saved_cases for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
