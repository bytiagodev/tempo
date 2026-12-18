create function public.refuse_demo_account_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'demo_account_is_protected';
end
$$;

revoke execute on function public.refuse_demo_account_change() from public, anon, authenticated;

-- An email change is stored in email_change until it is confirmed, so it is refused there too.
-- Auth copies raw_user_meta_data into every access token, so an oversized value would lock out
-- everyone who shares the account. Auth itself only writes email_verified, when it creates one.
create trigger protect_demo_accounts
  before update on auth.users
  for each row
  when (
    old.email in ('joana.demo@example.com', 'rececao.demo@example.com')
    and (
      new.email is distinct from old.email
      or new.encrypted_password is distinct from old.encrypted_password
      or (
        new.email_change is distinct from old.email_change
        and coalesce(new.email_change, '') <> ''
      )
      or (
        new.raw_user_meta_data is distinct from old.raw_user_meta_data
        and coalesce(new.raw_user_meta_data, '{}') not in ('{}', '{"email_verified": true}')
      )
    )
  )
  execute function public.refuse_demo_account_change();
