begin;

select plan(142);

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

insert into auth.users (id)
values
  ('00000000-0000-0000-0000-000000000101'),
  ('00000000-0000-0000-0000-000000000102'),
  ('00000000-0000-0000-0000-000000000103');

insert into public.staff (id, full_name, role)
values
  ('00000000-0000-0000-0000-000000000101', 'Rececionista de Teste', 'rececao'),
  ('00000000-0000-0000-0000-000000000102', 'Administradora de Teste', 'admin');

insert into public.services
  (id, name, duration_minutes, price_cents, session_count, bookable_online, active)
values
  ('00000000-0000-0000-0000-000000000201', 'Sessão de teste', 45, 3500, 1, true, true),
  ('00000000-0000-0000-0000-000000000202', 'Só na receção', 60, 3500, 1, false, true),
  ('00000000-0000-0000-0000-000000000203', 'Serviço antigo', 45, 3500, 1, true, false),
  ('00000000-0000-0000-0000-000000000204', 'Pack de teste', 45, 32000, 10, false, true);

insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
select physiotherapists.id, weekday, '09:00', '13:00'
from public.physiotherapists
cross join generate_series(1, 7) as weekday;

insert into public.patients (id, full_name, phone, email)
values
  ('00000000-0000-0000-0000-000000000501', 'José da Silva', '912000001', 'jose@example.com'),
  ('00000000-0000-0000-0000-000000000502', 'Ocupa Agenda', '912000002', null);

create function pg_temp.lisbon_start(days_from_today int, local_time time)
returns timestamptz
language sql
stable
as $$
  select (
    (now() at time zone 'Europe/Lisbon')::date + days_from_today + local_time
  ) at time zone 'Europe/Lisbon'
$$;

create function pg_temp.occupy(
  physiotherapist_id uuid,
  starts_at timestamptz,
  ends_at timestamptz,
  status text,
  patient_id uuid default '00000000-0000-0000-0000-000000000502'
)
returns void
language sql
as $$
  insert into public.appointments
    (physiotherapist_id, patient_id, service_id, starts_at, ends_at, status, source)
  values (
    $1,
    $5,
    '00000000-0000-0000-0000-000000000201',
    $2,
    $3,
    $4::public.appointment_status,
    'online'
  )
$$;

create function pg_temp.attempt(
  appointment_start timestamptz,
  service_id uuid default '00000000-0000-0000-0000-000000000201',
  physiotherapist_id uuid default '00000000-0000-0000-0000-000000000701',
  patient_id uuid default '00000000-0000-0000-0000-000000000501',
  full_name text default null,
  phone text default null,
  email text default null
)
returns text
language plpgsql
as $$
declare
  booked_with text;
  counts_before text;
  counts_after text;
begin
  counts_before := (select count(*) from public.patients) || ' ' || (select count(*) from public.appointments);

  begin
    select physiotherapists.full_name
    into booked_with
    from public.book_from_desk($2, $3, $1, $4, $5, $6, $7) as booking
    join public.physiotherapists on physiotherapists.id = booking.physiotherapist_id;
    raise exception 'undone';
  exception
    when raise_exception then
      if sqlerrm <> 'undone' then
        booked_with := sqlerrm;
      end if;
  end;

  counts_after := (select count(*) from public.patients) || ' ' || (select count(*) from public.appointments);
  if counts_before <> counts_after then
    return booked_with || ', but something was left behind';
  end if;
  return booked_with;
end
$$;

-- Shape

