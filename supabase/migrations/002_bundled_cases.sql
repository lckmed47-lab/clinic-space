-- Built-in training cases ship inside the app (src/data/cases.js); the cases table only
-- holds AI-generated / custom cases. Sessions and saved cases may point at either.
alter table public.sessions drop constraint sessions_case_id_fkey;
alter table public.saved_cases drop constraint saved_cases_case_id_fkey;
alter table public.sessions add constraint sessions_case_id_len check (char_length(case_id) between 1 and 80);
alter table public.saved_cases add constraint saved_cases_case_id_len check (char_length(case_id) between 1 and 80);
