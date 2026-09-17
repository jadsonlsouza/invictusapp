-- Auto-confirm all existing unconfirmed users
update auth.users
set email_confirmed_at = coalesce(email_confirmed_at, now())
where email_confirmed_at is null;

-- Trigger to ensure any newly inserted or updated users in auth.users are auto-confirmed
create or replace function public.auto_confirm_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email_confirmed_at is null then
    new.email_confirmed_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_auto_confirm on auth.users;
create trigger on_auth_user_auto_confirm
  before insert or update on auth.users
  for each row execute procedure public.auto_confirm_auth_user();

-- RPC function to allow confirming a user by email on demand
create or replace function public.auto_confirm_user_email(p_email text)
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_count integer;
begin
  update auth.users
  set email_confirmed_at = coalesce(email_confirmed_at, now())
  where lower(email) = lower(p_email);

  get diagnostics v_count = row_count;
  return v_count > 0;
end;
$$;

grant execute on function public.auto_confirm_user_email(text) to authenticated, anon, service_role;
