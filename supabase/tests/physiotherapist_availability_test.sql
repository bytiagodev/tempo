begin;

select plan(50);

truncate
  public.physiotherapists,
  public.appointments,
  public.patients,
  public.services,
  public.working_hours,
  public.time_off;

insert into public.physiotherapists (id, full_name, active, sort_order)
values
  ('00000000-0000-0000-0000-000000000701', 'Primeira Pessoa', true, 1),
  ('00000000-0000-0000-0000-000000000702', 'Segunda Pessoa', true, 2),
  ('00000000-0000-0000-0000-000000000703', 'Pessoa Inativa', false, 0);

insert into public.services (id, name, duration_minutes, price_cents)
values ('00000000-0000-0000-0000-000000000201', 'Sessão de teste', 45, 3500);

insert into public.patients (id, full_name, phone)
values ('00000000-0000-0000-0000-000000000501', 'Ana Teste', '912000001');

insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
values
  ('00000000-0000-0000-0000-000000000701', 1, '09:00', '13:00'),
  ('00000000-0000-0000-0000-000000000701', 2, '09:00', '13:00'),
  ('00000000-0000-0000-0000-000000000701', 7, '09:00', '13:00'),
  ('00000000-0000-0000-0000-000000000702', 1, '10:00', '18:00'),
  ('00000000-0000-0000-0000-000000000702', 2, '10:00', '18:00'),
  ('00000000-0000-0000-0000-000000000702', 7, '08:00', '12:00'),
  ('00000000-0000-0000-0000-000000000703', 1, '08:00', '20:00'),
  ('00000000-0000-0000-0000-000000000703', 7, '08:00', '20:00');

-- Monday 15 June 2026 is in summer time: Lisbon is one hour ahead of UTC.
insert into public.appointments
  (physiotherapist_id, patient_id, service_id, starts_at, ends_at, status, source)
select
  appointment.physiotherapist_id::uuid,
  '00000000-0000-0000-0000-000000000501',
  '00000000-0000-0000-0000-000000000201',
  appointment.starts_at,
  appointment.ends_at,
  appointment.status::public.appointment_status,
  'online'
from (
  values
    ('00000000-0000-0000-0000-000000000701', '2026-06-15 09:00+00'::timestamptz, '2026-06-15 09:45+00'::timestamptz, 'confirmada'),
    ('00000000-0000-0000-0000-000000000702', '2026-06-15 09:00+00', '2026-06-15 10:00+00', 'concluida'),
    ('00000000-0000-0000-0000-000000000702', '2026-06-15 11:00+00', '2026-06-15 11:45+00', 'cancelada'),
    ('00000000-0000-0000-0000-000000000703', '2026-06-15 12:00+00', '2026-06-15 12:45+00', 'confirmada')
) as appointment (physiotherapist_id, starts_at, ends_at, status);

insert into public.time_off (physiotherapist_id, starts_at, ends_at, reason)
values
  ('00000000-0000-0000-0000-000000000701', '2026-06-15 10:00+00', '2026-06-15 11:00+00', 'Formação'),
  ('00000000-0000-0000-0000-000000000703', '2026-06-15 13:00+00', '2026-06-15 14:00+00', 'Consulta'),
  (null, '2026-06-15 23:00+00', '2026-06-16 23:00+00', 'Feriado');

