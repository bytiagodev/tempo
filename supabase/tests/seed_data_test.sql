begin;

select plan(14);

-- The seed splits past from future at the instant it ran, which can be minutes before this test.
create temporary view seed_run as
select min(created_at) as instant
from public.patients;

select results_eq(
  $$
    select name, duration_minutes, price_cents, session_count, bookable_online, active
    from public.services
    order by sort_order
  $$,
  $$
    values
      ('Avaliação inicial', 60, 4500, 1, true, true),
      ('Sessão de fisioterapia', 45, 3500, 1, true, true),
      ('Pack de 10 sessões', 45, 32000, 10, false, true)
  $$,
  'the seed has the three services with their prices'
);

select results_eq(
  $$
    select physiotherapists.full_name, weekday, starts_at, ends_at
    from public.working_hours
    join public.physiotherapists on physiotherapists.id = working_hours.physiotherapist_id
    order by physiotherapists.sort_order, weekday, starts_at
  $$,
  $$
    values
      ('Joana Sarmento', 1::smallint, '09:00'::time, '13:00'::time),
      ('Joana Sarmento', 1::smallint, '14:30'::time, '19:30'::time),
      ('Joana Sarmento', 2::smallint, '09:00'::time, '13:00'::time),
      ('Joana Sarmento', 2::smallint, '14:30'::time, '19:30'::time),
      ('Joana Sarmento', 3::smallint, '09:00'::time, '13:00'::time),
      ('Joana Sarmento', 3::smallint, '14:30'::time, '19:30'::time),
      ('Joana Sarmento', 4::smallint, '09:00'::time, '13:00'::time),
      ('Joana Sarmento', 4::smallint, '14:30'::time, '19:30'::time),
      ('Joana Sarmento', 5::smallint, '09:00'::time, '13:00'::time),
      ('Joana Sarmento', 5::smallint, '14:30'::time, '19:30'::time),
      ('Joana Sarmento', 6::smallint, '09:00'::time, '13:00'::time),
      ('Duarte Meireles', 2::smallint, '09:00'::time, '13:00'::time),
      ('Duarte Meireles', 2::smallint, '14:30'::time, '19:30'::time),
      ('Duarte Meireles', 3::smallint, '09:00'::time, '13:00'::time),
      ('Duarte Meireles', 3::smallint, '14:30'::time, '19:30'::time),
      ('Duarte Meireles', 4::smallint, '09:00'::time, '13:00'::time),
      ('Duarte Meireles', 4::smallint, '14:30'::time, '19:30'::time),
      ('Duarte Meireles', 5::smallint, '09:00'::time, '13:00'::time),
      ('Duarte Meireles', 5::smallint, '14:30'::time, '19:30'::time)
  $$,
  'the seed has the hours of each physiotherapist and none on Sunday'
);

select ok(
  (select count(*) between 50 and 70 from public.patients),
  'the seed has between 50 and 70 patients'
);

select is(
  (select count(*)::int from public.patients where phone !~ '^9[1236][0-9]{7}$'),
  0,
  'every seeded phone is a Portuguese mobile number'
);

select ok(
  (select count(distinct phone) < count(*) from public.patients),
  'some patients share a phone with a relative'
);

select is(
  (select count(*)::int from public.patients where nif is not null),
  0,
  'no seeded patient has a NIF'
);

select ok(
  (select count(*) from public.appointments where starts_at < (select instant from seed_run)) > 0,
  'there are appointments before the seed ran'
);

select ok(
  (select count(*) from public.appointments where starts_at >= (select instant from seed_run)) > 0,
  'there are appointments after the seed ran'
);

select is(
  (
    select count(*)::int
    from public.appointments
    where extract(isodow from starts_at at time zone 'Europe/Lisbon') = 7
  ),
  0,
  'no appointment falls on a Sunday'
);

select is(
  (
    with appointment_days as (
      select
        min((starts_at at time zone 'Europe/Lisbon')::date) as first_day,
        max((starts_at at time zone 'Europe/Lisbon')::date) as last_day
      from public.appointments
    ),
    open_slots as (
      select open_interval.physiotherapist_id, open_interval.starts_at, open_interval.ends_at
      from appointment_days
      cross join public.physiotherapist_open_intervals(
        appointment_days.first_day, appointment_days.last_day
      ) as open_interval
    )
    select count(*)::int
    from public.appointments
    where not exists (
      select 1
      from open_slots
      where open_slots.physiotherapist_id = appointments.physiotherapist_id
        and appointments.starts_at >= open_slots.starts_at
        and appointments.ends_at <= open_slots.ends_at
    )
  ),
  0,
  'every appointment lies inside the open intervals of its physiotherapist'
);

select is(
  (
    select count(*)::int
    from public.appointments
    join public.services on services.id = appointments.service_id
    where appointments.ends_at - appointments.starts_at <> services.duration_minutes * interval '1 minute'
      or services.session_count > 1
  ),
  0,
  'every appointment matches the length of its service and none is for the pack'
);

select is(
  (
    select count(*)::int
    from public.appointments
    where starts_at >= (select instant from seed_run) and status in ('concluida', 'faltou')
  ),
  0,
  'no future appointment is done or missed'
);

select is(
  (
    select count(distinct status)::int
    from public.appointments
    where starts_at < (select instant from seed_run)
  ),
  3,
  'past appointments are done, missed or cancelled'
);

select is(
  (
    select count(*)::int
    from public.appointments
    where starts_at >= (select instant from seed_run) and status = 'cancelada'
  ),
  2,
  'two future appointments are cancelled'
);

select * from finish();

rollback;
