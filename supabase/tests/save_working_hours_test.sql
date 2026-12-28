begin;

select plan(45);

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
  ('00000000-0000-0000-0000-000000000703', 'Pessoa Inativa', false, 3);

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

insert into public.patients (id, full_name, phone)
values ('00000000-0000-0000-0000-000000000501', 'Ana Teste', '912000001');

insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
values
  ('00000000-0000-0000-0000-000000000701', 1, '09:00', '13:00'),
  ('00000000-0000-0000-0000-000000000701', 1, '14:30', '19:30'),
  ('00000000-0000-0000-0000-000000000701', 7, '09:00', '13:00'),
  ('00000000-0000-0000-0000-000000000702', 1, '09:00', '19:30');

create function pg_temp.book(
  appointment_number int,
  starts_at timestamptz,
  status public.appointment_status default 'confirmada',
  physiotherapist_number int default 701
)
returns void
language sql
as $$
  insert into public.appointments
    (id, physiotherapist_id, patient_id, service_id, starts_at, ends_at, status, source)
  values (
    ('00000000-0000-0000-0000-000000000' || appointment_number)::uuid,
    ('00000000-0000-0000-0000-000000000' || physiotherapist_number)::uuid,
    '00000000-0000-0000-0000-000000000501',
    '00000000-0000-0000-0000-000000000201',
    starts_at,
    starts_at + interval '45 minutes',
    status,
    'rececao'
  )
$$;

-- 6 May 2030 is a Monday in summer time. The clocks change on Sunday 31 March and Sunday 27 October.
select pg_temp.book(601, '2030-05-06 09:00 Europe/Lisbon');
select pg_temp.book(602, '2030-05-06 12:15 Europe/Lisbon');
select pg_temp.book(603, '2030-05-06 18:00 Europe/Lisbon');
select pg_temp.book(604, '2030-05-06 15:00 Europe/Lisbon', 'concluida');
select pg_temp.book(605, '2030-05-06 16:00 Europe/Lisbon', 'faltou');
select pg_temp.book(606, '2030-05-06 17:00 Europe/Lisbon', 'cancelada');
select pg_temp.book(607, '2030-05-06 20:00 Europe/Lisbon');
select pg_temp.book(608, '2020-01-06 18:00 Europe/Lisbon');
select pg_temp.book(609, '2030-05-06 18:00 Europe/Lisbon', 'confirmada', 702);
select pg_temp.book(611, '2030-03-31 10:00 Europe/Lisbon');
select pg_temp.book(612, '2030-10-27 10:00 Europe/Lisbon');

create temporary table appointments_before as select * from public.appointments;
grant select on appointments_before to authenticated;

create function pg_temp.week(variadic periods text[])
returns jsonb
language sql
immutable
as $$
  select jsonb_agg(
    jsonb_build_object(
      'weekday', split_part(period, ' ', 1)::int,
      'starts_at', split_part(period, ' ', 2),
      'ends_at', split_part(period, ' ', 3)
    )
  )
  from unnest(periods) as listed (period)
$$;

create function pg_temp.stored_week(physiotherapist_number int default 701)
returns jsonb
language sql
security definer
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'weekday', weekday,
        'starts_at', to_char(starts_at, 'HH24:MI'),
        'ends_at', to_char(ends_at, 'HH24:MI')
      )
      order by weekday, starts_at
    ),
    '[]'
  )
  from public.working_hours
  where physiotherapist_id = ('00000000-0000-0000-0000-000000000' || physiotherapist_number)::uuid
$$;

create function pg_temp.save(new_periods jsonb, confirmed_numbers int[] default '{}')
returns jsonb
language sql
as $$
  select public.save_working_hours(
    '00000000-0000-0000-0000-000000000701',
    pg_temp.stored_week(),
    new_periods,
    array(
      select ('00000000-0000-0000-0000-000000000' || number)::uuid
      from unnest(confirmed_numbers) as confirmed (number)
    )
  )
$$;

create function pg_temp.affected(result jsonb)
returns setof int
language sql
as $$
  select right(item ->> 'id', 3)::int
  from jsonb_array_elements(result -> 'affected') as item
$$;

create temporary table week_before as select pg_temp.stored_week() as periods;
grant select on week_before to authenticated;

select is_definer(
  'public', 'save_working_hours', array['uuid', 'jsonb', 'jsonb', 'uuid[]'],
  'save_working_hours is security definer'
);
select ok(
  not has_function_privilege('authenticated', 'public.week_periods(jsonb)', 'execute')
    and not has_function_privilege('authenticated', 'public.check_working_week(jsonb)', 'execute')
    and not has_function_privilege(
      'authenticated', 'public.appointments_left_outside(uuid, jsonb)', 'execute'
    ),
  'signed-in users cannot execute the helpers'
);

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select throws_ok(
  $$ select public.save_working_hours('00000000-0000-0000-0000-000000000701', '[]', '[]', '{}') $$,
  '42501',
  'permission denied for function save_working_hours',
  'a visitor cannot save working hours'
);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000101", "role": "authenticated"}';

