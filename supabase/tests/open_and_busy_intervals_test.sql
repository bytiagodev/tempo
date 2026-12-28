begin;

select plan(35);

truncate
  public.physiotherapists,
  public.appointments,
  public.patients,
  public.services,
  public.working_hours,
  public.time_off;

insert into public.physiotherapists (id, full_name)
values ('00000000-0000-0000-0000-000000000701', 'Fisioterapeuta de Teste');

insert into public.services (id, name, duration_minutes, price_cents)
values ('00000000-0000-0000-0000-000000000201', 'Sessão de teste', 45, 3500);

insert into public.patients (id, full_name, phone)
values ('00000000-0000-0000-0000-000000000501', 'Ana Teste', '912000001');

insert into public.appointments
  (physiotherapist_id, patient_id, service_id, starts_at, ends_at, status, source)
select
  '00000000-0000-0000-0000-000000000701',
  '00000000-0000-0000-0000-000000000501',
  '00000000-0000-0000-0000-000000000201',
  appointment.starts_at,
  appointment.ends_at,
  appointment.status::public.appointment_status,
  'online'
from (
  values
    ('2030-05-06 09:00+00'::timestamptz, '2030-05-06 10:00+00'::timestamptz, 'confirmada'),
    ('2030-05-06 10:00+00', '2030-05-06 10:45+00', 'confirmada'),
    ('2030-05-06 11:00+00', '2030-05-06 11:45+00', 'cancelada'),
    ('2030-05-06 12:00+00', '2030-05-06 12:45+00', 'concluida'),
    ('2030-05-06 14:00+00', '2030-05-06 14:45+00', 'confirmada')
) as appointment (starts_at, ends_at, status);

insert into public.time_off (starts_at, ends_at, reason)
values ('2030-05-06 13:00+00', '2030-05-06 14:00+00', 'Formação');

insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
select '00000000-0000-0000-0000-000000000701'::uuid, weekday, '09:00'::time, '13:00'::time
from generate_series(1, 6) as weekday
union all
select '00000000-0000-0000-0000-000000000701'::uuid, weekday, '14:30'::time, '19:30'::time
from generate_series(1, 5) as weekday;

select hasnt_function('public', 'open_intervals', 'the interval function of the old site is gone');
select hasnt_function('public', 'busy_intervals', 'the interval function of the old site is gone');
select hasnt_function('public', 'book_appointment', 'the booking function of the old site is gone');
select hasnt_function(
  'public', 'first_active_physiotherapist_id', 'the helper of the old site is gone'
);

create temporary view executable_functions_by_role as
  select grantee.role_name, functions.proname::text collate "default" as function_name
  from (values ('anon'), ('authenticated')) as grantee (role_name)
  cross join pg_proc as functions
  where functions.pronamespace = 'public'::regnamespace
    and not exists (
      select 1
      from pg_depend
      where pg_depend.classid = 'pg_proc'::regclass
        and pg_depend.objid = functions.oid
        and pg_depend.deptype = 'e'
    )
    and has_function_privilege(grantee.role_name, functions.oid, 'EXECUTE');

select results_eq(
  $$
    select function_name
    from executable_functions_by_role
    where role_name = 'anon'
    order by 1
  $$,
  $$
    values
      ('book_with_physiotherapist'),
      ('clinic_opening_hours'),
      ('physiotherapist_busy_intervals'),
      ('physiotherapist_open_intervals')
  $$,
  'anon executes no function in public but the two interval functions, the one that books and the one that reads the opening hours'
);
select results_eq(
  $$
    select function_name
    from executable_functions_by_role
    where role_name = 'authenticated'
    order by 1
  $$,
  $$
    values
      ('add_time_off'),
      ('book_from_desk'),
      ('book_with_physiotherapist'),
      ('change_appointment_status'),
      ('clinic_opening_hours'),
      ('create_patient'),
      ('current_staff_role'),
      ('list_patients'),
      ('move_appointment'),
      ('normalize_patient_name'),
      ('patient_matches_search'),
      ('patient_search_phone_part'),
      ('physiotherapist_busy_intervals'),
      ('physiotherapist_open_intervals'),
      ('remove_time_off'),
      ('save_service'),
      ('save_working_hours'),
      ('search_patients'),
      ('update_patient')
  $$,
  'signed-in users execute the functions anon has, the two their policies need, the four of the agenda, the three of the patient list, the two that save a patient, the one that saves a service, the one that saves working hours and the two of time off'
);

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select throws_ok(
  $$ select id from public.appointments $$,
  '42501',
  'permission denied for table appointments',
  'anon still cannot read appointments'
);
select throws_ok(
  $$ select id from public.time_off $$,
  '42501',
  'permission denied for table time_off',
  'anon still cannot read time off'
);
select throws_ok(
  $$ select id from public.working_hours $$,
  '42501',
  'permission denied for table working_hours',
  'anon still cannot read working hours'
);

