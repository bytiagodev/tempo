begin;

select plan(132);

truncate
  public.physiotherapists,
  public.appointments,
  public.patients,
  public.services,
  public.working_hours,
  public.time_off;

insert into public.physiotherapists (id, full_name)
values ('00000000-0000-0000-0000-000000000701', 'Fisioterapeuta de Teste');

insert into public.services (id, name, duration_minutes, price_cents, bookable_online, active)
values
  ('00000000-0000-0000-0000-000000000201', 'Sessão de teste', 45, 3500, true, true),
  ('00000000-0000-0000-0000-000000000202', 'Avaliação de teste', 60, 4500, true, true),
  ('00000000-0000-0000-0000-000000000203', 'Serviço antigo', 45, 3500, true, false),
  ('00000000-0000-0000-0000-000000000204', 'Pack de teste', 45, 32000, false, true),
  ('00000000-0000-0000-0000-000000000205', 'Sessão curta', 30, 2000, true, true);

insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
select '00000000-0000-0000-0000-000000000701'::uuid, weekday, '09:00'::time, '13:00'::time
from generate_series(1, 6) as weekday
union all
select '00000000-0000-0000-0000-000000000701'::uuid, weekday, '14:30'::time, '19:30'::time
from generate_series(1, 5) as weekday;

select is_definer(
  'public',
  'book_appointment',
  array['uuid', 'timestamp with time zone', 'text', 'text', 'text'],
  'book_appointment is security definer'
);
select is(
  (
    select count(*)::int
    from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname in ('book_appointment', 'is_bookable_start')
      and 'search_path=""' = any (proconfig)
  ),
  2,
  'both functions run with an empty search_path'
);
select is(
  pg_get_function_arguments(
    'public.book_appointment(uuid, timestamptz, text, text, text)'::regprocedure
  ),
  'requested_service_id uuid, appointment_start timestamp with time zone, patient_full_name text, patient_phone text, honeypot text',
  'the website calls book_appointment with these argument names'
);
select is(
  pg_get_function_result(
    'public.book_appointment(uuid, timestamptz, text, text, text)'::regprocedure
  ),
  'text',
  'book_appointment returns only the reference'
);

