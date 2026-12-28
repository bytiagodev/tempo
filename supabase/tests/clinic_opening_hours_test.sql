begin;

select plan(12);

truncate
  public.physiotherapists,
  public.appointments,
  public.patients,
  public.services,
  public.working_hours,
  public.time_off;

select is(
  pg_get_function_result('public.clinic_opening_hours()'::regprocedure),
  'TABLE(weekday smallint, starts_at time without time zone, ends_at time without time zone)',
  'the answer holds a weekday and two times, no name, id or count'
);
select ok(
  (
    select prosecdef and provolatile = 's' and array_to_string(proconfig, ',') = 'search_path=""'
    from pg_proc
    where oid = 'public.clinic_opening_hours()'::regprocedure
  ),
  'the function is stable, runs as its owner and has an empty search path'
);
select is_empty(
  $$
    select 1
    from pg_proc
    cross join aclexplode(proacl) as privilege
    where pg_proc.oid = 'public.clinic_opening_hours()'::regprocedure
      and privilege.grantee = 0
  $$,
  'public holds no privilege on the function'
);
select ok(
  has_function_privilege('anon', 'public.clinic_opening_hours()', 'execute'),
  'visitors may read the opening hours'
);
select ok(
  has_function_privilege('authenticated', 'public.clinic_opening_hours()', 'execute'),
  'signed-in users may read the opening hours'
);

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select is_empty(
  $$ select * from public.clinic_opening_hours() $$,
  'a clinic without hours has no rows'
);

reset role;

insert into public.physiotherapists (id, full_name, active)
values
  ('00000000-0000-0000-0000-000000000701', 'Primeira de Teste', true),
  ('00000000-0000-0000-0000-000000000702', 'Segundo de Teste', true),
  ('00000000-0000-0000-0000-000000000703', 'Antiga de Teste', false);

insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
select
  ('00000000-0000-0000-0000-000000000' || period.physiotherapist)::uuid,
  period.weekday,
  period.starts_at::time,
  period.ends_at::time
from (
  values
    ('701', 1, '09:00', '13:00'),
    ('702', 1, '12:00', '15:00'),
    ('701', 1, '17:00', '18:00'),
    ('701', 2, '09:00', '13:00'),
    ('702', 2, '13:00', '14:00'),
    ('701', 3, '09:00', '17:00'),
    ('702', 3, '10:00', '11:00'),
    ('702', 3, '16:00', '18:00'),
    ('701', 4, '09:00', '12:00'),
    ('702', 4, '09:00', '12:00'),
    ('703', 5, '09:00', '13:00'),
    ('701', 6, '09:00', '13:00'),
    ('703', 6, '13:00', '19:00'),
    ('702', 7, '08:00', '10:00'),
    ('701', 7, '10:15', '12:00')
) as period (physiotherapist, weekday, starts_at, ends_at);

create temporary view expected_opening_hours as
  select
    expected.weekday::smallint as weekday,
    expected.starts_at::time as starts_at,
    expected.ends_at::time as ends_at
  from (
    values
      (1, '09:00', '15:00'),
      (1, '17:00', '18:00'),
      (2, '09:00', '14:00'),
      (3, '09:00', '18:00'),
      (4, '09:00', '12:00'),
      (6, '09:00', '13:00'),
      (7, '08:00', '10:00'),
      (7, '10:15', '12:00')
  ) as expected (weekday, starts_at, ends_at);

grant select on expected_opening_hours to anon;

set local role anon;

select results_eq(
  $$ select * from public.clinic_opening_hours() $$,
  $$ select * from expected_opening_hours order by weekday, starts_at $$,
  'periods that overlap, touch or hold one another are joined, and an inactive one is ignored'
);
select throws_ok(
  $$ select id from public.working_hours $$,
  '42501',
  'permission denied for table working_hours',
  'visitors still cannot read working hours'
);

reset role;

insert into public.time_off (starts_at, ends_at, reason, physiotherapist_id)
values
  ('2020-01-01 00:00+00', '2099-01-01 00:00+00', 'Outro', null),
  ('2020-01-01 00:00+00', '2099-01-01 00:00+00', 'Férias', '00000000-0000-0000-0000-000000000701');

set local role anon;

select results_eq(
  $$ select * from public.clinic_opening_hours() $$,
  $$ select * from expected_opening_hours order by weekday, starts_at $$,
  'absences and closures change nothing'
);

reset role;

update public.physiotherapists
set active = false
where id = '00000000-0000-0000-0000-000000000702';

set local role anon;

select results_eq(
  $$ select starts_at, ends_at from public.clinic_opening_hours() where weekday = 1 $$,
  $$ values ('09:00'::time, '13:00'::time), ('17:00'::time, '18:00'::time) $$,
  'hours leave with a physiotherapist who is no longer active'
);

reset role;

update public.physiotherapists set active = false;

set local role anon;

select is_empty(
  $$ select * from public.clinic_opening_hours() $$,
  'with nobody active the clinic has no hours'
);

reset role;

set local role authenticated;
set local request.jwt.claims = '{"role": "authenticated"}';

select lives_ok(
  $$ select * from public.clinic_opening_hours() $$,
  'a signed-in user can call it'
);

select * from finish();

rollback;