select is_definer(
  'public',
  'book_from_desk',
  array['uuid', 'uuid', 'timestamp with time zone', 'uuid', 'text', 'text', 'text'],
  'book_from_desk is security definer'
);
select isnt_definer(
  'public', 'search_patients', array['text'], 'search_patients runs with the rights of the caller'
);
select is(
  (
    select count(*)::int
    from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname in (
        'book_from_desk',
        'search_patients',
        'is_desk_bookable_start',
        'physiotherapists_by_day_load',
        'insert_confirmed_appointment'
      )
      and 'search_path=""' = any (proconfig)
  ),
  5,
  'the desk functions exist once each and run with an empty search_path'
);
select is(
  pg_get_function_arguments(
    'public.book_from_desk(uuid, uuid, timestamptz, uuid, text, text, text)'::regprocedure
  ),
  'requested_service_id uuid, requested_physiotherapist_id uuid, appointment_start timestamp with time zone, existing_patient_id uuid, new_patient_full_name text, new_patient_phone text, new_patient_email text',
  'the backoffice calls book_from_desk with these argument names'
);
select is(
  pg_get_function_result(
    'public.book_from_desk(uuid, uuid, timestamptz, uuid, text, text, text)'::regprocedure
  ),
  'TABLE(appointment_id uuid, reference text, physiotherapist_id uuid)',
  'book_from_desk returns the appointment, its reference and who it is with'
);
select is(
  pg_get_function_result('public.search_patients(text)'::regprocedure),
  'TABLE(id uuid, full_name text, phone text)',
  'search_patients returns only what the screen shows'
);

-- Start times, with a fixed clock. Monday 15 June 2026: 08:00 UTC is 09:00 in Lisbon.

select is(
  public.is_desk_bookable_start(
    '00000000-0000-0000-0000-000000000701',
    boundary.appointment_start::timestamptz,
    45,
    boundary.current_instant::timestamptz
  ),
  boundary.expected,
  boundary.description
)
from (
  values
    ('2026-06-15 08:00+00', '2026-06-15 07:59:59+00', true, 'one second before the start is enough notice'),
    ('2026-06-15 08:00+00', '2026-06-15 08:00+00', false, 'a start equal to now is refused'),
    ('2026-06-15 08:00+00', '2026-06-15 08:01+00', false, 'a start in the past is refused'),
    ('2026-06-15 08:15+00', '2026-06-15 08:00+00', true, 'quarter past is accepted'),
    ('2026-06-15 08:30+00', '2026-06-15 08:00+00', true, 'half past is accepted'),
    ('2026-06-15 08:45+00', '2026-06-15 08:00+00', true, 'quarter to is accepted'),
    ('2026-06-15 08:20+00', '2026-06-15 08:00+00', false, 'twenty past is refused'),
    ('2026-06-15 08:15:01+00', '2026-06-15 08:00+00', false, 'one second after a quarter is refused'),
    ('2026-06-15 08:15:00.000001+00', '2026-06-15 08:00+00', false, 'one microsecond after a quarter is refused'),
    ('2026-06-15 07:45+00', '2026-06-15 07:00+00', false, 'a start before opening is refused'),
    ('2026-06-15 11:15+00', '2026-06-15 08:00+00', true, 'an appointment may end exactly at closing'),
    ('2026-06-15 11:30+00', '2026-06-15 08:00+00', false, 'an appointment may not end after closing'),
    ('2026-12-07 09:00+00', '2026-06-10 08:00+00', true, 'day 180 is accepted'),
    ('2026-12-07 12:15+00', '2026-06-10 08:00+00', true, 'the last start of day 180 is accepted'),
    ('2026-12-08 09:00+00', '2026-06-10 08:00+00', false, 'day 181 is refused'),
    ('2026-12-08 09:00+00', '2026-06-10 23:00+00', true, 'the 180 days count from today in Lisbon, not in UTC'),
    ('2026-12-08 09:00+00', '2026-06-10 22:59+00', false, 'one minute before Lisbon midnight it is still the day before'),
    ('2026-03-28 09:00+00', '2026-03-20 08:00+00', true, 'the day before the clocks go forward, 09:00 in Lisbon is 09:00 UTC'),
    ('2026-03-29 08:00+00', '2026-03-20 08:00+00', true, '29 March 2026: 09:00 in Lisbon is 08:00 UTC'),
    ('2026-03-29 12:00+00', '2026-03-20 08:00+00', false, '29 March 2026: 13:00 in Lisbon is closing time'),
    ('2026-10-24 08:00+00', '2026-10-20 08:00+00', true, 'the day before the clocks go back, 09:00 in Lisbon is 08:00 UTC'),
    ('2026-10-25 08:45+00', '2026-10-20 08:00+00', false, '25 October 2026: 08:45 in Lisbon is before opening'),
    ('2026-10-25 09:00+00', '2026-10-20 08:00+00', true, '25 October 2026: 09:00 in Lisbon is 09:00 UTC'),
    ('infinity', '2026-06-15 08:00+00', false, 'an endless start is refused with no error'),
    ('294276-12-31 23:45+00', '2026-06-15 08:00+00', false, 'the last quarter the database can store is refused with no error'),
    (null, '2026-06-15 08:00+00', false, 'a missing start is refused')
) as boundary (appointment_start, current_instant, expected, description);