-- June is summer time, so Lisbon is one hour ahead of UTC: 08:00+00 is the 09:00 opening.
select is(
  public.is_bookable_start(
    '00000000-0000-0000-0000-000000000701',
    candidate.appointment_start::timestamptz,
    candidate.duration_minutes,
    candidate.current_instant::timestamptz
  ),
  candidate.expected,
  candidate.description
)
from (
  values
    ('2026-06-10 10:00+00', 45, '2026-06-10 07:59+00', true, 'more than 2 hours of notice is enough'),
    ('2026-06-10 10:00+00', 45, '2026-06-10 08:00+00', true, 'exactly 2 hours of notice is enough'),
    ('2026-06-10 10:00+00', 45, '2026-06-10 08:00:00.000001+00', false, 'a moment under 2 hours of notice is not'),
    ('2026-06-10 10:00+00', 45, '2026-06-10 10:00+00', false, 'a start at the current instant is refused'),
    ('2026-06-09 10:00+00', 45, '2026-06-10 08:00+00', false, 'a start in the past is refused'),
    ('2026-07-08 08:00+00', 45, '2026-06-10 08:00+00', true, 'day 28 is inside the window'),
    ('2026-07-08 17:30+00', 60, '2026-06-10 08:00+00', true, 'the last start of day 28 is inside the window'),
    ('2026-07-09 08:00+00', 45, '2026-06-10 08:00+00', false, 'day 29 is outside the window'),
    ('2026-07-09 08:00+00', 45, '2026-06-10 22:59+00', false, 'at 23:59 in Lisbon the window has not moved yet'),
    ('2026-07-09 08:00+00', 45, '2026-06-10 23:00+00', true, 'at midnight in Lisbon the window moves one day, before UTC does'),
    ('2026-06-11 08:00+00', 45, '2026-06-10 08:00+00', true, 'a start at opening is accepted'),
    ('2026-06-11 08:30+00', 45, '2026-06-10 08:00+00', true, 'a start on the half hour is accepted'),
    ('2026-06-11 08:15+00', 45, '2026-06-10 08:00+00', false, 'a start on the quarter hour is refused'),
    ('2026-06-11 08:30:01+00', 45, '2026-06-10 08:00+00', false, 'a start one second off the grid is refused'),
    ('2026-06-11 08:30:00.000001+00', 45, '2026-06-10 08:00+00', false, 'a start one microsecond off the grid is refused'),
    ('2026-06-11 07:30+00', 45, '2026-06-10 08:00+00', false, 'a start before opening is refused'),
    ('2026-06-11 11:00+00', 60, '2026-06-10 08:00+00', true, 'an appointment can end when lunch starts'),
    ('2026-06-11 11:30+00', 45, '2026-06-10 08:00+00', false, 'an appointment cannot run into lunch'),
    ('2026-06-11 11:30+00', 150, '2026-06-10 08:00+00', false, 'an appointment cannot cross lunch from one interval to the next'),
    ('2026-06-11 12:00+00', 45, '2026-06-10 08:00+00', false, 'a start when lunch starts is refused'),
    ('2026-06-11 12:30+00', 45, '2026-06-10 08:00+00', false, 'a start during lunch is refused'),
    ('2026-06-11 13:30+00', 45, '2026-06-10 08:00+00', true, 'a start when lunch ends is accepted'),
    ('2026-06-11 17:30+00', 60, '2026-06-10 08:00+00', true, 'an appointment can end at closing'),
    ('2026-06-11 18:00+00', 45, '2026-06-10 08:00+00', false, 'an appointment cannot run past closing'),
    ('2026-06-11 18:30+00', 45, '2026-06-10 08:00+00', false, 'a start at closing is refused'),
    ('2026-06-11 23:30+00', 45, '2026-06-10 08:00+00', false, 'a start at night is refused'),
    ('2026-06-13 11:00+00', 60, '2026-06-10 08:00+00', true, 'the last start of Saturday morning is accepted'),
    ('2026-06-13 13:30+00', 45, '2026-06-10 08:00+00', false, 'Saturday afternoon is refused'),
    ('2026-06-14 09:00+00', 45, '2026-06-10 08:00+00', false, 'Sunday is refused'),
    ('2026-03-28 09:00+00', 45, '2026-03-20 12:00+00', true, '28 March 2026, winter time: opening is 09:00 UTC'),
    ('2026-03-28 08:00+00', 45, '2026-03-20 12:00+00', false, '28 March 2026, winter time: 08:00 UTC is before opening'),
    ('2026-03-30 08:00+00', 45, '2026-03-20 12:00+00', true, '30 March 2026, summer time: opening is 08:00 UTC'),
    ('2026-03-30 18:00+00', 45, '2026-03-20 12:00+00', false, '30 March 2026, summer time: 18:00 UTC runs past closing'),
    ('2026-03-30 17:30+00', 60, '2026-03-02 12:00+00', true, 'the window counts days across the change to summer time'),
    ('2026-03-31 08:00+00', 45, '2026-03-02 12:00+00', false, 'day 29 is outside the window across the change to summer time'),
    ('2026-10-24 08:00+00', 45, '2026-10-19 12:00+00', true, '24 October 2026, summer time: opening is 08:00 UTC'),
    ('2026-10-26 09:00+00', 45, '2026-10-19 12:00+00', true, '26 October 2026, winter time: opening is 09:00 UTC'),
    ('2026-10-26 08:00+00', 45, '2026-10-19 12:00+00', false, '26 October 2026, winter time: 08:00 UTC is before opening'),
    ('2026-10-26 18:30+00', 60, '2026-09-28 12:00+00', true, 'the window counts days across the change to winter time'),
    ('2026-10-27 09:00+00', 45, '2026-09-28 12:00+00', false, 'day 29 is outside the window across the change to winter time'),
    (null, 45, '2026-06-10 08:00+00', false, 'a missing start is refused'),
    ('infinity', 45, '2026-06-10 08:00+00', false, 'an infinite start is refused'),
    ('-infinity', 45, '2026-06-10 08:00+00', false, 'a start at minus infinity is refused'),
    ('294276-12-31 23:59:59+00', 45, '2026-06-10 08:00+00', false, 'the last instant the database can store is refused')
) as candidate (appointment_start, duration_minutes, current_instant, expected, description);

insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
values ('00000000-0000-0000-0000-000000000701', 7, '09:10', '12:00');

select is(
  public.is_bookable_start(
    '00000000-0000-0000-0000-000000000701',
    candidate.appointment_start::timestamptz,
    45,
    candidate.current_instant::timestamptz
  ),
  candidate.expected,
  candidate.description
)
from (
  values
    ('2026-06-14 08:10+00', '2026-06-10 08:00+00', true, 'the grid starts at the opening, whatever minute that is'),
    ('2026-06-14 08:40+00', '2026-06-10 08:00+00', true, 'the grid steps 30 minutes from the opening'),
    ('2026-06-14 08:30+00', '2026-06-10 08:00+00', false, 'the half hour is off a grid that starts at 09:10'),
    ('2026-03-29 08:10+00', '2026-03-20 12:00+00', true, '29 March 2026, the clocks went forward: 09:10 Lisbon is 08:10 UTC'),
    ('2026-03-29 10:40+00', '2026-03-20 12:00+00', false, '29 March 2026: 11:40 Lisbon runs past a noon closing'),
    ('2026-10-25 09:10+00', '2026-10-19 12:00+00', true, '25 October 2026, the clocks went back: 09:10 Lisbon is 09:10 UTC'),
    ('2026-10-25 08:10+00', '2026-10-19 12:00+00', false, '25 October 2026: 08:10 UTC is before opening')
) as candidate (appointment_start, current_instant, expected, description);

insert into public.patients (id, full_name, phone)
values ('00000000-0000-0000-0000-000000000501', 'Ocupa Agenda', '936000001');

insert into public.appointments
  (physiotherapist_id, patient_id, service_id, starts_at, ends_at, status, source)
select
  '00000000-0000-0000-0000-000000000701',
  '00000000-0000-0000-0000-000000000501',
  '00000000-0000-0000-0000-000000000201',
  appointment.starts_at,
  appointment.ends_at,
  appointment.status::public.appointment_status,
  'rececao'
from (
  values
    ('2026-06-12 09:00+00'::timestamptz, '2026-06-12 09:45+00'::timestamptz, 'confirmada'),
    ('2026-06-12 11:00+00', '2026-06-12 11:45+00', 'cancelada'),
    ('2026-06-12 13:30+00', '2026-06-12 14:00+00', 'confirmada')
) as appointment (starts_at, ends_at, status);

insert into public.time_off (starts_at, ends_at)
values ('2026-06-15 08:00+00', '2026-06-15 12:00+00');

select is(
  public.is_bookable_start(
    '00000000-0000-0000-0000-000000000701',
    candidate.appointment_start::timestamptz,
    candidate.duration_minutes,
    '2026-06-10 08:00+00'
  ),
  candidate.expected,
  candidate.description
)
from (
  values
    ('2026-06-12 09:00+00', 45, false, 'a start on an existing appointment is refused'),
    ('2026-06-12 08:30+00', 45, false, 'an appointment cannot run into the next one'),
    ('2026-06-12 08:30+00', 30, true, 'an appointment can end when the next one starts'),
    ('2026-06-12 09:30+00', 45, false, 'a start before the previous appointment ends is refused'),
    ('2026-06-12 14:00+00', 45, true, 'an appointment can start when the previous one ends'),
    ('2026-06-12 11:00+00', 45, true, 'a cancelled appointment leaves its time free'),
    ('2026-06-15 08:00+00', 45, false, 'a start during time off is refused'),
    ('2026-06-15 11:00+00', 45, false, 'a start near the end of time off is refused'),
    ('2026-06-15 13:30+00', 45, true, 'a start after time off is accepted')
) as candidate (appointment_start, duration_minutes, expected, description);

-- From here the practice opens every day and dates count from today in Lisbon, so the weekday and
-- the hour of the run do not matter. now() does not move inside a transaction.
truncate public.appointments, public.patients, public.working_hours;
delete from public.time_off;

insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
select '00000000-0000-0000-0000-000000000701'::uuid, weekday, '09:00'::time, '13:00'::time
from generate_series(1, 7) as weekday
union all
select '00000000-0000-0000-0000-000000000701'::uuid, weekday, '14:30'::time, '19:30'::time
from generate_series(1, 7) as weekday;

