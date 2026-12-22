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

insert into public.services (id, name, duration_minutes, price_cents, bookable_online, active)
values
  ('00000000-0000-0000-0000-000000000201', 'Sessão de teste', 45, 3500, true, true),
  ('00000000-0000-0000-0000-000000000203', 'Serviço antigo', 45, 3500, true, false),
  ('00000000-0000-0000-0000-000000000205', 'Sessão curta', 30, 2000, true, true);

insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
select physiotherapists.id, weekday, '09:00', '13:00'
from public.physiotherapists
cross join generate_series(1, 7) as weekday;

insert into public.patients (id, full_name, phone)
values ('00000000-0000-0000-0000-000000000501', 'Ocupa Agenda', '936000001');

select is_definer(
  'public',
  'book_with_physiotherapist',
  array['uuid', 'uuid', 'timestamp with time zone', 'text', 'text', 'text'],
  'book_with_physiotherapist is security definer'
);
select is(
  (
    select count(*)::int
    from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname in (
        'book_with_physiotherapist', 'bookable_physiotherapist_ids', 'insert_online_appointment'
      )
      and 'search_path=""' = any (proconfig)
  ),
  3,
  'the booking functions run with an empty search_path'
);
select is(
  pg_get_function_arguments(
    'public.book_with_physiotherapist(uuid, uuid, timestamptz, text, text, text)'::regprocedure
  ),
  'requested_service_id uuid, requested_physiotherapist_id uuid, appointment_start timestamp with time zone, patient_full_name text, patient_phone text, honeypot text',
  'the website calls book_with_physiotherapist with these argument names'
);
select is(
  pg_get_function_result(
    'public.book_with_physiotherapist(uuid, uuid, timestamptz, text, text, text)'::regprocedure
  ),
  'TABLE(reference text, physiotherapist_name text)',
  'book_with_physiotherapist returns only the reference and the name'
);
select is(
  (
    select count(*)::int
    from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname in ('book_with_physiotherapist', 'book_appointment', 'open_intervals', 'busy_intervals')
  ),
  4,
  'no function the website calls has a second version with the same name'
);

create function pg_temp.occupy(physiotherapist_id uuid, starts_at timestamptz, status text)
returns void
language sql
as $$
  insert into public.appointments
    (physiotherapist_id, patient_id, service_id, starts_at, ends_at, status, source)
  values (
    $1,
    '00000000-0000-0000-0000-000000000501',
    '00000000-0000-0000-0000-000000000205',
    $2,
    $2 + interval '30 minutes',
    $3::public.appointment_status,
    'rececao'
  )
$$;

create function pg_temp.bookable_names(
  requested_physiotherapist_id uuid,
  appointment_start timestamptz,
  current_instant timestamptz default '2026-06-10 08:00+00'
)
returns text
language sql
stable
as $$
  select coalesce(string_agg(physiotherapists.full_name, ', ' order by choice.place), 'nobody')
  from unnest(
    public.bookable_physiotherapist_ids($1, $2, 45, $3)
  ) with ordinality as choice (id, place)
  join public.physiotherapists on physiotherapists.id = choice.id
$$;

-- Monday 15 June 2026: 08:00 UTC is 09:00 in Lisbon.
select is(
  pg_temp.bookable_names(null, '2026-06-15 08:00+00'),
  'Primeira Pessoa, Segunda Pessoa',
  'with no appointments that day the clinic order decides'
);
select is(
  pg_temp.bookable_names('00000000-0000-0000-0000-000000000702', '2026-06-15 08:00+00'),
  'Segunda Pessoa',
  'a named physiotherapist is the only choice'
);
select is(
  pg_temp.bookable_names('00000000-0000-0000-0000-000000000703', '2026-06-15 08:00+00'),
  'nobody',
  'an inactive physiotherapist is never a choice'
);
select is(
  pg_temp.bookable_names('00000000-0000-0000-0000-000000000799', '2026-06-15 08:00+00'),
  'nobody',
  'an unknown physiotherapist is never a choice'
);
select is(
  pg_temp.bookable_names(null, '294276-12-31 23:59:59+00'),
  'nobody',
  'the last instant the database can store is no choice and no error'
);