select is(
  public.is_desk_bookable_start(
    '00000000-0000-0000-0000-000000000703', '2026-06-15 08:00+00', 45, '2026-06-15 07:00+00'
  ),
  false,
  'an inactive physiotherapist has no start times'
);

-- Hours that start off the quarter, to tell the clock from the opening time

insert into public.physiotherapists (id, full_name, sort_order)
values ('00000000-0000-0000-0000-000000000704', 'Entra Aos Dez', 9);
insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
values ('00000000-0000-0000-0000-000000000704', 1, '09:10', '10:20');

select results_eq(
  $$
    select to_char(starts_at at time zone 'Europe/Lisbon', 'HH24:MI')
    from generate_series('2026-06-15 07:00+00'::timestamptz, '2026-06-15 12:00+00', interval '5 minutes') as starts_at
    where public.is_desk_bookable_start(
      '00000000-0000-0000-0000-000000000704', starts_at, 45, '2026-06-15 06:00+00'
    )
    order by starts_at
  $$,
  $$ values ('09:15'), ('09:30') $$,
  'starts follow the quarters of the clock, also when the hours do not'
);

delete from public.working_hours where physiotherapist_id = '00000000-0000-0000-0000-000000000704';
delete from public.physiotherapists where id = '00000000-0000-0000-0000-000000000704';

-- Booking, as reception. Dates count from today in Lisbon; now() does not move inside a transaction.

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000101", "role": "authenticated"}';

select is(pg_temp.attempt(accepted.appointment_start), 'Primeira Pessoa', accepted.description)
from (
  values
    (pg_temp.lisbon_start(1, '09:15'), 'a quarter hour the website never offers is accepted'),
    (pg_temp.lisbon_start(29, '09:00'), 'a day after the window of the website is accepted'),
    (pg_temp.lisbon_start(180, '12:15'), 'the last start of day 180 is accepted through the booking')
) as accepted (appointment_start, description);

select is(pg_temp.attempt(refused.appointment_start), 'slot_unavailable', refused.description)
from (
  values
    (pg_temp.lisbon_start(181, '09:00'), 'day 181 is refused through the booking'),
    (pg_temp.lisbon_start(0, '00:00'), 'a start in the past is refused through the booking'),
    (pg_temp.lisbon_start(1, '09:10'), 'a start off the quarter is refused through the booking'),
    (pg_temp.lisbon_start(1, '08:45'), 'a start before opening is refused through the booking'),
    (pg_temp.lisbon_start(1, '12:30'), 'an end after closing is refused through the booking'),
    ('infinity', 'an endless start is refused through the booking'),
    ('294276-12-31 23:45+00', 'the last start the database can store is refused through the booking'),
    (null, 'a missing start is refused through the booking')
) as refused (appointment_start, description);