select results_eq(
  $$ select starts_at, ends_at from public.physiotherapist_busy_intervals('2030-05-06 10:00+00', '2030-05-06 14:00+00') $$,
  $$
    values
      ('2030-05-06 10:00+00'::timestamptz, '2030-05-06 10:45+00'::timestamptz),
      ('2030-05-06 12:00+00', '2030-05-06 12:45+00'),
      ('2030-05-06 13:00+00', '2030-05-06 14:00+00')
  $$,
  'anon gets confirmed and done appointments and time off, without the cancelled one or those touching the edges'
);
select results_eq(
  $$ select starts_at, ends_at from public.physiotherapist_busy_intervals('2030-05-06 10:30+00', '2030-05-06 12:30+00') $$,
  $$
    values
      ('2030-05-06 10:00+00'::timestamptz, '2030-05-06 10:45+00'::timestamptz),
      ('2030-05-06 12:00+00', '2030-05-06 12:45+00')
  $$,
  'appointments straddling either edge are returned unclipped'
);
select results_eq(
  $$ select starts_at, ends_at from public.physiotherapist_busy_intervals('2030-05-06 13:30+00', '2030-05-06 13:45+00') $$,
  $$ values ('2030-05-06 13:00+00'::timestamptz, '2030-05-06 14:00+00'::timestamptz) $$,
  'time off covering the whole range is returned unclipped'
);
select is_empty(
  $$ select starts_at from public.physiotherapist_busy_intervals('2030-05-06 11:00+00', '2030-05-06 11:45+00') $$,
  'a cancelled appointment leaves its time free'
);
select is_empty(
  $$ select starts_at from public.physiotherapist_busy_intervals('2030-05-06 10:45+00', '2030-05-06 12:00+00') $$,
  'a range between busy intervals is empty'
);
select is(
  (select count(*)::int from public.physiotherapist_busy_intervals('2030-04-01 00:00+00', '2030-06-02 00:00+00')),
  5,
  'a range of exactly 62 days is accepted'
);

select results_eq(
  $$ select starts_at, ends_at from public.physiotherapist_open_intervals('2026-03-28', '2026-03-28') $$,
  $$ values ('2026-03-28 09:00+00'::timestamptz, '2026-03-28 13:00+00'::timestamptz) $$,
  'Saturday 28 March 2026, before the change to summer time: 09:00 Lisbon is 09:00 UTC'
);
select is_empty(
  $$ select starts_at from public.physiotherapist_open_intervals('2026-03-29', '2026-03-29') $$,
  'a Sunday with no working hours gives no interval'
);
select results_eq(
  $$ select starts_at, ends_at from public.physiotherapist_open_intervals('2026-03-30', '2026-03-30') $$,
  $$
    values
      ('2026-03-30 08:00+00'::timestamptz, '2026-03-30 12:00+00'::timestamptz),
      ('2026-03-30 13:30+00', '2026-03-30 18:30+00')
  $$,
  'Monday 30 March 2026, summer time: 09:00 Lisbon is 08:00 UTC, lunch break kept'
);
select results_eq(
  $$ select starts_at, ends_at from public.physiotherapist_open_intervals('2026-10-24', '2026-10-24') $$,
  $$ values ('2026-10-24 08:00+00'::timestamptz, '2026-10-24 12:00+00'::timestamptz) $$,
  'Saturday 24 October 2026, still summer time: 09:00 Lisbon is 08:00 UTC'
);
select results_eq(
  $$ select starts_at, ends_at from public.physiotherapist_open_intervals('2026-10-26', '2026-10-26') $$,
  $$
    values
      ('2026-10-26 09:00+00'::timestamptz, '2026-10-26 13:00+00'::timestamptz),
      ('2026-10-26 14:30+00', '2026-10-26 19:30+00')
  $$,
  'Monday 26 October 2026, winter time: 09:00 Lisbon is 09:00 UTC'
);
select results_eq(
  $$ select starts_at, ends_at from public.physiotherapist_open_intervals('2026-03-27', '2026-03-30') $$,
  $$
    values
      ('2026-03-27 09:00+00'::timestamptz, '2026-03-27 13:00+00'::timestamptz),
      ('2026-03-27 14:30+00', '2026-03-27 19:30+00'),
      ('2026-03-28 09:00+00', '2026-03-28 13:00+00'),
      ('2026-03-30 08:00+00', '2026-03-30 12:00+00'),
      ('2026-03-30 13:30+00', '2026-03-30 18:30+00')
  $$,
  'a range of days gives every interval in order, across the change of clocks'
);
select is(
  (select count(*)::int from public.physiotherapist_open_intervals('2030-01-01', '2030-03-03')),
  97,
  'a range of exactly 62 days is accepted'
);