select pg_temp.occupy('00000000-0000-0000-0000-000000000701', '2026-06-15 10:00+00', 'cancelada');
select pg_temp.occupy('00000000-0000-0000-0000-000000000701', '2026-06-15 10:30+00', 'cancelada');

select is(
  pg_temp.bookable_names(null, '2026-06-15 08:00+00'),
  'Primeira Pessoa, Segunda Pessoa',
  'cancelled appointments do not count'
);

select pg_temp.occupy('00000000-0000-0000-0000-000000000701', '2026-06-15 11:00+00', 'confirmada');

select is(
  pg_temp.bookable_names(null, '2026-06-15 08:00+00'),
  'Segunda Pessoa, Primeira Pessoa',
  'the one with fewer appointments that day comes first'
);
select is(
  pg_temp.bookable_names(null, '2026-06-17 08:00+00'),
  'Primeira Pessoa, Segunda Pessoa',
  'appointments on another day do not count'
);

select pg_temp.occupy('00000000-0000-0000-0000-000000000702', '2026-06-15 11:00+00', 'faltou');

select is(
  pg_temp.bookable_names(null, '2026-06-15 08:00+00'),
  'Primeira Pessoa, Segunda Pessoa',
  'missed appointments count, and a tie goes to the clinic order'
);

select pg_temp.occupy('00000000-0000-0000-0000-000000000702', '2026-06-15 10:00+00', 'concluida');
select pg_temp.occupy('00000000-0000-0000-0000-000000000701', '2026-06-14 22:30+00', 'confirmada');
select pg_temp.occupy('00000000-0000-0000-0000-000000000701', '2026-06-15 23:00+00', 'confirmada');
select pg_temp.occupy('00000000-0000-0000-0000-000000000701', '2026-06-15 23:30+00', 'confirmada');

select is(
  pg_temp.bookable_names(null, '2026-06-15 08:00+00'),
  'Primeira Pessoa, Segunda Pessoa',
  'the day runs from Lisbon midnight to Lisbon midnight, not from UTC midnight'
);
select is(
  pg_temp.bookable_names(null, '2026-06-15 10:00+00'),
  'Primeira Pessoa',
  'when one is busy only the other is a choice'
);
select is(
  pg_temp.bookable_names('00000000-0000-0000-0000-000000000702', '2026-06-15 10:00+00'),
  'nobody',
  'a named physiotherapist who is busy gives no other choice'
);
select is(
  pg_temp.bookable_names(null, '2026-06-15 11:00+00'),
  'nobody',
  'when all are busy there is no choice'
);

select pg_temp.occupy('00000000-0000-0000-0000-000000000701', '2026-03-29 22:30+00', 'confirmada');
select pg_temp.occupy('00000000-0000-0000-0000-000000000701', '2026-10-25 23:30+00', 'confirmada');

select is(
  pg_temp.bookable_names(null, '2026-03-29 08:00+00', '2026-03-20 12:00+00'),
  'Segunda Pessoa, Primeira Pessoa',
  '29 March 2026: 23:30 in Lisbon still counts on the 23 hour day'
);
select is(
  pg_temp.bookable_names(null, '2026-10-25 09:00+00', '2026-10-19 12:00+00'),
  'Segunda Pessoa, Primeira Pessoa',
  '25 October 2026: 23:30 in Lisbon still counts on the 25 hour day'
);

-- From here dates count from today in Lisbon. now() does not move inside a transaction.
truncate public.appointments;

create function pg_temp.lisbon_start(days_from_today int, local_time time)
returns timestamptz
language sql
stable
as $$
  select (
    (now() at time zone 'Europe/Lisbon')::date + days_from_today + local_time
  ) at time zone 'Europe/Lisbon'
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

create function pg_temp.booked_name(physiotherapist_id uuid, starts_at timestamptz, phone text)
returns text
language sql
as $$
  select booking.physiotherapist_name
  from public.book_with_physiotherapist(
    '00000000-0000-0000-0000-000000000201', $1, $2, 'Paciente de Teste', $3, ''
  ) as booking
$$;

