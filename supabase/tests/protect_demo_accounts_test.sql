begin;

select plan(28);

select is(
  (
    select count(*)::int
    from pg_proc
    where oid = 'public.refuse_demo_account_change()'::regprocedure
      and 'search_path=""' = any (proconfig)
  ),
  1,
  'the trigger function runs with an empty search_path'
);
select is_empty(
  $$
    select grantee.role_name
    from (values ('anon'), ('authenticated')) as grantee (role_name)
    where has_function_privilege(grantee.role_name, 'public.refuse_demo_account_change()', 'EXECUTE')
  $$,
  'no visitor can execute the trigger function'
);

select lives_ok(
  $$
    insert into auth.users (id, email, encrypted_password, email_change, raw_user_meta_data)
    values
      ('00000000-0000-0000-0000-000000000101', 'joana.demo@example.com', 'original hash', '', '{}'),
      ('00000000-0000-0000-0000-000000000102', 'rececao.demo@example.com', 'original hash', '', '{}'),
      ('00000000-0000-0000-0000-000000000103', 'outra.pessoa@example.com', 'original hash', '', '{}')
  $$,
  'the demo accounts can be created'
);
select lives_ok(
  $$
    update auth.users
    set email_confirmed_at = now(), raw_user_meta_data = '{"email_verified": true}'
  $$,
  'the demo accounts can be confirmed, which is how Auth finishes creating them'
);

select throws_ok(
  format('update auth.users set %s where email = %L', change.assignment, account.email),
  'P0001',
  'demo_account_is_protected',
  account.email || ' refuses ' || change.description
)
from (values ('joana.demo@example.com'), ('rececao.demo@example.com')) as account (email)
cross join (
  values
    ('a new password', $$encrypted_password = 'another hash'$$),
    ('losing its password', $$encrypted_password = null$$),
    ('a new email', $$email = 'intruso@example.com'$$),
    ('a request for a new email', $$email_change = 'intruso@example.com', email_change_token_new = 'token'$$),
    ('new user metadata', $$raw_user_meta_data = '{"email_verified": true, "note": "a"}'$$),
    ('an altered email_verified', $$raw_user_meta_data = '{"email_verified": "a"}'$$),
    ('a new password beside a sign-in', $$last_sign_in_at = now(), encrypted_password = 'another hash'$$)
) as change (description, assignment);

select results_eq(
  $$
    select email::text, encrypted_password::text, email_change::text, raw_user_meta_data
    from auth.users
    where email like '%.demo@example.com'
    order by 1
  $$,
  $$
    values
      ('joana.demo@example.com', 'original hash', '', '{"email_verified": true}'::jsonb),
      ('rececao.demo@example.com', 'original hash', '', '{"email_verified": true}')
  $$,
  'the demo accounts are as they were after every refusal'
);

select lives_ok(
  format('update auth.users set %s where email = %L', change.assignment, 'joana.demo@example.com'),
  'a demo account still allows ' || change.description
)
from (
  values
    ('a sign-in', $$last_sign_in_at = now(), updated_at = now()$$),
    ('saving the same values', $$email = email, encrypted_password = encrypted_password$$),
    ('a new recovery token', $$recovery_token = 'token', recovery_sent_at = now()$$),
    ('new app metadata', $$raw_app_meta_data = '{"provider": "email", "providers": ["email"]}'$$),
    ('clearing its user metadata', $$raw_user_meta_data = '{}'$$)
) as change (description, assignment);

select lives_ok(
  $$ delete from auth.users where email = 'joana.demo@example.com' $$,
  'a demo account can be deleted'
);
select lives_ok(
  $$
    insert into auth.users (id, email, encrypted_password, email_change)
    values (
      '00000000-0000-0000-0000-000000000104',
      'joana.demo@example.com',
      'another hash',
      'pendente@example.com'
    )
  $$,
  'a deleted demo account can be created again with another password'
);
select lives_ok(
  $$ update auth.users set email_change = '' where email = 'joana.demo@example.com' $$,
  'a demo account allows clearing an email change that was already pending'
);

select results_eq(
  $$
    update auth.users
    set
      email = 'novo.email@example.com',
      encrypted_password = 'another hash',
      email_change = 'outro.email@example.com',
      raw_user_meta_data = '{"note": "a"}'
    where email = 'outra.pessoa@example.com'
    returning email::text, encrypted_password::text, email_change::text, raw_user_meta_data
  $$,
  $$
    values (
      'novo.email@example.com',
      'another hash',
      'outro.email@example.com',
      '{"note": "a"}'::jsonb
    )
  $$,
  'another user can change their own password, email and metadata'
);

select * from finish();

rollback;