select is_definer(
  'public',
  'physiotherapist_open_intervals',
  array['date', 'date'],
  'physiotherapist_open_intervals is security definer'
);
select is_definer(
  'public',
  'physiotherapist_busy_intervals',
  array['timestamp with time zone', 'timestamp with time zone'],
  'physiotherapist_busy_intervals is security definer'
);
select is(
  (
    select count(*)::int
    from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname in (
        'physiotherapist_open_intervals',
        'physiotherapist_busy_intervals',
        'first_active_physiotherapist_id'
      )
      and provolatile = 's'
      and 'search_path=""' = any (proconfig)
  ),
  3,
  'the availability functions are stable and run with an empty search_path'
);
select is(
  pg_get_function_arguments(functions.signature::regprocedure),
  functions.expected_arguments,
  functions.signature || ' has the argument names the website uses'
)
from (
  values
    ('public.physiotherapist_open_intervals(date,date)', 'first_day date, last_day date'),
    (
      'public.physiotherapist_busy_intervals(timestamptz,timestamptz)',
      'range_start timestamp with time zone, range_end timestamp with time zone'
    ),
    ('public.open_intervals(date,date)', 'first_day date, last_day date'),
    (
      'public.busy_intervals(timestamptz,timestamptz)',
      'range_start timestamp with time zone, range_end timestamp with time zone'
    )
) as functions (signature, expected_arguments);
select is(
  pg_get_function_result(functions.signature::regprocedure),
  'TABLE(physiotherapist_id uuid, starts_at timestamp with time zone, ends_at timestamp with time zone)',
  functions.signature || ' returns only the physiotherapist and the times'
)
from (
  values
    ('public.physiotherapist_open_intervals(date,date)'),
    ('public.physiotherapist_busy_intervals(timestamptz,timestamptz)')
) as functions (signature);

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select results_eq(
  $$ select * from public.physiotherapist_open_intervals('2026-06-15', '2026-06-15') $$,
  $$
    values
      ('00000000-0000-0000-0000-000000000701'::uuid, '2026-06-15 08:00+00'::timestamptz, '2026-06-15 12:00+00'::timestamptz),
      ('00000000-0000-0000-0000-000000000702', '2026-06-15 09:00+00', '2026-06-15 17:00+00')
  $$,
  'each active physiotherapist has their own hours and the inactive one has none'
);
select results_eq(
  $$ select * from public.physiotherapist_open_intervals('2026-03-29', '2026-03-29') $$,
  $$
    values
      ('00000000-0000-0000-0000-000000000702'::uuid, '2026-03-29 07:00+00'::timestamptz, '2026-03-29 11:00+00'::timestamptz),
      ('00000000-0000-0000-0000-000000000701', '2026-03-29 08:00+00', '2026-03-29 12:00+00')
  $$,
  '29 March 2026, the clocks went forward: Lisbon hours are one hour earlier in UTC'
);
select results_eq(
  $$ select * from public.physiotherapist_open_intervals('2026-10-25', '2026-10-25') $$,
  $$
    values
      ('00000000-0000-0000-0000-000000000702'::uuid, '2026-10-25 08:00+00'::timestamptz, '2026-10-25 12:00+00'::timestamptz),
      ('00000000-0000-0000-0000-000000000701', '2026-10-25 09:00+00', '2026-10-25 13:00+00')
  $$,
  '25 October 2026, the clocks went back: Lisbon hours are the same in UTC'
);
select results_eq(
  $$ select * from public.physiotherapist_busy_intervals('2026-06-15 00:00+00', '2026-06-16 00:00+00') $$,
  $$
    values
      ('00000000-0000-0000-0000-000000000701'::uuid, '2026-06-15 09:00+00'::timestamptz, '2026-06-15 09:45+00'::timestamptz),
      ('00000000-0000-0000-0000-000000000702', '2026-06-15 09:00+00', '2026-06-15 10:00+00'),
      ('00000000-0000-0000-0000-000000000701', '2026-06-15 10:00+00', '2026-06-15 11:00+00'),
      ('00000000-0000-0000-0000-000000000701', '2026-06-15 23:00+00', '2026-06-16 23:00+00'),
      ('00000000-0000-0000-0000-000000000702', '2026-06-15 23:00+00', '2026-06-16 23:00+00')
  $$,
  'appointments and absences belong to their physiotherapist, and a whole clinic absence to every active one'
);
select is_empty(
  $$ select * from public.physiotherapist_busy_intervals('2026-06-15 11:00+00', '2026-06-15 23:00+00') $$,
  'cancelled appointments, inactive physiotherapists and intervals touching the edges are left out'
);