create function pg_temp.try_old_booking(starts_at timestamptz)
returns text
language plpgsql
as $$
begin
  perform public.book_appointment(
    '00000000-0000-0000-0000-000000000205', $1, 'Site Antigo', '917000099', ''
  );
  raise exception 'undone';
exception
  when others then
    return sqlerrm;
end
$$;

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select results_eq(
  $$
    select booking.reference ~ '^TP-[2-9A-HJKMNP-Z]{4}$', booking.physiotherapist_name
    from public.book_with_physiotherapist(
      requested_service_id => '00000000-0000-0000-0000-000000000201',
      requested_physiotherapist_id => '00000000-0000-0000-0000-000000000702',
      appointment_start => pg_temp.lisbon_start(2, '09:00'),
      patient_full_name => ' Ana  Teste ',
      patient_phone => '917000001',
      honeypot => null
    ) as booking
  $$,
  $$ values (true, 'Segunda Pessoa') $$,
  'anon books a named physiotherapist and gets the reference and the name'
);
select is(
  pg_temp.booked_name('00000000-0000-0000-0000-000000000701', pg_temp.lisbon_start(2, '09:00'), '917000002'),
  'Primeira Pessoa',
  'another patient books the other physiotherapist at the same time'
);
select throws_ok(
  $$ select pg_temp.booked_name(null, pg_temp.lisbon_start(2, '09:00'), '917000003') $$,
  'P0001',
  'slot_unavailable',
  'with no preference a time when all are busy is refused'
);

reset role;

select results_eq(
  $$
    select
      patients.full_name,
      appointments.physiotherapist_id,
      appointments.starts_at,
      appointments.ends_at,
      appointments.status::text,
      appointments.source::text
    from public.appointments
    join public.patients on patients.id = appointments.patient_id
    order by patients.phone
  $$,
  $$
    values
      (
        'Ana Teste',
        '00000000-0000-0000-0000-000000000702'::uuid,
        pg_temp.lisbon_start(2, '09:00'),
        pg_temp.lisbon_start(2, '09:45'),
        'confirmada',
        'online'
      ),
      (
        'Paciente de Teste',
        '00000000-0000-0000-0000-000000000701',
        pg_temp.lisbon_start(2, '09:00'),
        pg_temp.lisbon_start(2, '09:45'),
        'confirmada',
        'online'
      )
  $$,
  'each booking is stored with its physiotherapist'
);

set local role anon;

select is(
  pg_temp.booked_name('00000000-0000-0000-0000-000000000701', pg_temp.lisbon_start(3, '09:00'), '917000004'),
  'Primeira Pessoa',
  'a named physiotherapist is booked on a free day'
);
select results_eq(
  $$
    select * from pg_temp.raised_error(
      $statement$
        select pg_temp.booked_name(
          '00000000-0000-0000-0000-000000000701', pg_temp.lisbon_start(3, '09:00'), '917000005'
        )
      $statement$
    )
  $$,
  $$ values ('P0001', 'slot_unavailable', '', '') $$,
  'a named physiotherapist who is taken is refused although the other is free'
);
select is(
  pg_temp.booked_name(null, pg_temp.lisbon_start(3, '09:00'), '917000005'),
  'Segunda Pessoa',
  'with no preference the one who is free is booked'
);

select is(
  pg_temp.booked_name('00000000-0000-0000-0000-000000000701', pg_temp.lisbon_start(4, '09:00'), '917000006'),
  'Primeira Pessoa',
  'the first one gets an appointment on a new day'
);
select is(
  pg_temp.booked_name(null, pg_temp.lisbon_start(4, '10:00'), '917000007'),
  'Segunda Pessoa',
  'with no preference the one with fewer appointments that day is booked'
);
select is(
  pg_temp.booked_name(null, pg_temp.lisbon_start(4, '11:00'), '917000008'),
  'Primeira Pessoa',
  'with the same number the clinic order decides'
);

select results_eq(
  $$
    select booking.physiotherapist_name
    from generate_series(0, 1) as step
    cross join lateral public.book_with_physiotherapist(
      '00000000-0000-0000-0000-000000000205',
      '00000000-0000-0000-0000-000000000702',
      pg_temp.lisbon_start(5, '09:00') + step * interval '30 minutes',
      'Seguidas Teste',
      '917000009',
      ''
    ) as booking
  $$,
  $$ values ('Segunda Pessoa'), ('Segunda Pessoa') $$,
  'back to back appointments of one physiotherapist are accepted'
);

