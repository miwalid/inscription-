begin;
create table if not exists public.organizer_signup_rate_limit (
  id boolean primary key default true check (id),
  window_start timestamptz not null,
  attempts integer not null
);
alter table public.organizer_signup_rate_limit enable row level security;
revoke all on public.organizer_signup_rate_limit from public, anon, authenticated;
grant select, insert, update on public.organizer_signup_rate_limit to service_role;

create or replace function public.reserve_organizer_signup()
returns boolean
language sql
set search_path = ''
as $$
  with reserved as (
    insert into public.organizer_signup_rate_limit as quota (id, window_start, attempts)
    values (true, date_trunc('minute', now()), 1)
    on conflict (id) do update set
      window_start = excluded.window_start,
      attempts = case when quota.window_start < excluded.window_start then 1 else quota.attempts + 1 end
    where quota.window_start < excluded.window_start or quota.attempts < 10
    returning id
  )
  select exists(select 1 from reserved);
$$;
revoke all on function public.reserve_organizer_signup() from public, anon, authenticated;
grant execute on function public.reserve_organizer_signup() to service_role;
commit;