select is(
  pg_temp.attempt(pg_temp.lisbon_start(1, '12:00'), service_id => '00000000-0000-0000-0000-000000000202'),
  'Primeira Pessoa',
  'a service that is not booked online can be booked at the desk'
);
select is(
  pg_temp.attempt(pg_temp.lisbon_start(1, '12:15'), service_id => '00000000-0000-0000-0000-000000000202'),
  'slot_unavailable',
  'the whole length of the service has to fit'
);
select is(
  pg_temp.attempt(pg_temp.lisbon_start(1, '10:00'), service_id => refused.service_id::uuid),
  'service_unavailable',
  refused.description
)
from (
  values
    ('00000000-0000-0000-0000-000000000203', 'an inactive service is refused'),
    ('00000000-0000-0000-0000-000000000204', 'a pack is refused'),
    ('00000000-0000-0000-0000-000000000299', 'an unknown service is refused'),
    (null, 'a missing service is refused')
) as refused (service_id, description);
select is(
  pg_temp.attempt(pg_temp.lisbon_start(1, '10:00'), physiotherapist_id => refused.physiotherapist_id::uuid),
  'physiotherapist_unavailable',
  refused.description
)
from (
  values
    ('00000000-0000-0000-0000-000000000703', 'an inactive physiotherapist is refused'),
    ('00000000-0000-0000-0000-000000000799', 'an unknown physiotherapist is refused')
) as refused (physiotherapist_id, description);

-- Other appointments and absences

select pg_temp.occupy(
  '00000000-0000-0000-0000-000000000701', pg_temp.lisbon_start(2, '10:00'), pg_temp.lisbon_start(2, '10:45'), 'confirmada'
);
select pg_temp.occupy(
  '00000000-0000-0000-0000-000000000701', pg_temp.lisbon_start(2, '12:00'), pg_temp.lisbon_start(2, '12:45'), 'cancelada'
);

select is(
  pg_temp.attempt(pg_temp.lisbon_start(2, neighbour.local_time::time)), neighbour.outcome, neighbour.description
)
from (
  values
    ('09:15', 'Primeira Pessoa', 'an appointment may end when the next one starts'),
    ('09:30', 'slot_unavailable', 'an appointment may not run into the next one'),
    ('10:00', 'slot_unavailable', 'a taken time is refused'),
    ('10:30', 'slot_unavailable', 'an appointment may not start inside another'),
    ('10:45', 'Primeira Pessoa', 'an appointment may start when another ends'),
    ('12:00', 'Primeira Pessoa', 'a cancelled appointment leaves its time free')
) as neighbour (local_time, outcome, description);

insert into public.time_off (physiotherapist_id, starts_at, ends_at)
values
  ('00000000-0000-0000-0000-000000000701', pg_temp.lisbon_start(3, '10:00'), pg_temp.lisbon_start(3, '11:00')),
  (null, pg_temp.lisbon_start(4, '00:00'), pg_temp.lisbon_start(5, '00:00'));

select is(
  pg_temp.attempt(pg_temp.lisbon_start(3, absence.local_time::time)), absence.outcome, absence.description
)
from (
  values
    ('09:15', 'Primeira Pessoa', 'an appointment may end when an absence starts'),
    ('09:30', 'slot_unavailable', 'an appointment may not run into an absence'),
    ('10:45', 'slot_unavailable', 'an appointment may not start during an absence'),
    ('11:00', 'Primeira Pessoa', 'an appointment may start when an absence ends')
) as absence (local_time, outcome, description);
select is(
  pg_temp.attempt(pg_temp.lisbon_start(4, '10:00')),
  'slot_unavailable',
  'an absence of the whole clinic refuses a named physiotherapist'
);
select is(
  pg_temp.attempt(pg_temp.lisbon_start(4, '10:00'), physiotherapist_id => null),
  'slot_unavailable',
  'an absence of the whole clinic refuses a booking with no preference'
);

-- No preference

select is(
  pg_temp.attempt(pg_temp.lisbon_start(1, '10:00'), physiotherapist_id => null),
  'Primeira Pessoa',
  'with no preference and no appointments that day the clinic order decides'
);
select is(
  pg_temp.attempt(pg_temp.lisbon_start(2, '11:00'), physiotherapist_id => null),
  'Segunda Pessoa',
  'with no preference the one with fewer appointments that day is booked'
);
select is(
  pg_temp.attempt(pg_temp.lisbon_start(3, '10:00'), physiotherapist_id => null),
  'Segunda Pessoa',
  'with no preference the absence of one leads to the other'
);