reset role;

insert into public.time_off (physiotherapist_id, starts_at, ends_at)
values
  ('00000000-0000-0000-0000-000000000701', pg_temp.lisbon_start(6, '09:00'), pg_temp.lisbon_start(6, '13:00')),
  (null, pg_temp.lisbon_start(7, '09:00'), pg_temp.lisbon_start(7, '13:00'));

set local role anon;

select throws_ok(
  $$
    select pg_temp.booked_name(
      '00000000-0000-0000-0000-000000000701', pg_temp.lisbon_start(6, '09:00'), '917000010'
    )
  $$,
  'P0001',
  'slot_unavailable',
  'a named physiotherapist who is absent is refused'
);
select is(
  pg_temp.booked_name(null, pg_temp.lisbon_start(6, '09:00'), '917000010'),
  'Segunda Pessoa',
  'with no preference the absence of one leads to the other'
);
select throws_ok(
  $$
    select pg_temp.booked_name(
      '00000000-0000-0000-0000-000000000702', pg_temp.lisbon_start(7, '09:00'), '917000011'
    )
  $$,
  'P0001',
  'slot_unavailable',
  'a whole clinic absence refuses a named physiotherapist'
);
select throws_ok(
  $$ select pg_temp.booked_name(null, pg_temp.lisbon_start(7, '09:00'), '917000011') $$,
  'P0001',
  'slot_unavailable',
  'a whole clinic absence refuses a booking with no preference'
);

select results_eq(
  format(
    'select * from pg_temp.raised_error(%L)',
    format(
      'select * from public.book_with_physiotherapist(%L, %L, %L, %L, %L, %L)',
      refused.service_id,
      refused.physiotherapist_id,
      refused.appointment_start,
      refused.full_name,
      '917000012',
      refused.honeypot
    )
  ),
  format('values (%L, %L, %L, %L)', 'P0001', refused.message, '', ''),
  refused.description
)
from (
  values
    ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000799', pg_temp.lisbon_start(8, '09:00'), 'Ana Teste', '', 'physiotherapist_unavailable', 'an unknown physiotherapist is refused'),
    ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000703', pg_temp.lisbon_start(8, '09:00'), 'Ana Teste', '', 'physiotherapist_unavailable', 'an inactive physiotherapist is refused'),
    ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000799', null, 'Ana Teste', '', 'physiotherapist_unavailable', 'the physiotherapist is checked before the start time'),
    ('00000000-0000-0000-0000-000000000203', '00000000-0000-0000-0000-000000000799', pg_temp.lisbon_start(8, '09:00'), 'Ana Teste', '', 'service_unavailable', 'the service is checked before the physiotherapist'),
    ('00000000-0000-0000-0000-000000000203', '00000000-0000-0000-0000-000000000799', null, 'A', '', 'invalid_details', 'the details are checked before the service'),
    ('00000000-0000-0000-0000-000000000203', '00000000-0000-0000-0000-000000000799', null, 'A', ' ', 'booking_refused', 'the honeypot is checked before everything'),
    ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000702', pg_temp.lisbon_start(8, '09:15'), 'Ana Teste', '', 'slot_unavailable', 'a start off the grid is refused'),
    ('00000000-0000-0000-0000-000000000201', null, pg_temp.lisbon_start(8, '12:30'), 'Ana Teste', '', 'slot_unavailable', 'with no preference a start that runs past closing is refused'),
    ('00000000-0000-0000-0000-000000000201', null, pg_temp.lisbon_start(29, '09:00'), 'Ana Teste', '', 'slot_unavailable', 'with no preference day 29 is refused'),
    ('00000000-0000-0000-0000-000000000201', null, null, 'Ana Teste', '', 'slot_unavailable', 'with no preference a missing start is refused')
) as refused (service_id, physiotherapist_id, appointment_start, full_name, honeypot, message, description);