create function pg_temp.lisbon_start(days_from_today int, local_time time)
returns timestamptz
language sql
stable
as $$
  select (
    (now() at time zone 'Europe/Lisbon')::date + days_from_today + local_time
  ) at time zone 'Europe/Lisbon'
$$;

create function pg_temp.next_half_hour(steps int)
returns timestamptz
language sql
stable
as $$
  select to_timestamp((floor(extract(epoch from now()) / 1800) + steps) * 1800)
$$;

create function pg_temp.raised_error(statement text)
returns table (code text, message text, detail text, hint text)
language plpgsql
as $$
begin
  execute statement;
exception
  when others then
    get stacked diagnostics
      code = returned_sqlstate,
      message = message_text,
      detail = pg_exception_detail,
      hint = pg_exception_hint;
    return next;
end
$$;

prepare book_session(timestamptz, text, text) as
  select public.book_appointment('00000000-0000-0000-0000-000000000201', $1, $2, $3, '');

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select matches(
  public.book_appointment(
    requested_service_id => '00000000-0000-0000-0000-000000000201',
    appointment_start => pg_temp.lisbon_start(2, '10:00'),
    patient_full_name => E'  Ana \t Maria  Teste ',
    patient_phone => '912000001',
    honeypot => null
  ),
  '^TP-[2-9A-HJKMNP-Z]{4}$',
  'anon books an appointment and gets its reference'
);

reset role;

select results_eq(
  $$
    select
      patients.full_name,
      patients.phone,
      patients.email,
      patients.nif,
      patients.internal_note,
      appointments.service_id,
      appointments.starts_at,
      appointments.ends_at,
      appointments.status::text,
      appointments.source::text
    from public.appointments
    join public.patients on patients.id = appointments.patient_id
  $$,
  $$
    values (
      'Ana Maria Teste',
      '912000001',
      null::text,
      null::text,
      null::text,
      '00000000-0000-0000-0000-000000000201'::uuid,
      pg_temp.lisbon_start(2, '10:00'),
      pg_temp.lisbon_start(2, '10:45'),
      'confirmada',
      'online'
    )
  $$,
  'the booking is online and confirmed, ends by the service length, and its patient has a clean name'
);

set local role anon;

select lives_ok(
  $$
    select public.book_appointment(
      '00000000-0000-0000-0000-000000000202', pg_temp.lisbon_start(2, '15:00'), 'Rui Teste', '912000002', ''
    )
  $$,
  'an empty honeypot is fine'
);

reset role;

select results_eq(
  $$
    select appointments.ends_at
    from public.appointments
    join public.patients on patients.id = appointments.patient_id
    where patients.phone = '912000002'
  $$,
  $$ values (pg_temp.lisbon_start(2, '16:00')) $$,
  'a 60 minute service ends one hour after it starts'
);

set local role anon;

select throws_ok(
  $$
    select public.book_appointment(
      '00000000-0000-0000-0000-000000000201', pg_temp.lisbon_start(3, '10:00'), 'Robô', '912000003', 'http://example.com'
    )
  $$,
  'P0001',
  'booking_refused',
  'a filled honeypot is refused'
);
select throws_ok(
  $$ select public.book_appointment(null, null, null, null, ' ') $$,
  'P0001',
  'booking_refused',
  'a honeypot with only a space is refused, before anything else is checked'
);

select throws_ok(
  format('execute book_session(%L, %L, %L)', pg_temp.lisbon_start(3, '10:00'), person.full_name, person.phone),
  'P0001',
  'invalid_details',
  person.description
)
from (
  values
    (null, '912000003', 'a missing name is refused'),
    ('', '912000003', 'an empty name is refused'),
    (E' \t\n ', '912000003', 'a blank name is refused'),
    (E'  ', '912000003', 'a name of only Unicode spaces is refused'),
    (' A ', '912000003', 'a name with one letter is refused'),
    ('12 34', '912000003', 'a name with no letter is refused'),
    ('--', '912000003', 'a name of only punctuation is refused'),
    (repeat('a', 121), '912000003', 'a name with 121 characters is refused'),
    ('Ana Teste', null, 'a missing phone is refused'),
    ('Ana Teste', '', 'an empty phone is refused'),
    ('Ana Teste', '912 000 003', 'a phone with spaces is refused'),
    ('Ana Teste', '+351912000003', 'a phone with the country code is refused'),
    ('Ana Teste', '91200000', 'a phone with eight digits is refused'),
    ('Ana Teste', '9120000031', 'a phone with ten digits is refused'),
    ('Ana Teste', '942000003', 'a phone with a prefix that is not a mobile one is refused'),
    ('Ana Teste', '223000003', 'a landline is refused'),
    ('Ana Teste', E'912000003\n', 'a phone with a line break at the end is refused')
) as person (full_name, phone, description);

