begin;

select plan(68);

truncate
  public.physiotherapists,
  public.appointments,
  public.patients,
  public.services,
  public.working_hours,
  public.time_off;

create function pg_temp.id_of(number int)
returns uuid
language sql
immutable
as $$
  select ('00000000-0000-0000-0000-' || lpad(number::text, 12, '0'))::uuid
$$;

create function pg_temp.today()
returns date
language sql
stable
as $$
  select (now() at time zone 'Europe/Lisbon')::date
$$;

-- The day of the next March or October when Lisbon changes its clocks.
create function pg_temp.next_clock_change(change_month int)
returns date
language sql
stable
as $$
  select min(change_day)
  from (
    select last_of_month - extract(dow from last_of_month)::int as change_day
    from (
      select make_date(extract(year from pg_temp.today())::int + years_ahead, change_month, 31) as last_of_month
      from generate_series(0, 1) as years_ahead
    ) as month_end
  ) as sunday
  where change_day > pg_temp.today() + 7
$$;

insert into public.physiotherapists (id, full_name, active, sort_order)
values
  (pg_temp.id_of(701), 'Primeira Pessoa', true, 1),
  (pg_temp.id_of(702), 'Segunda Pessoa', true, 2),
  (pg_temp.id_of(703), 'Pessoa Inativa', false, 3);

insert into auth.users (id)
values (pg_temp.id_of(101)), (pg_temp.id_of(102)), (pg_temp.id_of(103));

insert into public.staff (id, full_name, role)
values
  (pg_temp.id_of(101), 'Rececionista de Teste', 'rececao'),
  (pg_temp.id_of(102), 'Administradora de Teste', 'admin');

insert into public.services (id, name, duration_minutes, price_cents)
values (pg_temp.id_of(201), 'Sessão de teste', 45, 3500);

insert into public.patients (id, full_name, phone)
values (pg_temp.id_of(501), 'Ana Teste', '912000001');

create function pg_temp.book(
  appointment_number int,
  starts_at timestamptz,
  physiotherapist_number int default 701,
  status public.appointment_status default 'confirmada'
)
returns void
language sql
security definer
as $$
  insert into public.appointments
    (id, physiotherapist_id, patient_id, service_id, starts_at, ends_at, status, source)
  values (
    pg_temp.id_of(appointment_number),
    pg_temp.id_of(physiotherapist_number),
    pg_temp.id_of(501),
    pg_temp.id_of(201),
    starts_at,
    starts_at + interval '45 minutes',
    status,
    'rececao'
  )
$$;

create function pg_temp.at(days_ahead int, local_time time)
returns timestamptz
language sql
stable
as $$
  select (pg_temp.today() + days_ahead + local_time) at time zone 'Europe/Lisbon'
$$;

create function pg_temp.add(
  absence_number int,
  physiotherapist_number int,
  first_offset int,
  last_offset int,
  reason text,
  start_time time default null,
  end_time time default null,
  confirmed_numbers int[] default '{}'
)
returns jsonb
language sql
as $$
  select public.add_time_off(
    pg_temp.id_of(absence_number),
    case when physiotherapist_number is not null then pg_temp.id_of(physiotherapist_number) end,
    pg_temp.today() + first_offset,
    pg_temp.today() + last_offset,
    start_time,
    end_time,
    reason,
    array(select pg_temp.id_of(number) from unnest(confirmed_numbers) as confirmed (number))
  )
$$;

create function pg_temp.affected(result jsonb)
returns setof int
language sql
as $$
  select right(item ->> 'id', 3)::int
  from jsonb_array_elements(result -> 'affected') as item
$$;

create function pg_temp.absence_count()
returns int
language sql
security definer
as $$
  select count(*)::int from public.time_off
$$;

select is_definer(
  'public', 'add_time_off',
  array['uuid', 'uuid', 'date', 'date', 'time without time zone', 'time without time zone', 'text', 'uuid[]'],
  'add_time_off is security definer'
);
select is_definer('public', 'remove_time_off', array['uuid'], 'remove_time_off is security definer');

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select throws_ok(
  $$ select public.add_time_off(gen_random_uuid(), null, current_date, current_date, null, null, 'Outro', '{}') $$,
  '42501',
  'permission denied for function add_time_off',
  'a visitor cannot add time off'
);
select throws_ok(
  $$ select public.remove_time_off(gen_random_uuid()) $$,
  '42501',
  'permission denied for function remove_time_off',
  'a visitor cannot remove time off'
);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000103", "role": "authenticated"}';