select results_eq(
  $$ select * from public.open_intervals('2026-06-15', '2026-06-15') $$,
  $$ values ('2026-06-15 08:00+00'::timestamptz, '2026-06-15 12:00+00'::timestamptz) $$,
  'open_intervals gives only the hours of the first active physiotherapist'
);
select results_eq(
  $$ select * from public.busy_intervals('2026-06-15 00:00+00', '2026-06-16 00:00+00') $$,
  $$
    values
      ('2026-06-15 09:00+00'::timestamptz, '2026-06-15 09:45+00'::timestamptz),
      ('2026-06-15 10:00+00', '2026-06-15 11:00+00'),
      ('2026-06-15 23:00+00', '2026-06-16 23:00+00')
  $$,
  'busy_intervals gives only the first active physiotherapist and the whole clinic absences'
);

select lives_ok(
  $$ select * from public.physiotherapist_open_intervals('2030-01-01', '2030-03-03') $$,
  'physiotherapist_open_intervals accepts exactly 62 days'
);
select lives_ok(
  $$ select * from public.physiotherapist_busy_intervals('2030-04-01 00:00+00', '2030-06-02 00:00+00') $$,
  'physiotherapist_busy_intervals accepts exactly 62 days'
);
select throws_ok(invalid.query, '22023', invalid.message, invalid.query)
from (
  values
    ($$ select * from public.physiotherapist_open_intervals(null, '2026-03-30') $$, 'first_day and last_day are required'),
    ($$ select * from public.physiotherapist_open_intervals('2026-03-30', null) $$, 'first_day and last_day are required'),
    ($$ select * from public.physiotherapist_open_intervals('2026-03-30', '2026-03-29') $$, 'last_day must not be before first_day'),
    ($$ select * from public.physiotherapist_open_intervals('2030-01-01', '2030-03-04') $$, 'the range must not be longer than 62 days'),
    ($$ select * from public.physiotherapist_busy_intervals(null, '2030-05-06 14:00+00') $$, 'range_start and range_end are required'),
    ($$ select * from public.physiotherapist_busy_intervals('2030-05-06 10:00+00', null) $$, 'range_start and range_end are required'),
    ($$ select * from public.physiotherapist_busy_intervals('2030-05-06 10:00+00', '2030-05-06 10:00+00') $$, 'range_end must be after range_start'),
    ($$ select * from public.physiotherapist_busy_intervals('2030-04-01 00:00+00', '2030-06-02 00:00:01+00') $$, 'the range must not be longer than 62 days')
) as invalid (query, message);

reset role;

