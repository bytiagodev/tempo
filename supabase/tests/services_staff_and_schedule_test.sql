begin;

select plan(26);

truncate
  public.physiotherapists,
  public.appointments,
  public.patients,
  public.services,
  public.working_hours,
  public.time_off;

insert into public.physiotherapists (id, full_name)
values ('00000000-0000-0000-0000-000000000701', 'Fisioterapeuta de Teste');

select has_table('public', 'services', 'services exists');
select has_table('public', 'staff', 'staff exists');
select has_table('public', 'working_hours', 'working_hours exists');
select has_table('public', 'time_off', 'time_off exists');

select has_enum('public', 'staff_role', 'staff_role exists');
select enum_has_labels(
  'public',
  'staff_role',
  array['admin', 'rececao'],
  'staff_role has admin and rececao'
);

select is(
  (select relrowsecurity from pg_class where oid = 'public.services'::regclass),
  true,
  'services has row level security'
);
select is(
  (select relrowsecurity from pg_class where oid = 'public.staff'::regclass),
  true,
  'staff has row level security'
);
select is(
  (select relrowsecurity from pg_class where oid = 'public.working_hours'::regclass),
  true,
  'working_hours has row level security'
);
select is(
  (select relrowsecurity from pg_class where oid = 'public.time_off'::regclass),
  true,
  'time_off has row level security'
);

insert into public.services (name, duration_minutes, price_cents)
values ('Sessão de teste', 45, 0);

select results_eq(
  $$
    select session_count, bookable_online, active, sort_order
    from public.services
    where name = 'Sessão de teste'
  $$,
  $$ values (1, false, true, 0) $$,
  'a service defaults to one session, not bookable online, active, first in order'
);

select throws_ok(
  $$
    insert into public.services (name, duration_minutes, price_cents)
    values ('Sem duração', 0, 3500)
  $$,
  '23514',
  'new row for relation "services" violates check constraint "services_duration_is_positive"',
  'a service needs a positive duration'
);
select throws_ok(
  $$
    insert into public.services (name, duration_minutes, price_cents)
    values ('Preço negativo', 45, -1)
  $$,
  '23514',
  'new row for relation "services" violates check constraint "services_price_is_not_negative"',
  'a service price cannot be negative'
);
select throws_ok(
  $$
    insert into public.services (name, duration_minutes, price_cents, session_count)
    values ('Pack vazio', 45, 32000, 0)
  $$,
  '23514',
  'new row for relation "services" violates check constraint "services_session_count_is_at_least_one"',
  'a service has at least one session'
);

select throws_ok(
  $$
    insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
    values ('00000000-0000-0000-0000-000000000701', 0, '09:00', '13:00')
  $$,
  '23514',
  'new row for relation "working_hours" violates check constraint "working_hours_weekday_is_iso"',
  'weekday cannot be below 1'
);
select throws_ok(
  $$
    insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
    values ('00000000-0000-0000-0000-000000000701', 8, '09:00', '13:00')
  $$,
  '23514',
  'new row for relation "working_hours" violates check constraint "working_hours_weekday_is_iso"',
  'weekday cannot be above 7'
);
select throws_ok(
  $$
    insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
    values ('00000000-0000-0000-0000-000000000701', 1, '13:00', '13:00')
  $$,
  '23514',
  'new row for relation "working_hours" violates check constraint "working_hours_ends_after_start"',
  'working hours must end after they start'
);
select throws_ok(
  $$
    insert into public.time_off (starts_at, ends_at)
    values ('2026-08-10 09:00+00', '2026-08-10 09:00+00')
  $$,
  '23514',
  'new row for relation "time_off" violates check constraint "time_off_ends_after_start"',
  'time off must end after it starts'
);

insert into auth.users (id) values ('00000000-0000-0000-0000-000000000001');
insert into public.staff (id, full_name, role)
values ('00000000-0000-0000-0000-000000000001', 'Pessoa de Teste', 'rececao');
delete from auth.users where id = '00000000-0000-0000-0000-000000000001';

select is_empty(
  $$ select id from public.staff where id = '00000000-0000-0000-0000-000000000001' $$,
  'deleting a user deletes the staff row'
);

select volatility_is(
  'public',
  'lisbon_timestamp',
  array['date', 'time without time zone'],
  'stable',
  'lisbon_timestamp is stable'
);

select is(
  public.lisbon_timestamp('2026-03-28', '10:00'),
  '2026-03-28 10:00:00+00'::timestamptz,
  'the day before clocks go forward, Lisbon is on UTC'
);
select is(
  public.lisbon_timestamp('2026-03-29', '10:00'),
  '2026-03-29 09:00:00+00'::timestamptz,
  'the day clocks go forward, Lisbon is one hour ahead of UTC'
);
select is(
  public.lisbon_timestamp('2026-03-30', '10:00'),
  '2026-03-30 09:00:00+00'::timestamptz,
  'the day after clocks go forward, Lisbon is one hour ahead of UTC'
);
select is(
  public.lisbon_timestamp('2026-10-24', '10:00'),
  '2026-10-24 09:00:00+00'::timestamptz,
  'the day before clocks go back, Lisbon is one hour ahead of UTC'
);
select is(
  public.lisbon_timestamp('2026-10-25', '10:00'),
  '2026-10-25 10:00:00+00'::timestamptz,
  'the day clocks go back, Lisbon is on UTC'
);
select is(
  public.lisbon_timestamp('2026-10-26', '10:00'),
  '2026-10-26 10:00:00+00'::timestamptz,
  'the day after clocks go back, Lisbon is on UTC'
);

select * from finish();

rollback;