select throws_ok(
  $$ select pg_temp.add(801, 701, 10, 10, 'Outro') $$,
  '42501',
  'staff_only',
  'a user with no staff row cannot add time off'
);
select throws_ok(
  $$ select public.remove_time_off(pg_temp.id_of(801)) $$,
  '42501',
  'staff_only',
  'a user with no staff row cannot remove time off'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000101", "role": "authenticated"}';

select throws_ok(refused.statement, 'P0001', refused.error, refused.description)
from (
  values
    ($$ select pg_temp.add(801, null, 10, 10, 'Férias') $$, 'invalid_details', 'the clinic does not take a personal reason'),
    ($$ select pg_temp.add(801, null, 10, 10, 'Formação') $$, 'invalid_details', 'the clinic is not in training'),
    ($$ select pg_temp.add(801, 701, 10, 10, 'Feriado') $$, 'invalid_details', 'a person does not take a clinic reason'),
    ($$ select pg_temp.add(801, 701, 10, 10, 'Doença') $$, 'invalid_details', 'free text is not a reason'),
    ($$ select pg_temp.add(801, 701, 10, 10, null) $$, 'invalid_details', 'a reason is required'),
    ($$ select pg_temp.add(801, 701, 10, 10, 'Outro', '10:00') $$, 'invalid_details', 'one time needs the other'),
    ($$ select pg_temp.add(801, 701, 10, 11, 'Outro', '10:00', '12:00') $$, 'invalid_details', 'times are for a single day'),
    ($$ select pg_temp.add(801, 701, 10, 10, 'Outro', '10:10', '12:00') $$, 'invalid_details', 'a start off the quarter hour'),
    ($$ select pg_temp.add(801, 701, 10, 10, 'Outro', '10:00', '12:00:30') $$, 'invalid_details', 'an end off the quarter hour'),
    ($$ select pg_temp.add(801, 701, 10, 10, 'Outro', '10:00', '24:00') $$, 'invalid_details', 'a time past the day'),
    ($$ select pg_temp.add(801, 701, 11, 10, 'Outro') $$, 'last_day_before_first', 'the last day before the first'),
    ($$ select pg_temp.add(801, 701, 10, 10, 'Outro', '10:00', '10:00') $$, 'end_before_start', 'an end that is not after the start'),
    ($$ select pg_temp.add(801, 701, -1, 10, 'Outro') $$, 'first_day_in_the_past', 'a first day before today'),
    ($$ select pg_temp.add(801, 701, 366, 366, 'Outro') $$, 'too_far_ahead', 'a first day more than 365 days ahead'),
    ($$ select pg_temp.add(801, 701, 10, 190, 'Outro') $$, 'too_long', 'more than 180 days'),
    ($$ select pg_temp.add(801, 703, 10, 10, 'Outro') $$, 'physiotherapist_unavailable', 'an inactive physiotherapist'),
    ($$ select pg_temp.add(801, 799, 10, 10, 'Outro') $$, 'physiotherapist_unavailable', 'an unknown physiotherapist')
) as refused (statement, error, description);

select case
  when (now() at time zone 'Europe/Lisbon')::time > '00:15' then
    throws_ok(
      $$ select pg_temp.add(801, 701, 0, 0, 'Outro', '00:00', '00:15') $$,
      'P0001',
      'already_over',
      'hours of today that have passed'
    )
  else skip('the first quarter hour of the day has not passed yet', 1)
end;

select is(pg_temp.absence_count(), 0, 'nothing refused was saved');

select is(
  pg_temp.add(accepted.number, accepted.physiotherapist, accepted.day, accepted.day, accepted.reason),
  '{"saved": true}'::jsonb,
  'accepts the reason ' || accepted.reason
)
from (
  values
    (811, 701, 101, 'Férias'),
    (812, 701, 102, 'Formação'),
    (813, 701, 103, 'Outro'),
    (814, null, 104, 'Feriado'),
    (815, null, 105, 'Férias da clínica'),
    (816, null, 106, 'Outro')
) as accepted (number, physiotherapist, day, reason);

select results_eq(
  $$ select starts_at, ends_at, reason, physiotherapist_id from public.time_off where id = pg_temp.id_of(811) $$,
  $$ values (pg_temp.at(101, '00:00'), pg_temp.at(102, '00:00'), 'Férias', pg_temp.id_of(701)) $$,
  'a day off is the whole Lisbon day of that physiotherapist'
);

select is(
  pg_temp.add(817, 701, 107, 107, 'Outro', '14:30', '19:30'),
  '{"saved": true}'::jsonb,
  'accepts two times of one day'
);
select results_eq(
  $$ select starts_at, ends_at from public.time_off where id = pg_temp.id_of(817) $$,
  $$ values (pg_temp.at(107, '14:30'), pg_temp.at(107, '19:30')) $$,
  'the times are Lisbon times'
);

select is(
  pg_temp.add(818, 701, 365, 365, 'Outro'),
  '{"saved": true}'::jsonb,
  'the first day may be 365 days ahead'
);
select is(
  pg_temp.add(819, 702, 10, 189, 'Outro'),
  '{"saved": true}'::jsonb,
  'an absence may last 180 days'
);

select throws_ok(
  $$ select pg_temp.add(820, 701, 101, 101, 'Outro') $$,
  'P0001',
  'time_off_exists',
  'the same person and times again is refused, whatever the reason'
);
select throws_ok(
  $$ select pg_temp.add(820, null, 104, 104, 'Outro') $$,
  'P0001',
  'time_off_exists',
  'the same closure again is refused'
);
select is(
  pg_temp.add(820, 702, 101, 101, 'Férias'),
  '{"saved": true}'::jsonb,
  'another person may be away at the same time'
);
select is(
  pg_temp.add(821, null, 101, 101, 'Feriado'),
  '{"saved": true}'::jsonb,
  'the clinic may close over the absence of one person'
);
select is(
  pg_temp.add(822, 701, 100, 103, 'Férias'),
  '{"saved": true}'::jsonb,
  'absences may overlap'
);

create temporary table saved_count as select pg_temp.absence_count() as total;
grant select on saved_count to authenticated;

select is(
  pg_temp.add(811, 701, 101, 101, 'Férias'),
  '{"saved": true}'::jsonb,
  'a second try of a save that got through counts as saved'
);
select is(pg_temp.absence_count(), (select total from saved_count), 'and adds nothing');
select throws_ok(
  $$ select pg_temp.add(811, 701, 120, 120, 'Férias') $$,
  'P0001',
  'time_off_already_saved',
  'the id of a saved absence cannot be used for another one'
);

select pg_temp.book(601, pg_temp.at(20, '10:00'));
select pg_temp.book(602, pg_temp.at(21, '18:00'));
select pg_temp.book(603, pg_temp.at(20, '10:00'), 702);
select pg_temp.book(604, pg_temp.at(20, '11:00'), 701, 'cancelada');
select pg_temp.book(605, pg_temp.at(20, '12:00'), 701, 'concluida');
select pg_temp.book(606, pg_temp.at(20, '13:00'), 701, 'faltou');
select pg_temp.book(607, pg_temp.at(22, '10:00'));

create temporary table appointments_before as select * from public.appointments;
grant select on appointments_before to authenticated;

select results_eq(
  $$ select pg_temp.affected(pg_temp.add(830, 701, 20, 21, 'Férias')) $$,
  $$ values (601), (602) $$,
  'warns about the confirmed appointments of that physiotherapist, in time order'
);
select is(
  pg_temp.add(830, 701, 20, 21, 'Férias') -> 'affected' -> 0,
  jsonb_build_object(
    'id', pg_temp.id_of(601),
    'starts_at', pg_temp.at(20, '10:00'),
    'physiotherapist_id', pg_temp.id_of(701),
    'patient_name', 'Ana Teste'
  ),
  'with what the warning shows'
);
select is(pg_temp.absence_count(), (select total from saved_count), 'and saves nothing');
select results_eq(
  $$ select pg_temp.affected(pg_temp.add(830, null, 20, 20, 'Feriado')) order by 1 $$,
  $$ values (601), (603) $$,
  'a closure warns about the appointments of everyone'
);
select is(
  pg_temp.add(831, 701, 23, 23, 'Outro'),
  '{"saved": true}'::jsonb,
  'a day with no appointment is saved with no warning'
);
select results_eq(
  $$ select pg_temp.affected(pg_temp.add(832, 701, 20, 20, 'Outro', '10:30', '10:45')) $$,
  $$ values (601) $$,
  'an appointment that only overlaps is affected'
);
select is(
  pg_temp.add(833, 701, 20, 20, 'Outro', '10:45', '11:00'),
  '{"saved": true}'::jsonb,
  'an appointment that ends when the absence starts is not'
);

select pg_temp.book(608, pg_temp.at(21, '09:00'));

select results_eq(
  $$ select pg_temp.affected(pg_temp.add(830, 701, 20, 21, 'Férias', null, null, '{601,602}')) $$,
  $$ values (601), (608), (602) $$,
  'an appointment booked after the warning shows a new one'
);
select results_eq(
  $$ select pg_temp.affected(pg_temp.add(830, 701, 20, 21, 'Férias', null, null, '{601,602,603,608}')) $$,
  $$ values (601), (608), (602) $$,
  'a set with one too many is not the set warned about'
);
select is(
  pg_temp.add(830, 701, 20, 21, 'Férias', null, null, '{608,602,601}'),
  '{"saved": true}'::jsonb,
  'saves once the appointments confirmed are the affected ones'
);
select results_eq(
  $$ select * from public.appointments where id in (select id from appointments_before) order by id $$,
  $$ select * from appointments_before order by id $$,
  'the appointments stay as they were'
);

select pg_temp.book(609, now() - interval '2 hours');
select pg_temp.book(610, now() + interval '2 hours');

select results_eq(
  $$ select pg_temp.affected(pg_temp.add(834, 701, 0, 1, 'Outro')) $$,
  $$ values (610) $$,
  'an appointment that has started is not warned about'
);

select lives_ok(
  $$ select public.remove_time_off(pg_temp.id_of(811)) $$,
  'reception removes an absence'
);
select is_empty(
  $$ select id from public.time_off where id = pg_temp.id_of(811) $$,
  'and it is gone'
);
select lives_ok(
  $$ select public.remove_time_off(pg_temp.id_of(811)) $$,
  'removing one that is gone counts as removed'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000102", "role": "authenticated"}';

select is(
  pg_temp.add(840, 702, 200, 200, 'Formação'),
  '{"saved": true}'::jsonb,
  'the admin adds time off too'
);
select isnt_empty(
  $$
    select 1
    from public.physiotherapist_busy_intervals(pg_temp.at(200, '00:00'), pg_temp.at(201, '00:00'))
    where physiotherapist_id = pg_temp.id_of(702)
  $$,
  'online availability sees it at once'
);
select lives_ok(
  $$ select public.remove_time_off(pg_temp.id_of(840)) $$,
  'the admin removes it'
);
select is_empty(
  $$ select 1 from public.physiotherapist_busy_intervals(pg_temp.at(200, '00:00'), pg_temp.at(201, '00:00')) $$,
  'and the day is free again'
);

-- So that no appointment falls inside the days saved below, whenever the clocks next change.
reset role;
update public.appointments set status = 'cancelada';
set local role authenticated;

select is(
  pg_temp.add(
    850, 702,
    pg_temp.next_clock_change(3) - 7 - pg_temp.today(),
    pg_temp.next_clock_change(3) - pg_temp.today(),
    'Outro'
  ),
  '{"saved": true}'::jsonb,
  'saves days across the spring change'
);
select is(
  (select ends_at - starts_at from public.time_off where id = pg_temp.id_of(850)),
  interval '191 hours',
  'eight days with the clocks going forward are an hour short'
);
select is(
  pg_temp.add(
    851, 702,
    pg_temp.next_clock_change(10) - 7 - pg_temp.today(),
    pg_temp.next_clock_change(10) - pg_temp.today(),
    'Outro'
  ),
  '{"saved": true}'::jsonb,
  'saves days across the autumn change'
);
select is(
  (select ends_at - starts_at from public.time_off where id = pg_temp.id_of(851)),
  interval '193 hours',
  'eight days with the clocks going back are an hour longer'
);

select case
  when pg_temp.next_clock_change(3) <= pg_temp.today() + 365 then
    throws_ok(
      $$
        select pg_temp.add(
          852, 702,
          pg_temp.next_clock_change(3) - pg_temp.today(),
          pg_temp.next_clock_change(3) - pg_temp.today(),
          'Outro', '01:45', '02:00'
        )
      $$,
      'P0001',
      'end_before_start',
      'times that do not exist on the day the clocks go forward are refused'
    )
  else skip('the next spring change is more than 365 days ahead', 1)
end;

select * from finish();

rollback;