select is(
  pg_temp.booked_name('00000000-0000-0000-0000-000000000701', pg_temp.lisbon_start(10, '09:00'), '917000013'),
  'Primeira Pessoa',
  'a phone books the first physiotherapist'
);
select is(
  pg_temp.booked_name('00000000-0000-0000-0000-000000000702', pg_temp.lisbon_start(10, '10:00'), '917000013'),
  'Segunda Pessoa',
  'the same phone books the second physiotherapist'
);
select throws_ok(
  format('select pg_temp.booked_name(%L, %L, %L)', choice.physiotherapist_id, pg_temp.lisbon_start(10, '11:00'), '917000013'),
  'P0001',
  'too_many_bookings',
  choice.description
)
from (
  values
    ('00000000-0000-0000-0000-000000000702', 'the limit counts the bookings of all physiotherapists'),
    (null, 'the limit holds with no preference')
) as choice (physiotherapist_id, description);
select throws_ok(
  $$
    select public.book_appointment(
      '00000000-0000-0000-0000-000000000201', pg_temp.lisbon_start(10, '11:00'), 'Paciente de Teste', '917000013', ''
    )
  $$,
  'P0001',
  'too_many_bookings',
  'the limit also holds in book_appointment'
);

reset role;

select pg_temp.occupy('00000000-0000-0000-0000-000000000701', pg_temp.lisbon_start(11, '09:00'), 'confirmada');
select pg_temp.occupy('00000000-0000-0000-0000-000000000702', pg_temp.lisbon_start(11, '10:00'), 'confirmada');
select pg_temp.occupy('00000000-0000-0000-0000-000000000701', pg_temp.lisbon_start(11, '11:30'), 'confirmada');
insert into public.time_off (physiotherapist_id, starts_at, ends_at)
values
  ('00000000-0000-0000-0000-000000000701', pg_temp.lisbon_start(11, '12:00'), pg_temp.lisbon_start(11, '12:30')),
  ('00000000-0000-0000-0000-000000000702', pg_temp.lisbon_start(11, '11:00'), pg_temp.lisbon_start(11, '11:30'));

set local role anon;

-- The old website offers what these two functions leave free, so book_appointment has to accept
-- exactly that, whatever the second physiotherapist is doing.
select results_eq(
  $$
    select to_char(candidate.starts_at at time zone 'Europe/Lisbon', 'HH24:MI')
    from (
      select open_interval.starts_at + step * interval '30 minutes' as starts_at, open_interval.ends_at
      from public.open_intervals(
        (pg_temp.lisbon_start(11, '12:00') at time zone 'Europe/Lisbon')::date,
        (pg_temp.lisbon_start(11, '12:00') at time zone 'Europe/Lisbon')::date
      ) as open_interval
      cross join generate_series(0, 30) as step
    ) as candidate
    where candidate.starts_at + interval '30 minutes' <= candidate.ends_at
      and not exists (
        select 1
        from public.busy_intervals(candidate.starts_at, candidate.starts_at + interval '30 minutes')
      )
    order by candidate.starts_at
  $$,
  $$ values ('09:30'), ('10:00'), ('10:30'), ('11:00'), ('12:30') $$,
  'the old interval functions offer the free times of the first physiotherapist only'
);
select results_eq(
  $$
    select to_char(starts_at at time zone 'Europe/Lisbon', 'HH24:MI')
    from generate_series(
      pg_temp.lisbon_start(11, '07:00'), pg_temp.lisbon_start(11, '20:00'), interval '15 minutes'
    ) as starts_at
    where pg_temp.try_old_booking(starts_at) = 'undone'
    order by starts_at
  $$,
  $$ values ('09:30'), ('10:00'), ('10:30'), ('11:00'), ('12:30') $$,
  'book_appointment accepts exactly the times the old interval functions offer'
);
select matches(
  public.book_appointment(
    '00000000-0000-0000-0000-000000000201', pg_temp.lisbon_start(11, '10:00'), 'Site Antigo', '917000014', ''
  ),
  '^TP-[2-9A-HJKMNP-Z]{4}$',
  'book_appointment still returns only the reference'
);
select throws_ok(
  $$
    select public.book_appointment(
      '00000000-0000-0000-0000-000000000201', pg_temp.lisbon_start(11, '09:00'), 'Site Antigo', '917000015', ''
    )
  $$,
  'P0001',
  'slot_unavailable',
  'book_appointment never falls back to the second physiotherapist'
);

