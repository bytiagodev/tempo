begin;

select plan(67);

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

insert into public.services (id, name, duration_minutes, price_cents)
values ('00000000-0000-0000-0000-000000000201', 'Sessão de teste', 45, 3500);

insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
select physiotherapists.id, weekday, '09:00', '13:00'
from public.physiotherapists
cross join generate_series(1, 7) as weekday;

insert into public.patients (id, full_name, phone)
values
  ('00000000-0000-0000-0000-000000000501', 'Ana Teste', '912000001'),
  ('00000000-0000-0000-0000-000000000502', 'Ocupa Agenda', '912000002');

create function pg_temp.lisbon_start(days_from_today int, local_time time)
returns timestamptz
language sql
stable
as $$
  select (
    (now() at time zone 'Europe/Lisbon')::date + days_from_today + local_time
  ) at time zone 'Europe/Lisbon'
$$;

create function pg_temp.add_appointment(
  physiotherapist_id uuid,
  starts_at timestamptz,
  status text default 'confirmada',
  patient_id uuid default '00000000-0000-0000-0000-000000000502',
  length interval default '45 minutes'
)
returns uuid
language sql
as $$
  insert into public.appointments
    (physiotherapist_id, patient_id, service_id, starts_at, ends_at, status, source)
  values (
    $1,
    $4,
    '00000000-0000-0000-0000-000000000201',
    $2,
    $2 + $5,
    $3::public.appointment_status,
    'online'
  )
  returning id
$$;

-- Creates Ana's appointment, tries to move it, reports what happened and takes everything back.
create function pg_temp.attempt(
  new_start timestamptz,
  requested_physiotherapist_id uuid default '00000000-0000-0000-0000-000000000701',
  current_start timestamptz default pg_temp.lisbon_start(2, '09:00'),
  current_physiotherapist_id uuid default '00000000-0000-0000-0000-000000000701',
  expected_start timestamptz default null,
  expected_physiotherapist_id uuid default null,
  current_status text default 'confirmada'
)
returns text
language plpgsql
as $$
declare
  appointment_id uuid;
  returned_physiotherapist_id uuid;
  stored public.appointments%rowtype;
  outcome text;
begin
  appointment_id := pg_temp.add_appointment(
    current_physiotherapist_id,
    current_start,
    current_status,
    '00000000-0000-0000-0000-000000000501'
  );

  begin
    returned_physiotherapist_id := public.move_appointment(
      appointment_id,
      coalesce(expected_start, current_start),
      coalesce(expected_physiotherapist_id, current_physiotherapist_id),
      new_start,
      requested_physiotherapist_id
    );
    select * into stored from public.appointments where id = appointment_id;
    select full_name into outcome from public.physiotherapists where id = returned_physiotherapist_id;
    if stored.starts_at <> new_start
      or stored.ends_at <> new_start + interval '45 minutes'
      or stored.physiotherapist_id <> returned_physiotherapist_id
      or stored.status <> 'confirmada'
    then
      outcome := outcome || ', but the row does not say so';
    end if;
    raise exception 'undone';
  exception
    when raise_exception then
      if sqlerrm <> 'undone' then
        select * into stored from public.appointments where id = appointment_id;
        outcome := sqlerrm;
        if stored.starts_at <> current_start
          or stored.physiotherapist_id <> current_physiotherapist_id
          or stored.status <> current_status::public.appointment_status
        then
          outcome := outcome || ', but the appointment changed';
        end if;
      end if;
  end;

  delete from public.appointments where id = appointment_id;
  return outcome;
end
$$;

-- Shape