select is(
  public.is_bookable_start(
    candidate.physiotherapist_id::uuid,
    candidate.appointment_start::timestamptz,
    45,
    candidate.current_instant::timestamptz
  ),
  candidate.expected,
  candidate.description
)
from (
  values
    ('00000000-0000-0000-0000-000000000701', '2026-06-15 08:00+00', '2026-06-10 08:00+00', true, 'the first one opens at 09:00'),
    ('00000000-0000-0000-0000-000000000702', '2026-06-15 08:00+00', '2026-06-10 08:00+00', false, 'the second one is not in yet at 09:00'),
    ('00000000-0000-0000-0000-000000000702', '2026-06-15 15:00+00', '2026-06-10 08:00+00', true, 'the second one works in the afternoon'),
    ('00000000-0000-0000-0000-000000000701', '2026-06-15 15:00+00', '2026-06-10 08:00+00', false, 'the first one does not work in the afternoon'),
    ('00000000-0000-0000-0000-000000000701', '2026-06-15 09:00+00', '2026-06-10 08:00+00', false, 'a time with an appointment of the same person is refused'),
    ('00000000-0000-0000-0000-000000000701', '2026-06-15 10:00+00', '2026-06-10 08:00+00', false, 'a time in the absence of that person is refused'),
    ('00000000-0000-0000-0000-000000000702', '2026-06-15 10:00+00', '2026-06-10 08:00+00', true, 'the absence of one person leaves the other free'),
    ('00000000-0000-0000-0000-000000000701', '2026-06-16 09:00+00', '2026-06-10 08:00+00', false, 'a whole clinic absence closes the first one'),
    ('00000000-0000-0000-0000-000000000702', '2026-06-16 09:00+00', '2026-06-10 08:00+00', false, 'a whole clinic absence closes the second one'),
    ('00000000-0000-0000-0000-000000000703', '2026-06-15 08:00+00', '2026-06-10 08:00+00', false, 'an inactive physiotherapist cannot be booked'),
    ('00000000-0000-0000-0000-000000000799', '2026-06-15 08:00+00', '2026-06-10 08:00+00', false, 'an unknown physiotherapist cannot be booked'),
    (null, '2026-06-15 08:00+00', '2026-06-10 08:00+00', false, 'a missing physiotherapist cannot be booked'),
    ('00000000-0000-0000-0000-000000000702', '2026-03-29 07:00+00', '2026-03-20 12:00+00', true, '29 March 2026: 08:00 Lisbon is 07:00 UTC for the second one'),
    ('00000000-0000-0000-0000-000000000701', '2026-03-29 07:00+00', '2026-03-20 12:00+00', false, '29 March 2026: the first one is not in yet at 07:00 UTC'),
    ('00000000-0000-0000-0000-000000000702', '2026-10-25 08:00+00', '2026-10-19 12:00+00', true, '25 October 2026: 08:00 Lisbon is 08:00 UTC for the second one'),
    ('00000000-0000-0000-0000-000000000702', '2026-10-25 07:00+00', '2026-10-19 12:00+00', false, '25 October 2026: 07:00 UTC is before opening')
) as candidate (physiotherapist_id, appointment_start, current_instant, expected, description);

update public.physiotherapists
set active = false
where id = '00000000-0000-0000-0000-000000000701';

select is(
  public.first_active_physiotherapist_id(),
  '00000000-0000-0000-0000-000000000702'::uuid,
  'when the first one becomes inactive the next in order takes the place'
);

set local role anon;

select results_eq(
  $$ select * from public.open_intervals('2026-06-15', '2026-06-15') $$,
  $$ values ('2026-06-15 09:00+00'::timestamptz, '2026-06-15 17:00+00'::timestamptz) $$,
  'open_intervals follows the first active physiotherapist'
);
select results_eq(
  $$ select * from public.busy_intervals('2026-06-15 00:00+00', '2026-06-15 23:00+00') $$,
  $$ values ('2026-06-15 09:00+00'::timestamptz, '2026-06-15 10:00+00'::timestamptz) $$,
  'busy_intervals follows the same physiotherapist'
);

reset role;

update public.physiotherapists set active = false;

set local role anon;

select is_empty(
  $$ select * from public.open_intervals('2026-06-15', '2026-06-15') $$,
  'with nobody active there are no open intervals'
);
select throws_ok(
  $$ select * from public.open_intervals('2030-01-01', '2030-03-04') $$,
  '22023',
  'the range must not be longer than 62 days',
  'with nobody active open_intervals still refuses a range that is too long'
);
select throws_ok(
  $$ select * from public.busy_intervals('2030-05-06 10:00+00', '2030-05-06 10:00+00') $$,
  '22023',
  'range_end must be after range_start',
  'with nobody active busy_intervals still refuses an empty range'
);
select is_empty(
  $$ select * from public.physiotherapist_busy_intervals('2026-06-15 00:00+00', '2026-06-17 00:00+00') $$,
  'with nobody active a whole clinic absence belongs to nobody'
);
select throws_ok(
  $$ select public.first_active_physiotherapist_id() $$,
  '42501',
  'permission denied for function first_active_physiotherapist_id',
  'anon cannot execute first_active_physiotherapist_id'
);

reset role;

select * from finish();

rollback;
