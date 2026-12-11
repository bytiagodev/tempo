begin;

select plan(14);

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
  $$ select weekday, starts_at, ends_at from public.working_hours order by weekday, starts_at $$,
  $$
    values
      (1::smallint, '09:00'::time, '13:00'::time),
      (1::smallint, '14:30'::time, '19:30'::time),
      (2::smallint, '09:00'::time, '13:00'::time),
      (2::smallint, '14:30'::time, '19:30'::time),
      (3::smallint, '09:00'::time, '13:00'::time),
      (3::smallint, '14:30'::time, '19:30'::time),
      (4::smallint, '09:00'::time, '13:00'::time),
      (4::smallint, '14:30'::time, '19:30'::time),
      (5::smallint, '09:00'::time, '13:00'::time),
      (5::smallint, '14:30'::time, '19:30'::time),
      (6::smallint, '09:00'::time, '13:00'::time)
  $$,
  'the seed has the practice hours and none on Sunday'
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
  (select count(*) from public.appointments where starts_at < now()) > 0,
  'there are appointments before now'
);

select ok(
  (select count(*) from public.appointments where starts_at > now()) > 0,
  'there are appointments after now'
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
      select open_interval.starts_at, open_interval.ends_at
      from appointment_days
      cross join public.open_intervals(appointment_days.first_day, appointment_days.last_day) as open_interval
    )
    select count(*)::int
    from public.appointments
    where not exists (
      select 1
      from open_slots
      where appointments.starts_at >= open_slots.starts_at
        and appointments.ends_at <= open_slots.ends_at
    )
  ),
  0,
  'every appointment lies inside the open intervals of its day'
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
    where starts_at > now() and status in ('concluida', 'faltou')
  ),
  0,
  'no future appointment is done or missed'
);

select is(
  (
    select count(distinct status)::int
    from public.appointments
    where starts_at < now()
  ),
  3,
  'past appointments are done, missed or cancelled'
);

select is(
  (
    select count(*)::int
    from public.appointments
    where starts_at > now() and status = 'cancelada'
  ),
  2,
  'two future appointments are cancelled'
);

select * from finish();

rollback;