select pg_temp.occupy(
  '00000000-0000-0000-0000-000000000702', pg_temp.lisbon_start(2, '10:00'), pg_temp.lisbon_start(2, '10:45'), 'confirmada'
);
select is(
  pg_temp.attempt(pg_temp.lisbon_start(2, '11:00'), physiotherapist_id => null),
  'Primeira Pessoa',
  'cancelled appointments do not count, and a tie goes to the clinic order'
);
select is(
  pg_temp.attempt(pg_temp.lisbon_start(2, '10:00'), physiotherapist_id => null),
  'slot_unavailable',
  'with no preference a time when all are busy is refused'
);

-- Patients

select is(
  pg_temp.attempt(
    pg_temp.lisbon_start(1, '10:00'),
    patient_id => null,
    full_name => typed.full_name,
    phone => typed.phone,
    email => typed.email
  ),
  typed.outcome,
  typed.description
)
from (
  values
    ('Nova Pessoa', '913000001', null, 'Primeira Pessoa', 'a new patient with no email is accepted'),
    ('Nova Pessoa', '913000001', '', 'Primeira Pessoa', 'an empty email is no email'),
    ('Nova Pessoa', '913000001', 'nova@example.com', 'Primeira Pessoa', 'a new patient with an email is accepted'),
    ('Outra Pessoa', '912000001', null, 'Primeira Pessoa', 'a known phone with another name is a new patient'),
    ('José da Silva', '913000001', null, 'Primeira Pessoa', 'a known name with another phone is a new patient'),
    ('José da Silva', '912000001', null, 'patient_exists', 'the same phone and name is an existing patient'),
    ('  JOSE   da silva ', '912000001', null, 'patient_exists', 'accents, capitals and spaces do not hide an existing patient'),
    ('N', '913000001', null, 'invalid_details', 'a name of one letter is refused'),
    (repeat('a', 121), '913000001', null, 'invalid_details', 'a name of 121 characters is refused'),
    ('1234', '913000001', null, 'invalid_details', 'a name with no letters is refused'),
    ('   ', '913000001', null, 'invalid_details', 'a blank name is refused'),
    (null, '913000001', null, 'invalid_details', 'a missing name is refused'),
    ('Nova Pessoa', '213000001', null, 'invalid_details', 'a landline is refused'),
    ('Nova Pessoa', '913 000 001', null, 'invalid_details', 'a phone with spaces is refused'),
    ('Nova Pessoa', null, null, 'invalid_details', 'a missing phone is refused'),
    ('Nova Pessoa', '913000001', 'nova', 'invalid_details', 'an email with no at sign is refused'),
    ('Nova Pessoa', '913000001', 'nova pessoa@example.com', 'invalid_details', 'an email with a space is refused'),
    ('Nova Pessoa', '913000001', repeat('a', 250) || '@example.com', 'invalid_details', 'an email that is too long is refused'),
    (null, null, null, 'invalid_details', 'no patient at all is refused')
) as typed (full_name, phone, email, outcome, description);

select is(
  pg_temp.attempt(pg_temp.lisbon_start(1, '10:00'), full_name => 'José da Silva'),
  'invalid_details',
  'an existing patient and typed details together are refused'
);
select is(
  pg_temp.attempt(pg_temp.lisbon_start(1, '10:00'), patient_id => '00000000-0000-0000-0000-000000000599'),
  'patient_not_found',
  'an unknown patient is refused'
);
select is(
  pg_temp.attempt(
    pg_temp.lisbon_start(4, '10:00'), patient_id => null, full_name => 'Nova Pessoa', phone => '913000001'
  ),
  'slot_unavailable',
  'a time that is not free leaves no new patient behind'
);

create function pg_temp.duplicate_detail()
returns text
language plpgsql
as $$
declare
  detail text;
begin
  perform public.book_from_desk(
    '00000000-0000-0000-0000-000000000201', null, pg_temp.lisbon_start(1, '10:00'),
    null, 'Jose da Silva', '912000001', null
  );
  return 'booked';
exception
  when raise_exception then
    get stacked diagnostics detail = pg_exception_detail;
    return detail;
end
$$;