select throws_ok(
  format(
    'select public.book_appointment(%L, %L, %L, %L, null)',
    service.id,
    pg_temp.lisbon_start(3, '10:00'),
    'Ana Teste',
    '912000003'
  ),
  'P0001',
  'service_unavailable',
  service.description
)
from (
  values
    ('00000000-0000-0000-0000-000000000203', 'an inactive service is refused'),
    ('00000000-0000-0000-0000-000000000204', 'a service that is not bookable online is refused'),
    ('00000000-0000-0000-0000-000000000299', 'an unknown service is refused'),
    (null, 'a missing service is refused')
) as service (id, description);

select throws_ok(
  format('execute book_session(%L, %L, %L)', slot.starts_at, 'Ana Teste', '912000003'),
  'P0001',
  'slot_unavailable',
  slot.description
)
from (
  values
    (null, 'a missing start time is refused'),
    ('infinity'::timestamptz, 'an infinite start time is refused'),
    (pg_temp.lisbon_start(-1, '10:00'), 'yesterday is refused'),
    (pg_temp.lisbon_start(29, '10:00'), 'day 29 is refused'),
    (pg_temp.lisbon_start(3, '10:15'), 'a start off the grid is refused'),
    (pg_temp.lisbon_start(3, '08:30'), 'a start before opening is refused'),
    (pg_temp.lisbon_start(3, '12:30'), 'a start that runs into lunch is refused'),
    (pg_temp.lisbon_start(3, '19:00'), 'a start that runs past closing is refused'),
    (pg_temp.lisbon_start(2, '10:00'), 'a booked start is refused'),
    (pg_temp.lisbon_start(2, '10:30'), 'a start that overlaps a booking is refused')
) as slot (starts_at, description);

select results_eq(
  format(
    'select * from pg_temp.raised_error(%L)',
    format('execute book_session(%L, %L, %L)', pg_temp.lisbon_start(2, '10:00'), 'Ana Teste', '912000003')
  ),
  $$ values ('P0001', 'slot_unavailable', '', '') $$,
  'the error for a booked start has no detail and no hint'
);

reset role;

select is_empty(
  $$ select id from public.patients where phone = '912000003' $$,
  'a refused booking leaves no patient behind'
);

insert into public.time_off (starts_at, ends_at, reason)
values (pg_temp.lisbon_start(3, '09:00'), pg_temp.lisbon_start(3, '13:00'), 'Formação');

set local role anon;

select throws_ok(
  format('execute book_session(%L, %L, %L)', pg_temp.lisbon_start(3, '10:00'), 'Ana Teste', '912000003'),
  'P0001',
  'slot_unavailable',
  'a start during time off is refused'
);
select lives_ok(
  format('execute book_session(%L, %L, %L)', pg_temp.lisbon_start(28, '10:00'), repeat('a', 120), '912000004'),
  'day 28 and a name with 120 characters are accepted'
);
select lives_ok(
  format('execute book_session(%L, %L, %L)', pg_temp.lisbon_start(4, '10:00'), 'Li', '912000005'),
  'a name with two letters is accepted'
);
select lives_ok(
  format('execute book_session(%L, %L, %L)', pg_temp.lisbon_start(4, '11:00'), '李小龙', '912000006'),
  'a name in another alphabet is accepted'
);

reset role;

update public.appointments
set status = 'cancelada'
where starts_at = pg_temp.lisbon_start(2, '10:00');

set local role anon;

select lives_ok(
  format('execute book_session(%L, %L, %L)', pg_temp.lisbon_start(2, '10:00'), 'Nova Pessoa', '912000007'),
  'the time of a cancelled appointment can be booked again'
);

