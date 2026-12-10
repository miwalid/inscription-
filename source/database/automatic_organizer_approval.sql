begin;

create schema if not exists training_private;
revoke all on schema training_private from public, anon, authenticated;

create or replace function training_private.enable_new_organizer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.training_admins (user_id)
  values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke execute on function training_private.enable_new_organizer() from public, anon, authenticated;

create trigger enable_new_organizer
after insert on auth.users
for each row
when (new.raw_app_meta_data -> 'organizer_signup_email_unverified' = 'true'::jsonb)
execute function training_private.enable_new_organizer();

insert into public.training_admins (user_id)
select id
from auth.users
where raw_app_meta_data -> 'organizer_signup_email_unverified' = 'true'::jsonb
on conflict (user_id) do nothing;

commit;