select throws_ok(
  $$ select pg_temp.save(pg_temp.week('2 09:00 13:00')) $$,
  '42501',
  'admin_only',
  'reception cannot save working hours'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000103", "role": "authenticated"}';

select throws_ok(
  $$ select pg_temp.save(pg_temp.week('2 09:00 13:00')) $$,
  '42501',
  'admin_only',
  'a signed-in user with no staff row cannot save working hours'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000102", "role": "authenticated"}';

select throws_ok(
  $$ select pg_temp.save('{}') $$, 'P0001', 'invalid_periods', 'a week is a list'
);
select throws_ok(
  $$
    select public.save_working_hours('00000000-0000-0000-0000-000000000701', null, '[]', '{}')
  $$,
  'P0001',
  'invalid_periods',
  'the week that was seen is required'
);
select throws_ok(
  $$ select pg_temp.save('[1]') $$, 'P0001', 'invalid_periods', 'a period is an object'
);
select throws_ok(
  $$ select pg_temp.save(pg_temp.week('8 09:00 13:00')) $$,
  'P0001',
  'invalid_periods',
  'there is no eighth weekday'
);
select throws_ok(
  $$ select pg_temp.save('[{"weekday": "1", "starts_at": "09:00", "ends_at": "13:00"}]') $$,
  'P0001',
  'invalid_periods',
  'the weekday is a number'
);
select throws_ok(
  $$ select pg_temp.save('[{"weekday": 1, "ends_at": "13:00"}]') $$,
  'P0001',
  'invalid_periods',
  'a period needs a start'
);
select throws_ok(
  $$ select pg_temp.save(pg_temp.week('1 09:10 13:00')) $$,
  'P0001',
  'invalid_periods',
  'times are quarter hours'
);
select throws_ok(
  $$ select pg_temp.save(pg_temp.week('1 09:00 24:00')) $$,
  'P0001',
  'invalid_periods',
  'a day ends before midnight'
);
select throws_ok(
  $$ select pg_temp.save(pg_temp.week('1 13:00 09:00')) $$,
  'P0001',
  'period_ends_before_start',
  'the end comes after the start'
);
select throws_ok(
  $$ select pg_temp.save(pg_temp.week('1 09:00 09:00')) $$,
  'P0001',
  'period_ends_before_start',
  'a period is not empty'
);
select throws_ok(
  $$ select pg_temp.save(pg_temp.week('1 09:00 13:00', '1 12:45 18:00')) $$,
  'P0001',
  'periods_overlap',
  'periods of a day do not overlap'
);
select throws_ok(
  $$ select pg_temp.save(pg_temp.week('1 14:00 18:00', '1 09:00 14:00')) $$,
  'P0001',
  'periods_overlap',
  'periods of a day do not touch, in whatever order they are sent'
);
select throws_ok(
  $$ select pg_temp.save(pg_temp.week('1 09:00 18:00', '1 10:00 11:00', '1 17:00 19:00')) $$,
  'P0001',
  'periods_overlap',
  'a period inside another is an overlap'
);
select throws_ok(
  $$
    select pg_temp.save(pg_temp.week(
      '1 08:00 09:00', '1 10:00 11:00', '1 12:00 13:00', '1 14:00 15:00', '1 16:00 17:00'
    ))
  $$,
  'P0001',
  'too_many_periods',
  'a day has at most four periods'
);
select throws_ok(
  $$
    select public.save_working_hours('00000000-0000-0000-0000-000000000799', '[]', '[]', '{}')
  $$,
  'P0001',
  'physiotherapist_unavailable',
  'the physiotherapist exists'
);
select throws_ok(
  $$
    select public.save_working_hours('00000000-0000-0000-0000-000000000703', '[]', '[]', '{}')
  $$,
  'P0001',
  'physiotherapist_unavailable',
  'the physiotherapist is active'
);
select throws_ok(
  $$
    select public.save_working_hours(
      '00000000-0000-0000-0000-000000000701', '[]', pg_temp.week('2 09:00 13:00'), '{}'
    )
  $$,
  'P0001',
  'hours_changed',
  'nothing is saved over hours that are not the ones seen'
);
select is(
  pg_temp.stored_week(),
  (select periods from week_before),
  'every refusal leaves the hours as they were'
);

select results_eq(
  $$ select pg_temp.affected(pg_temp.save(pg_temp.week('1 09:00 13:00', '7 09:00 13:00'))) $$,
  $$ values (603) $$,
  'only a future confirmed appointment inside the current hours is left outside'
);
select is(
  pg_temp.save(pg_temp.week('1 09:00 13:00', '7 09:00 13:00')),
  jsonb_build_object(
    'saved', false,
    'affected', jsonb_build_array(
      jsonb_build_object(
        'id', '00000000-0000-0000-0000-000000000603',
        'starts_at', '2030-05-06 18:00 Europe/Lisbon'::timestamptz,
        'patient_name', 'Ana Teste'
      )
    )
  ),
  'the warning names the appointment, its time and the patient'
);
select results_eq(
  $$ select pg_temp.affected(pg_temp.save(pg_temp.week('1 09:15 13:00', '1 14:30 19:30', '7 09:00 13:00'))) $$,
  $$ values (601) $$,
  'a later start leaves the first appointment outside'
);
select results_eq(
  $$ select pg_temp.affected(pg_temp.save(pg_temp.week('1 09:00 12:45', '1 14:30 19:30', '7 09:00 13:00'))) $$,
  $$ values (602) $$,
  'an appointment has to end inside the period'
);
select results_eq(
  $$
    select pg_temp.affected(pg_temp.save(
      pg_temp.week('1 09:00 12:00', '1 12:30 13:00', '1 14:30 19:30', '7 09:00 13:00')
    ))
  $$,
  $$ values (602) $$,
  'an appointment has to fit in one period, not in two'
);
select results_eq(
  $$
    select pg_temp.affected(pg_temp.save(
      pg_temp.week('1 09:00 13:00', '1 14:30 19:30', '7 10:15 13:00')
    ))
  $$,
  $$ values (611), (612) $$,
  'on both clock change days a period that starts too late leaves the appointment outside'
);
select is(
  pg_temp.save(pg_temp.week('1 09:00 13:00', '7 09:00 13:00'), array[602]) ->> 'saved',
  'false',
  'confirming other appointments saves nothing'
);
select is(
  pg_temp.save(pg_temp.week('1 09:00 13:00', '7 09:00 13:00'), array[602, 603]) ->> 'saved',
  'false',
  'confirming more appointments than are affected saves nothing'
);

reset role;
select pg_temp.book(610, '2030-05-06 17:00 Europe/Lisbon');
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000102", "role": "authenticated"}';

select results_eq(
  $$
    select pg_temp.affected(
      pg_temp.save(pg_temp.week('1 09:00 13:00', '7 09:00 13:00'), array[603])
    )
  $$,
  $$ values (610), (603) $$,
  'an appointment booked after the warning brings a new warning, in time order'
);
select is(
  pg_temp.stored_week(),
  (select periods from week_before),
  'no warning saves anything'
);
select is(
  pg_temp.save(pg_temp.week('1 09:00 13:00', '7 09:00 13:00'), array[603, 610, 603]),
  '{"saved": true}'::jsonb,
  'confirming exactly the affected appointments saves'
);
select is(
  pg_temp.stored_week(),
  pg_temp.week('1 09:00 13:00', '7 09:00 13:00'),
  'the whole week is replaced'
);
select is(
  pg_temp.stored_week(702),
  pg_temp.week('1 09:00 19:30'),
  'the other physiotherapist keeps their hours'
);
select results_eq(
  $$
    select starts_at, ends_at
    from public.physiotherapist_open_intervals('2030-05-06', '2030-05-06')
    where physiotherapist_id = '00000000-0000-0000-0000-000000000701'
  $$,
  $$ values ('2030-05-06 08:00+00'::timestamptz, '2030-05-06 12:00+00'::timestamptz) $$,
  'online availability follows at once'
);
select is(
  public.save_working_hours(
    '00000000-0000-0000-0000-000000000701',
    (select periods from week_before),
    pg_temp.week('7 09:00 13:00', '1 09:00 13:00'),
    '{}'
  ),
  '{"saved": true}'::jsonb,
  'a second try of a save that got through is answered as saved'
);
select throws_ok(
  $$
    select public.save_working_hours(
      '00000000-0000-0000-0000-000000000701',
      (select periods from week_before),
      pg_temp.week('2 09:00 13:00'),
      '{}'
    )
  $$,
  'P0001',
  'hours_changed',
  'a person who saw the older hours cannot save over the newer ones'
);
select is(
  pg_temp.save(pg_temp.week('1 09:00 13:00', '7 10:00 10:45')),
  '{"saved": true}'::jsonb,
  'appointments that fit exactly on both clock change days are not affected'
);
select results_eq(
  $$ select pg_temp.affected(pg_temp.save('[]')) $$,
  $$ values (611), (601), (602), (612) $$,
  'an empty week leaves every appointment inside the current hours outside'
);
select is(
  pg_temp.save('[]', array[601, 602, 611, 612]),
  '{"saved": true}'::jsonb,
  'an empty week is allowed'
);
select is(pg_temp.stored_week(), '[]'::jsonb, 'the empty week is stored');
select is(
  pg_temp.save(
    pg_temp.week(
      '1 08:00 09:00', '1 10:00 11:00', '1 12:00 13:00', '1 14:00 15:00', '2 08:00 09:00'
    )
  ),
  '{"saved": true}'::jsonb,
  'four periods in a day and the same times on another day are allowed'
);

reset role;

select set_eq(
  $$ select * from public.appointments where id <> '00000000-0000-0000-0000-000000000610' $$,
  $$ select * from appointments_before $$,
  'no appointment is changed by saving hours'
);

select * from finish();

rollback;