select is(
  pg_temp.duplicate_detail(),
  '00000000-0000-0000-0000-000000000501',
  'the refusal of a duplicate says only which patient it is'
);

-- One patient in two places

select pg_temp.occupy(
  '00000000-0000-0000-0000-000000000702',
  pg_temp.lisbon_start(5, '10:00'),
  pg_temp.lisbon_start(5, '10:45'),
  'confirmada',
  '00000000-0000-0000-0000-000000000501'
);

select is(
  pg_temp.attempt(pg_temp.lisbon_start(5, busy.local_time::time), physiotherapist_id => busy.physiotherapist_id::uuid),
  busy.outcome,
  busy.description
)
from (
  values
    ('10:00', '00000000-0000-0000-0000-000000000701', 'patient_already_booked', 'a patient is not booked twice at the same time'),
    ('10:00', null, 'patient_already_booked', 'booking again with no preference does not give the patient a second appointment'),
    ('09:30', '00000000-0000-0000-0000-000000000701', 'patient_already_booked', 'a patient is not booked into the start of another appointment'),
    ('09:15', '00000000-0000-0000-0000-000000000701', 'Primeira Pessoa', 'a patient may have an appointment that ends when the other starts'),
    ('10:45', '00000000-0000-0000-0000-000000000701', 'Primeira Pessoa', 'a patient may have an appointment that starts when the other ends')
) as busy (local_time, physiotherapist_id, outcome, description);

update public.appointments
set status = 'cancelada'
where patient_id = '00000000-0000-0000-0000-000000000501';

select is(
  pg_temp.attempt(pg_temp.lisbon_start(5, '10:00')),
  'Primeira Pessoa',
  'a cancelled appointment of the patient does not count'
);

-- What is stored, through each role

truncate public.appointments, public.time_off;

prepare book(timestamptz, uuid, text, text, text) as
  select reference ~ '^TP-[2-9A-HJKMNP-Z]{4}$', physiotherapist_id
  from public.book_from_desk(
    '00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000702', $1, $2, $3, $4, $5
  );

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000101", "role": "authenticated"}';