select throws_ok(refused.query, '42501', refused.message, refused.message || ', as anon')
from (
  values
    (
      $$ select public.bookable_physiotherapist_ids(null, now(), 45, now()) $$,
      'permission denied for function bookable_physiotherapist_ids'
    ),
    (
      $$ select public.insert_online_appointment(null, null, null, now(), now()) $$,
      'permission denied for function insert_online_appointment'
    )
) as refused (query, message);

reset role;

select is(
  (
    select physiotherapist_id
    from public.appointments
    join public.patients on patients.id = appointments.patient_id
    where patients.phone = '917000014'
  ),
  '00000000-0000-0000-0000-000000000701'::uuid,
  'book_appointment books the first active physiotherapist'
);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000103", "role": "authenticated"}';

select is(
  pg_temp.booked_name(null, pg_temp.lisbon_start(12, '09:00'), '917000016'),
  'Primeira Pessoa',
  'a signed-in user can book too'
);
select throws_ok(refused.query, '42501', refused.message, refused.message || ', as a signed-in user')
from (
  values
    (
      $$ select public.bookable_physiotherapist_ids(null, now(), 45, now()) $$,
      'permission denied for function bookable_physiotherapist_ids'
    ),
    (
      $$ select public.insert_online_appointment(null, null, null, now(), now()) $$,
      'permission denied for function insert_online_appointment'
    )
) as refused (query, message);

reset role;

select pg_temp.occupy('00000000-0000-0000-0000-000000000701', pg_temp.lisbon_start(13, '09:00'), 'confirmada');
select pg_temp.occupy('00000000-0000-0000-0000-000000000702', pg_temp.lisbon_start(13, '10:00'), 'confirmada');
select pg_temp.occupy('00000000-0000-0000-0000-000000000702', pg_temp.lisbon_start(13, '11:00'), 'confirmada');

-- Replaced for this transaction only, to stand for a lost race: the check passes for everyone, so
-- only the insert finds out that the first choice is taken.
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

select is(
  pg_temp.bookable_names(null, pg_temp.lisbon_start(13, '09:00'), now()),
  'Primeira Pessoa, Segunda Pessoa',
  'in the lost race the taken physiotherapist is the first choice'
);

set local role anon;

select throws_ok(
  $$
    select pg_temp.booked_name(
      '00000000-0000-0000-0000-000000000701', pg_temp.lisbon_start(13, '09:00'), '917000017'
    )
  $$,
  'P0001',
  'slot_unavailable',
  'a named physiotherapist taken during the call is refused, with the other one free'
);
select is(
  pg_temp.booked_name(null, pg_temp.lisbon_start(13, '09:00'), '917000018'),
  'Segunda Pessoa',
  'with no preference the next free one is booked when the first is taken during the call'
);
select throws_ok(
  $$ select pg_temp.booked_name(null, pg_temp.lisbon_start(13, '09:00'), '917000019') $$,
  'P0001',
  'slot_unavailable',
  'with no preference the booking is refused when all are taken during the call'
);

reset role;

select is_empty(
  $$ select id from public.patients where phone in ('917000003', '917000011', '917000012', '917000017', '917000019', '917000099') $$,
  'a refused booking leaves no patient behind'
);

update public.physiotherapists set active = false;

set local role anon;

select throws_ok(
  $$ select pg_temp.booked_name(null, pg_temp.lisbon_start(14, '09:00'), '917000020') $$,
  'P0001',
  'slot_unavailable',
  'with nobody active a booking with no preference is refused'
);
select throws_ok(
  $$
    select public.book_appointment(
      '00000000-0000-0000-0000-000000000201', pg_temp.lisbon_start(14, '09:00'), 'Site Antigo', '917000020', ''
    )
  $$,
  'P0001',
  'slot_unavailable',
  'with nobody active book_appointment gives the error the old website knows'
);

reset role;

select * from finish();

rollback;