select throws_ok(
  $$ select * from public.physiotherapist_open_intervals(null, '2026-03-30') $$,
  '22023',
  'first_day and last_day are required',
  'physiotherapist_open_intervals refuses a missing first day'
);
select throws_ok(
  $$ select * from public.physiotherapist_open_intervals('2026-03-30', null) $$,
  '22023',
  'first_day and last_day are required',
  'physiotherapist_open_intervals refuses a missing last day'
);
select throws_ok(
  $$ select * from public.physiotherapist_open_intervals('2026-03-30', '2026-03-29') $$,
  '22023',
  'last_day must not be before first_day',
  'physiotherapist_open_intervals refuses a last day before the first'
);
select throws_ok(
  $$ select * from public.physiotherapist_open_intervals('2030-01-01', '2030-03-04') $$,
  '22023',
  'the range must not be longer than 62 days',
  'physiotherapist_open_intervals refuses 63 days'
);
select throws_ok(
  $$ select * from public.physiotherapist_busy_intervals(null, '2030-05-06 14:00+00') $$,
  '22023',
  'range_start and range_end are required',
  'physiotherapist_busy_intervals refuses a missing start'
);
select throws_ok(
  $$ select * from public.physiotherapist_busy_intervals('2030-05-06 10:00+00', null) $$,
  '22023',
  'range_start and range_end are required',
  'physiotherapist_busy_intervals refuses a missing end'
);
select throws_ok(
  $$ select * from public.physiotherapist_busy_intervals('2030-05-06 10:00+00', '2030-05-06 10:00+00') $$,
  '22023',
  'range_end must be after range_start',
  'physiotherapist_busy_intervals refuses an empty range'
);
select throws_ok(
  $$ select * from public.physiotherapist_busy_intervals('2030-05-06 14:00+00', '2030-05-06 10:00+00') $$,
  '22023',
  'range_end must be after range_start',
  'physiotherapist_busy_intervals refuses an end before the start'
);
select throws_ok(
  $$ select * from public.physiotherapist_busy_intervals('2030-04-01 00:00+00', '2030-06-02 00:00:01+00') $$,
  '22023',
  'the range must not be longer than 62 days',
  'physiotherapist_busy_intervals refuses more than 62 days'
);

reset role;

insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
values ('00000000-0000-0000-0000-000000000701', 7, '10:00', '12:00');

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select results_eq(
  $$ select starts_at, ends_at from public.physiotherapist_open_intervals('2026-03-29', '2026-03-29') $$,
  $$ values ('2026-03-29 09:00+00'::timestamptz, '2026-03-29 11:00+00'::timestamptz) $$,
  'Sunday 29 March 2026, the clocks went forward at 01:00 UTC: 10:00 Lisbon is 09:00 UTC'
);
select results_eq(
  $$ select starts_at, ends_at from public.physiotherapist_open_intervals('2026-10-25', '2026-10-25') $$,
  $$ values ('2026-10-25 10:00+00'::timestamptz, '2026-10-25 12:00+00'::timestamptz) $$,
  'Sunday 25 October 2026, the clocks went back at 01:00 UTC: 10:00 Lisbon is 10:00 UTC'
);

reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000103", "role": "authenticated"}';

select is(
  (select count(*)::int from public.physiotherapist_busy_intervals('2030-05-06 00:00+00', '2030-05-07 00:00+00')),
  5,
  'a signed-in user executes physiotherapist_busy_intervals'
);
select is(
  (select count(*)::int from public.physiotherapist_open_intervals('2026-03-30', '2026-03-30')),
  2,
  'a signed-in user executes physiotherapist_open_intervals'
);

reset role;

select * from finish();

rollback;