select results_eq(
  format(
    'execute book(%L, %L, null, null, null)',
    pg_temp.lisbon_start(6, '09:15'), '00000000-0000-0000-0000-000000000501'
  ),
  $$ values (true, '00000000-0000-0000-0000-000000000702'::uuid) $$,
  'rececao books for an existing patient'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000102", "role": "authenticated"}';

select results_eq(
  format(
    'execute book(%L, null, %L, %L, %L)',
    pg_temp.lisbon_start(6, '10:00'), ' Nova   Pessoa ', '913000001', ' nova@example.com '
  ),
  $$ values (true, '00000000-0000-0000-0000-000000000702'::uuid) $$,
  'admin books for a new patient'
);

reset role;

select results_eq(
  $$
    select
      patients.full_name,
      patients.phone,
      patients.email,
      appointments.starts_at,
      appointments.ends_at,
      appointments.status::text,
      appointments.source::text
    from public.appointments
    join public.patients on patients.id = appointments.patient_id
    order by appointments.starts_at
  $$,
  $$
    values
      ('José da Silva', '912000001', 'jose@example.com', pg_temp.lisbon_start(6, '09:15'), pg_temp.lisbon_start(6, '10:00'), 'confirmada', 'rececao'),
      ('Nova Pessoa', '913000001', 'nova@example.com', pg_temp.lisbon_start(6, '10:00'), pg_temp.lisbon_start(6, '10:45'), 'confirmada', 'rececao')
  $$,
  'both are confirmed, marked as made at the desk, and the existing patient is unchanged'
);

create function pg_temp.returned_appointment_is_stored()
returns boolean
language plpgsql
as $$
declare
  booking record;
begin
  select *
  into booking
  from public.book_from_desk(
    '00000000-0000-0000-0000-000000000201', null, pg_temp.lisbon_start(8, '09:00'),
    '00000000-0000-0000-0000-000000000501', null, null, null
  );
  return exists (
    select 1
    from public.appointments
    where appointments.id = booking.appointment_id
      and appointments.reference = booking.reference
      and appointments.physiotherapist_id = booking.physiotherapist_id
      and appointments.starts_at = pg_temp.lisbon_start(8, '09:00')
  );
end
$$;

select ok(
  pg_temp.returned_appointment_is_stored(),
  'the appointment returned is the one that was stored'
);

create temporary table appointments_before as select * from public.appointments;
create temporary table patients_before as select * from public.patients;

-- Who may not

create temporary table refused_calls (query text, function_name text);
insert into refused_calls (query, function_name)
values
  ($$ select public.is_desk_bookable_start(null, now(), 45, now()) $$, 'is_desk_bookable_start'),
  ($$ select public.physiotherapists_by_day_load('{}', now()) $$, 'physiotherapists_by_day_load'),
  ($$ select public.insert_confirmed_appointment(null, null, null, now(), now(), 'rececao') $$, 'insert_confirmed_appointment');
grant select on refused_calls to anon, authenticated;

create temporary table direct_insert (query text);
insert into direct_insert (query)
values (
  $$
    insert into public.appointments (physiotherapist_id, patient_id, service_id, starts_at, ends_at, source)
    values (
      '00000000-0000-0000-0000-000000000701',
      '00000000-0000-0000-0000-000000000501',
      '00000000-0000-0000-0000-000000000201',
      '2030-05-07 10:00+00',
      '2030-05-07 10:45+00',
      'rececao'
    )
  $$
);
grant select on direct_insert to authenticated;

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select throws_ok(
  format('execute book(%L, %L, null, null, null)', pg_temp.lisbon_start(9, '09:00'), '00000000-0000-0000-0000-000000000501'),
  '42501',
  'permission denied for function book_from_desk',
  'anon cannot book from the desk'
);
select throws_ok(
  $$ select * from public.search_patients('Silva') $$,
  '42501',
  'permission denied for function search_patients',
  'anon cannot search patients'
);
select throws_ok(
  query, '42501', 'permission denied for function ' || function_name, 'anon cannot execute ' || function_name
)
from refused_calls;

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000103", "role": "authenticated"}';

select throws_ok(
  format('execute book(%L, %L, null, null, null)', pg_temp.lisbon_start(9, '09:00'), '00000000-0000-0000-0000-000000000501'),
  '42501',
  'staff_only',
  'a signed-in user with no staff row cannot book from the desk'
);
select is_empty(
  $$ select * from public.search_patients('Silva') $$,
  'a signed-in user with no staff row finds no patients'
);
select throws_ok(
  query, '42501', 'permission denied for function ' || function_name, 'a signed-in user cannot execute ' || function_name
)
from refused_calls;

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000101", "role": "authenticated"}';
select throws_ok(
  (select query from direct_insert),
  '42501',
  'permission denied for table appointments',
  'rececao cannot go around the rules with a direct insert'
);
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000102", "role": "authenticated"}';
select throws_ok(
  (select query from direct_insert),
  '42501',
  'permission denied for table appointments',
  'admin cannot go around the rules with a direct insert'
);
reset role;

select results_eq(
  $$ select * from public.appointments order by id $$,
  $$ select * from appointments_before order by id $$,
  'no appointment changed after everyone without access tried'
);
select results_eq(
  $$ select * from public.patients order by id $$,
  $$ select * from patients_before order by id $$,
  'no patient changed after everyone without access tried'
);

-- Search

truncate public.appointments, public.patients;

insert into public.patients (full_name, phone, email)
values
  ('José António Silva', '912345678', 'jose@example.com'),
  ('Antónia Conceição', '936111222', null),
  ('Silvana Reis', '961222333', null),
  ('Cem% Real_Nome', '919999999', null);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000101", "role": "authenticated"}';

select is(
  (select coalesce(string_agg(found.full_name, ', '), 'nobody') from public.search_patients(search.typed) as found),
  search.expected,
  search.description
)
from (
  values
    ('jose', 'José António Silva', 'search ignores accents and capitals in the stored name'),
    ('CONCEIÇÃO', 'Antónia Conceição', 'search ignores accents and capitals in what is typed'),
    ('  silva   jose ', 'José António Silva', 'words are found in any order, whatever the spaces'),
    ('silva', 'Silvana Reis, José António Silva', 'names that start with what was typed come first'),
    ('antoni', 'Antónia Conceição, José António Silva', 'part of a name is enough'),
    ('jose reis', 'nobody', 'every word has to be in the name'),
    ('912 345 678', 'José António Silva', 'a phone is found with spaces'),
    ('+351 912-345-678', 'José António Silva', 'a phone is found with the country code'),
    ('00351912345678', 'José António Silva', 'a phone is found with 00351'),
    ('678', 'José António Silva', 'the last digits of a phone are enough'),
    ('jo', 'nobody', 'two characters search nothing'),
    ('j  o', 'nobody', 'spaces do not count as characters'),
    ('', 'nobody', 'nothing typed finds nothing'),
    (null, 'nobody', 'a missing text finds nothing'),
    ('%%%', 'nobody', 'a percent sign is text, not a pattern'),
    ('___', 'nobody', 'an underscore is text, not a pattern'),
    ('m% r', 'Cem% Real_Nome', 'a percent sign in a name is found'),
    ('.*a', 'nobody', 'a regular expression is text'),
    (''' or true --', 'nobody', 'a quote is text'),
    ('jose@example.com', 'nobody', 'the email is not searched')
) as search (typed, expected, description);

reset role;

insert into public.patients (full_name, phone)
select 'Repetida ' || lpad(place::text, 2, '0'), '96' || lpad(place::text, 7, '0')
from generate_series(1, 12) as place;

set local role authenticated;

select results_eq(
  $$ select full_name from public.search_patients('repetida') $$,
  $$ select 'Repetida 0' || place from generate_series(1, 8) as place $$,
  'at most 8 patients come back, in order'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000102", "role": "authenticated"}';
select isnt_empty($$ select * from public.search_patients('silva') $$, 'admin searches patients too');

reset role;

-- Replaced for this transaction only, to stand for a lost race: the check passes for everyone, so
-- only the insert finds out that the first choice is taken.
create or replace function public.is_desk_bookable_start(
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

insert into public.patients (id, full_name, phone)
values
  ('00000000-0000-0000-0000-000000000501', 'Quem Marca', '912000001'),
  ('00000000-0000-0000-0000-000000000502', 'Ocupa Agenda', '912000002');
select pg_temp.occupy(
  '00000000-0000-0000-0000-000000000701', pg_temp.lisbon_start(10, '09:00'), pg_temp.lisbon_start(10, '09:45'), 'confirmada'
);
select pg_temp.occupy(
  '00000000-0000-0000-0000-000000000702', pg_temp.lisbon_start(10, '10:00'), pg_temp.lisbon_start(10, '10:45'), 'confirmada'
);
select pg_temp.occupy(
  '00000000-0000-0000-0000-000000000702', pg_temp.lisbon_start(10, '11:00'), pg_temp.lisbon_start(10, '11:45'), 'confirmada'
);

select is(
  pg_temp.attempt(pg_temp.lisbon_start(10, '09:00'), physiotherapist_id => null),
  'Segunda Pessoa',
  'with no preference, losing the first choice to someone else leads to the next one'
);
select is(
  pg_temp.attempt(pg_temp.lisbon_start(10, '09:00')),
  'slot_unavailable',
  'a named physiotherapist taken after the check is refused although the other is free'
);

select pg_temp.occupy(
  '00000000-0000-0000-0000-000000000702', pg_temp.lisbon_start(10, '09:00'), pg_temp.lisbon_start(10, '09:45'), 'confirmada'
);
select is(
  pg_temp.attempt(
    pg_temp.lisbon_start(10, '09:00'),
    physiotherapist_id => null,
    patient_id => null,
    full_name => 'Nova Pessoa',
    phone => '913000001'
  ),
  'slot_unavailable',
  'when everyone is taken after the check nothing is stored, not even the new patient'
);

select * from finish();

rollback;