select is_definer(
  'public',
  'move_appointment',
  array['uuid', 'timestamp with time zone', 'uuid', 'timestamp with time zone', 'uuid'],
  'move_appointment is security definer'
);
select is(
  (
    select count(*)::int
    from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname in (
        'move_appointment',
        'is_desk_start_within_hours',
        'is_desk_bookable_start',
        'physiotherapists_by_day_load'
      )
      and 'search_path=""' = any (proconfig)
  ),
  4,
  'the functions exist once each and run with an empty search_path'
);
select is(
  pg_get_function_arguments(
    'public.move_appointment(uuid, timestamptz, uuid, timestamptz, uuid)'::regprocedure
  ),
  'target_appointment_id uuid, expected_start timestamp with time zone, expected_physiotherapist_id uuid, new_start timestamp with time zone, requested_physiotherapist_id uuid',
  'the backoffice calls move_appointment with these argument names'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000101", "role": "authenticated"}';

-- Where an appointment can go. Ana is with Primeira Pessoa in 2 days at 09:00, for 45 minutes.

select is(pg_temp.attempt(moved.new_start, moved.physiotherapist_id::uuid), moved.outcome, moved.description)
from (
  values
    (pg_temp.lisbon_start(2, '11:00'), '00000000-0000-0000-0000-000000000701', 'Primeira Pessoa', 'another time of the same day'),
    (pg_temp.lisbon_start(5, '09:00'), '00000000-0000-0000-0000-000000000701', 'Primeira Pessoa', 'another day'),
    (pg_temp.lisbon_start(2, '09:00'), '00000000-0000-0000-0000-000000000702', 'Segunda Pessoa', 'another physiotherapist at the same time'),
    (pg_temp.lisbon_start(7, '10:15'), '00000000-0000-0000-0000-000000000702', 'Segunda Pessoa', 'day, time and physiotherapist at once'),
    (pg_temp.lisbon_start(2, '09:15'), '00000000-0000-0000-0000-000000000701', 'Primeira Pessoa', '15 minutes later, over itself'),
    (pg_temp.lisbon_start(180, '12:15'), '00000000-0000-0000-0000-000000000701', 'Primeira Pessoa', 'the last start of day 180'),
    (pg_temp.lisbon_start(181, '09:00'), '00000000-0000-0000-0000-000000000701', 'slot_unavailable', 'day 181'),
    (pg_temp.lisbon_start(0, '00:00'), '00000000-0000-0000-0000-000000000701', 'slot_unavailable', 'a start in the past'),
    (now(), '00000000-0000-0000-0000-000000000701', 'slot_unavailable', 'a start equal to now'),
    (pg_temp.lisbon_start(3, '09:10'), '00000000-0000-0000-0000-000000000701', 'slot_unavailable', 'a start off the quarter'),
    (pg_temp.lisbon_start(3, '08:45'), '00000000-0000-0000-0000-000000000701', 'slot_unavailable', 'a start before opening'),
    (pg_temp.lisbon_start(3, '12:30'), '00000000-0000-0000-0000-000000000701', 'slot_unavailable', 'an end after closing'),
    ('infinity', '00000000-0000-0000-0000-000000000701', 'slot_unavailable', 'an endless start'),
    (null, '00000000-0000-0000-0000-000000000701', 'slot_unavailable', 'a missing start'),
    (pg_temp.lisbon_start(2, '09:00'), '00000000-0000-0000-0000-000000000701', 'appointment_unchanged', 'the same time with the same person'),
    (pg_temp.lisbon_start(3, '09:00'), '00000000-0000-0000-0000-000000000703', 'physiotherapist_unavailable', 'an inactive physiotherapist'),
    (pg_temp.lisbon_start(3, '09:00'), '00000000-0000-0000-0000-000000000999', 'physiotherapist_unavailable', 'an unknown physiotherapist')
) as moved (new_start, physiotherapist_id, outcome, description);

select is(
  pg_temp.attempt(
    pg_temp.lisbon_start(2, '09:45'),
    current_start => pg_temp.lisbon_start(2, '10:00')
  ),
  'Primeira Pessoa',
  '15 minutes earlier, over itself'
);
select is(
  pg_temp.attempt(
    pg_temp.lisbon_start(3, '09:00'),
    current_physiotherapist_id => '00000000-0000-0000-0000-000000000703',
    requested_physiotherapist_id => '00000000-0000-0000-0000-000000000703'
  ),
  'physiotherapist_unavailable',
  'nothing moves to a day of someone who is no longer active, not even their own'
);
select is(
  pg_temp.attempt(
    pg_temp.lisbon_start(3, '09:00'),
    current_physiotherapist_id => '00000000-0000-0000-0000-000000000703',
    requested_physiotherapist_id => '00000000-0000-0000-0000-000000000702'
  ),
  'Segunda Pessoa',
  'an appointment of someone who is no longer active can be given to another'
);

-- Who is in the way: an appointment of day 4 at 10:00 with Primeira Pessoa

create temporary table blocker as
  select pg_temp.add_appointment(
    '00000000-0000-0000-0000-000000000701', pg_temp.lisbon_start(4, '10:00')
  ) as id;

select is(pg_temp.attempt(pg_temp.lisbon_start(4, '10:00')), 'slot_unavailable', 'the time of another appointment');
select is(pg_temp.attempt(pg_temp.lisbon_start(4, '09:30')), 'slot_unavailable', 'an end inside another appointment');
select is(pg_temp.attempt(pg_temp.lisbon_start(4, '09:15')), 'Primeira Pessoa', 'ending when another starts');
select is(pg_temp.attempt(pg_temp.lisbon_start(4, '10:45')), 'Primeira Pessoa', 'starting when another ends');
select is(
  pg_temp.attempt(pg_temp.lisbon_start(4, '10:00'), '00000000-0000-0000-0000-000000000702'),
  'Segunda Pessoa',
  'the appointments of one physiotherapist do not block another'
);

update public.appointments set status = 'concluida' where id = (select id from blocker);
select is(pg_temp.attempt(pg_temp.lisbon_start(4, '10:00')), 'slot_unavailable', 'a recorded appointment still takes its time');
update public.appointments set status = 'cancelada' where id = (select id from blocker);
select is(pg_temp.attempt(pg_temp.lisbon_start(4, '10:00')), 'Primeira Pessoa', 'a cancelled appointment leaves the time free');

insert into public.time_off (physiotherapist_id, starts_at, ends_at, reason)
values
  ('00000000-0000-0000-0000-000000000701', pg_temp.lisbon_start(6, '10:00'), pg_temp.lisbon_start(6, '11:00'), 'Formação'),
  (null, pg_temp.lisbon_start(8, '00:00'), pg_temp.lisbon_start(9, '00:00'), 'Feriado');

select is(pg_temp.attempt(pg_temp.lisbon_start(6, '10:30')), 'slot_unavailable', 'an absence of that physiotherapist');
select is(
  pg_temp.attempt(pg_temp.lisbon_start(6, '10:30'), '00000000-0000-0000-0000-000000000702'),
  'Segunda Pessoa',
  'an absence of someone else does not block'
);
select is(
  pg_temp.attempt(pg_temp.lisbon_start(8, '10:00'), '00000000-0000-0000-0000-000000000702'),
  'slot_unavailable',
  'a day the whole clinic is closed'
);

-- The patient cannot be in two places

create temporary table other_appointment_of_ana as
  select pg_temp.add_appointment(
    '00000000-0000-0000-0000-000000000702',
    pg_temp.lisbon_start(10, '10:00'),
    patient_id => '00000000-0000-0000-0000-000000000501'
  ) as id;

select is(
  pg_temp.attempt(pg_temp.lisbon_start(10, '10:30')),
  'patient_already_booked',
  'the patient has another appointment at that time, with someone else'
);
select is(pg_temp.attempt(pg_temp.lisbon_start(10, '10:45')), 'Primeira Pessoa', 'right after it is fine');
update public.appointments set status = 'cancelada' where id = (select id from other_appointment_of_ana);
select is(pg_temp.attempt(pg_temp.lisbon_start(10, '10:30')), 'Primeira Pessoa', 'a cancelled one does not count');

-- What can be moved

select is(
  pg_temp.attempt(pg_temp.lisbon_start(3, '09:00'), current_status => refused.status),
  'status_changed',
  'an appointment that is ' || refused.status || ' is not moved'
)
from (values ('cancelada'), ('concluida'), ('faltou')) as refused (status);

select is(
  pg_temp.attempt(pg_temp.lisbon_start(3, '09:00'), current_start => now()),
  'appointment_started',
  'an appointment that starts now has started'
);
select is(
  pg_temp.attempt(pg_temp.lisbon_start(3, '09:00'), current_start => now() - interval '1 day'),
  'appointment_started',
  'a past appointment is not moved'
);
select is(
  pg_temp.attempt(pg_temp.lisbon_start(3, '09:00'), current_start => now() + interval '1 microsecond'),
  'Primeira Pessoa',
  'an appointment about to start can still be moved'
);
select is(
  pg_temp.attempt(pg_temp.lisbon_start(3, '09:00'), expected_start => pg_temp.lisbon_start(2, '09:15')),
  'appointment_changed',
  'a move based on an old time is refused'
);
select is(
  pg_temp.attempt(
    pg_temp.lisbon_start(3, '09:00'),
    expected_physiotherapist_id => '00000000-0000-0000-0000-000000000702'
  ),
  'appointment_changed',
  'a move based on an old physiotherapist is refused'
);
select is(
  pg_temp.attempt(
    pg_temp.lisbon_start(3, '09:00'),
    current_start => now() - interval '1 day',
    expected_start => pg_temp.lisbon_start(2, '09:00')
  ),
  'appointment_changed',
  'someone else moving it is said before anything about its new time'
);
select throws_ok(
  format(
    'select public.move_appointment(%L, null, null, %L, null)',
    pg_temp.add_appointment('00000000-0000-0000-0000-000000000701', pg_temp.lisbon_start(20, '09:00')),
    pg_temp.lisbon_start(21, '09:00')
  ),
  'P0001',
  'appointment_changed',
  'saying nothing about what was on screen is refused'
);
select throws_ok(
  format(
    'select public.move_appointment(%L, now(), %L, %L, null)',
    '00000000-0000-0000-0000-000000000999',
    '00000000-0000-0000-0000-000000000701',
    pg_temp.lisbon_start(3, '09:00')
  ),
  'P0001',
  'appointment_not_found',
  'an unknown appointment'
);

-- No preference. Primeira Pessoa has one appointment on day 12 and Segunda Pessoa none.

select pg_temp.add_appointment('00000000-0000-0000-0000-000000000701', pg_temp.lisbon_start(12, '12:00'));

select is(
  pg_temp.attempt(pg_temp.lisbon_start(12, '09:00'), null),
  'Segunda Pessoa',
  'with no preference, whoever has fewer appointments that day'
);
select is(
  pg_temp.attempt(pg_temp.lisbon_start(13, '09:00'), null),
  'Primeira Pessoa',
  'a tie goes by the order of the clinic'
);
select pg_temp.add_appointment('00000000-0000-0000-0000-000000000702', pg_temp.lisbon_start(14, '12:00'));
select is(
  pg_temp.attempt(
    pg_temp.lisbon_start(14, '09:15'), null, current_start => pg_temp.lisbon_start(14, '09:00')
  ),
  'Primeira Pessoa',
  'the appointment being moved does not count against its own physiotherapist'
);
select is(
  pg_temp.attempt(pg_temp.lisbon_start(2, '09:00'), null),
  'Segunda Pessoa',
  'no preference at the same time gives the appointment to someone else'
);
select pg_temp.add_appointment('00000000-0000-0000-0000-000000000702', pg_temp.lisbon_start(2, '09:00'));
select is(
  pg_temp.attempt(pg_temp.lisbon_start(2, '09:00'), null),
  'appointment_unchanged',
  'no preference at the same time with nobody else free changes nothing'
);
select pg_temp.add_appointment('00000000-0000-0000-0000-000000000701', pg_temp.lisbon_start(15, '09:00'));
select pg_temp.add_appointment('00000000-0000-0000-0000-000000000702', pg_temp.lisbon_start(15, '09:00'));
select is(
  pg_temp.attempt(pg_temp.lisbon_start(15, '09:00'), null),
  'slot_unavailable',
  'no preference with everyone taken'
);

-- Clock changes: the same hour on the Lisbon clock on the other side of the next change

create temporary table next_clock_change as
  select day_offset
  from generate_series(2, 179) as day_offset
  where (pg_temp.lisbon_start(day_offset + 1, '12:00') - pg_temp.lisbon_start(day_offset, '12:00'))
    <> interval '24 hours'
  limit 1;

select case
  when (select day_offset from next_clock_change) is null
    then skip('no clock change in the days that can be booked', 1)
  else is(
    pg_temp.attempt(pg_temp.lisbon_start((select day_offset from next_clock_change) + 1, '09:00')),
    'Primeira Pessoa',
    'an appointment moved across a clock change keeps its length and its Lisbon hour'
  )
end;

-- It stays the same appointment

create temporary table kept as
  select pg_temp.add_appointment(
    '00000000-0000-0000-0000-000000000701',
    pg_temp.lisbon_start(30, '09:00'),
    patient_id => '00000000-0000-0000-0000-000000000501',
    length => '75 minutes'
  ) as id;
create temporary table kept_before as
  select * from public.appointments where id = (select id from kept);

grant select on kept to authenticated;

set local role authenticated;
select is(
  public.move_appointment(
    (select id from kept),
    pg_temp.lisbon_start(30, '09:00'),
    '00000000-0000-0000-0000-000000000701',
    pg_temp.lisbon_start(31, '10:00'),
    '00000000-0000-0000-0000-000000000702'
  ),
  '00000000-0000-0000-0000-000000000702'::uuid,
  'reception moves an appointment'
);
reset role;
select results_eq(
  $$
    select appointments.reference, appointments.patient_id, appointments.service_id,
      appointments.source, appointments.status, appointments.created_at
    from public.appointments where id = (select id from kept)
  $$,
  $$ select reference, patient_id, service_id, source, status, created_at from kept_before $$,
  'the reference, patient, service, source and status stay'
);
select is(
  (select ends_at - starts_at from public.appointments where id = (select id from kept)),
  interval '75 minutes',
  'the length stays the one it was booked with, whatever the service says now'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000102", "role": "authenticated"}';
set local role authenticated;
select lives_ok(
  format(
    'select public.move_appointment(%L, %L, %L, %L, null)',
    (select id from kept),
    pg_temp.lisbon_start(31, '10:00'),
    '00000000-0000-0000-0000-000000000702',
    pg_temp.lisbon_start(32, '10:00')
  ),
  'admin moves an appointment'
);
reset role;

-- Who may not

create temporary table appointments_before as select * from public.appointments;

create temporary table move_call as
  select format(
    'select public.move_appointment(%L, %L, %L, %L, null)',
    (select id from kept),
    pg_temp.lisbon_start(32, '10:00'),
    (select physiotherapist_id from public.appointments where id = (select id from kept)),
    pg_temp.lisbon_start(33, '10:00')
  ) as query;
create temporary table direct_update as
  select 'update public.appointments set starts_at = starts_at + interval ''1 day'', ends_at = ends_at + interval ''1 day''' as query;
create temporary table internal_calls (query text, function_name text);
insert into internal_calls
values
  ($$ select public.is_desk_start_within_hours(null, now(), 45, now()) $$, 'is_desk_start_within_hours'),
  ($$ select public.physiotherapists_by_day_load('{}', now(), null) $$, 'physiotherapists_by_day_load');
grant select on move_call, direct_update, internal_calls to anon, authenticated;

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select throws_ok(
  (select query from move_call),
  '42501',
  'permission denied for function move_appointment',
  'anon cannot move an appointment'
);
select throws_ok(
  query, '42501', 'permission denied for function ' || function_name, 'anon cannot execute ' || function_name
)
from internal_calls;

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000103", "role": "authenticated"}';

select throws_ok(
  (select query from move_call),
  '42501',
  'staff_only',
  'a signed-in user with no staff row cannot move an appointment'
);
select throws_ok(
  query, '42501', 'permission denied for function ' || function_name, 'a signed-in user cannot execute ' || function_name
)
from internal_calls;

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000101", "role": "authenticated"}';
select throws_ok(
  (select query from direct_update),
  '42501',
  'permission denied for table appointments',
  'rececao cannot go around the rules with a direct update'
);
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000102", "role": "authenticated"}';
select throws_ok(
  (select query from direct_update),
  '42501',
  'permission denied for table appointments',
  'admin cannot go around the rules with a direct update'
);
reset role;

select results_eq(
  $$ select * from public.appointments order by id $$,
  $$ select * from appointments_before order by id $$,
  'no appointment changed after everyone without access tried'
);

select * from finish();

rollback;