select lives_ok(
  format('execute book_session(%L, %L, %L)', pg_temp.lisbon_start(5, '09:00'), 'Mãe Teste', '913000001'),
  'the first booking of a phone is accepted'
);
select lives_ok(
  format('execute book_session(%L, %L, %L)', pg_temp.lisbon_start(5, '10:00'), 'Filho Teste', '913000001'),
  'the second booking of a phone is accepted, for another person'
);
select throws_ok(
  format('execute book_session(%L, %L, %L)', pg_temp.lisbon_start(5, '11:00'), 'Mãe Teste', '913000001'),
  'P0001',
  'too_many_bookings',
  'the third booking of a phone is refused, counting both patients'
);
select throws_ok(
  format('execute book_session(%L, %L, %L)', pg_temp.lisbon_start(5, '11:00'), 'Terceira Pessoa', '913000001'),
  'P0001',
  'too_many_bookings',
  'a new name on the same phone does not get past the limit'
);

reset role;

select results_eq(
  $$ select full_name from public.patients where phone = '913000001' order by full_name collate "C" $$,
  $$ values ('Filho Teste'), ('Mãe Teste') $$,
  'a second person on the same phone is a new patient'
);

update public.appointments
set status = 'cancelada'
where starts_at = pg_temp.lisbon_start(5, '09:00');

set local role anon;

select lives_ok(
  format('execute book_session(%L, %L, %L)', pg_temp.lisbon_start(5, '11:00'), 'Mãe Teste', '913000001'),
  'a cancelled booking does not count for the limit'
);

reset role;

insert into public.patients (id, full_name, phone)
values ('00000000-0000-0000-0000-000000000502', 'Paciente Antigo', '913000002');

insert into public.appointments
  (physiotherapist_id, patient_id, service_id, starts_at, ends_at, status, source)
select
  '00000000-0000-0000-0000-000000000701',
  '00000000-0000-0000-0000-000000000502',
  '00000000-0000-0000-0000-000000000205',
  pg_temp.lisbon_start(appointment.days_from_today, appointment.local_time),
  pg_temp.lisbon_start(appointment.days_from_today, appointment.local_time) + interval '30 minutes',
  appointment.status::public.appointment_status,
  appointment.source::public.appointment_source
from (
  values
    (-3, '09:00'::time, 'confirmada', 'online'),
    (-2, '09:00', 'concluida', 'online'),
    (6, '09:00', 'confirmada', 'rececao'),
    (6, '09:30', 'confirmada', 'rececao')
) as appointment (days_from_today, local_time, status, source);

set local role anon;

select lives_ok(
  format('execute book_session(%L, %L, %L)', pg_temp.lisbon_start(6, '10:00'), 'Paciente Antigo', '913000002'),
  'past bookings and those made by reception do not count for the limit'
);
select lives_ok(
  format('execute book_session(%L, %L, %L)', pg_temp.lisbon_start(6, '11:00'), 'Paciente Antigo', '913000002'),
  'the same phone still gets its second online booking'
);
select throws_ok(
  format('execute book_session(%L, %L, %L)', pg_temp.lisbon_start(6, '15:00'), 'Paciente Antigo', '913000002'),
  'P0001',
  'too_many_bookings',
  'the same phone is then refused a third one'
);

reset role;

insert into public.patients (id, full_name, phone, email, nif, internal_note, created_at)
values (
  '00000000-0000-0000-0000-000000000503',
  'José da Silva',
  '913000003',
  'jose@example.com',
  '123456789',
  'Prefere de manhã',
  '2026-01-01 10:00+00'
);

set local role anon;

select lives_ok(
  format('execute book_session(%L, %L, %L)', pg_temp.lisbon_start(7, '09:00'), '  JOSE  DA   silva ', '913000003'),
  'an existing patient books with the name typed another way'
);

reset role;

select results_eq(
  $$ select * from public.patients where phone = '913000003' $$,
  $$
    values (
      '00000000-0000-0000-0000-000000000503'::uuid,
      'José da Silva',
      '913000003',
      'jose@example.com',
      '123456789',
      'Prefere de manhã',
      '2026-01-01 10:00+00'::timestamptz
    )
  $$,
  'the existing patient is found and nothing about them changes'
);
select is(
  (select patient_id from public.appointments where starts_at = pg_temp.lisbon_start(7, '09:00')),
  '00000000-0000-0000-0000-000000000503'::uuid,
  'the booking belongs to the existing patient'
);

-- Open all day, so the half hours around now are on the grid and only the notice can refuse them.
truncate public.working_hours;
insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
select '00000000-0000-0000-0000-000000000701', weekday, '00:00'::time, '24:00'::time
from generate_series(1, 7) as weekday;

set local role anon;

select throws_ok(
  $$
    select public.book_appointment(
      '00000000-0000-0000-0000-000000000205', pg_temp.next_half_hour(3), 'Com Pressa', '913000004', null
    )
  $$,
  'P0001',
  'slot_unavailable',
  'a start between 1 hour and 1 hour and a half from now is refused'
);
select lives_ok(
  $$
    select public.book_appointment(
      '00000000-0000-0000-0000-000000000205', pg_temp.next_half_hour(5), 'Com Pressa', '913000004', null
    )
  $$,
  'a start between 2 hours and 2 hours and a half from now is accepted'
);

select throws_ok(
  $$ select id from public.patients $$,
  '42501',
  'permission denied for table patients',
  'anon still cannot read patients'
);
select throws_ok(
  $$ select id from public.appointments $$,
  '42501',
  'permission denied for table appointments',
  'anon still cannot read appointments'
);
select throws_ok(
  $$ select public.is_bookable_start('00000000-0000-0000-0000-000000000701', now(), 45, now()) $$,
  '42501',
  'permission denied for function is_bookable_start',
  'anon cannot execute is_bookable_start'
);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000103", "role": "authenticated"}';

select throws_ok(
  $$ select public.is_bookable_start('00000000-0000-0000-0000-000000000701', now(), 45, now()) $$,
  '42501',
  'permission denied for function is_bookable_start',
  'a signed-in user cannot execute is_bookable_start'
);
select lives_ok(
  format('execute book_session(%L, %L, %L)', pg_temp.lisbon_start(8, '09:00'), 'Conta Demo', '913000005'),
  'a signed-in user can book too'
);

reset role;

create temporary sequence reference_calls;

-- Replaced for this transaction only, to force collisions: five equal references, then another one.
create or replace function public.generate_appointment_reference()
returns text
language sql
volatile
set search_path = ''
as $$
  select case when nextval('pg_temp.reference_calls') <= 5 then 'TP-2222' else 'TP-3333' end
$$;

set local role anon;

select is(
  public.book_appointment(
    '00000000-0000-0000-0000-000000000201', pg_temp.lisbon_start(9, '09:00'), 'Referência Um', '913000006', null
  ),
  'TP-2222',
  'the first reference is free'
);
select is(
  public.book_appointment(
    '00000000-0000-0000-0000-000000000201', pg_temp.lisbon_start(9, '10:00'), 'Referência Dois', '913000007', null
  ),
  'TP-3333',
  'a reference already in use is replaced by a new one'
);
select results_eq(
  format(
    'select * from pg_temp.raised_error(%L)',
    format('execute book_session(%L, %L, %L)', pg_temp.lisbon_start(9, '11:00'), 'Referência Três', '913000008')
  ),
  $$ values ('XX000', 'booking_failed', '', '') $$,
  'after five references in use the booking fails without showing one'
);

reset role;

-- Replaced for this transaction only, to stand for a lost race: the check passes, the insert conflicts.
create or replace function public.is_bookable_start(
  requested_physiotherapist_id uuid,
  appointment_start timestamptz,
  duration_minutes int,
  current_instant timestamptz
)
returns boolean
language sql
stable
set search_path = ''
as $$
  select true
$$;

set local role anon;

select results_eq(
  format(
    'select * from pg_temp.raised_error(%L)',
    format('execute book_session(%L, %L, %L)', pg_temp.lisbon_start(9, '09:30'), 'Chegou Tarde', '913000009')
  ),
  $$ values ('P0001', 'slot_unavailable', '', '') $$,
  'a slot taken after the check gives the same error, with no detail'
);

reset role;

select is_empty(
  $$ select id from public.patients where phone in ('913000008', '913000009') $$,
  'a booking that fails at the insert leaves no patient behind'
);

select * from finish();

rollback;
