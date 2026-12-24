begin;

select plan(47);

select is(
  public.easter_sunday(known.easter_year),
  known.easter_day::date,
  'Easter ' || known.easter_year || ' is on ' || known.easter_day
)
from (
  values
    (1954, '1954-04-18'),
    (2008, '2008-03-23'),
    (2024, '2024-03-31'),
    (2025, '2025-04-20'),
    (2026, '2026-04-05'),
    (2027, '2027-03-28'),
    (2030, '2030-04-21'),
    (2038, '2038-04-25'),
    (2049, '2049-04-18'),
    (2285, '2285-03-22')
) as known (easter_year, easter_day);

select results_eq(
  $$ select holiday_date, holiday_name from public.portuguese_holidays(2026) order by holiday_date $$,
  $$
    values
      ('2026-01-01'::date, 'Ano Novo'),
      ('2026-04-03', 'Sexta-feira Santa'),
      ('2026-04-05', 'Páscoa'),
      ('2026-04-25', 'Dia da Liberdade'),
      ('2026-05-01', 'Dia do Trabalhador'),
      ('2026-06-04', 'Corpo de Deus'),
      ('2026-06-10', 'Dia de Portugal'),
      ('2026-08-15', 'Assunção de Nossa Senhora'),
      ('2026-10-05', 'Implantação da República'),
      ('2026-11-01', 'Dia de Todos os Santos'),
      ('2026-12-01', 'Restauração da Independência'),
      ('2026-12-08', 'Imaculada Conceição'),
      ('2026-12-25', 'Natal')
  $$,
  'the thirteen national holidays are each on their date'
);

select is(
  (
    select count(*)::int
    from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname in ('easter_sunday', 'portuguese_holidays', 'reset_demo_data')
      and 'search_path=""' = any (proconfig)
  ),
  3,
  'the three functions run with an empty search_path'
);

select is_empty(
  $$
    select grantee.role_name, functions.signature
    from (values ('anon'), ('authenticated'), ('service_role')) as grantee (role_name)
    cross join (
      values
        ('public.easter_sunday(int)'),
        ('public.portuguese_holidays(int)'),
        ('public.reset_demo_data(timestamptz)')
    ) as functions (signature)
    where has_function_privilege(grantee.role_name, functions.signature, 'EXECUTE')
  $$,
  'no API role can execute the reset or the holiday functions'
);

set local role anon;

select throws_ok(
  $$ select public.reset_demo_data() $$,
  '42501',
  'permission denied for function reset_demo_data',
  'anon cannot reset the demo data'
);

reset role;

select results_eq(
  $$ select schedule, command, active, username, database from cron.job where jobname = 'reset-demo-data' $$,
  $$
    values (
      '30 3 * * *',
      $command$select public.reset_demo_data(); delete from cron.job_run_details where end_time < now() - interval '7 days'$command$,
      true,
      'postgres',
      'postgres'
    )
  $$,
  'one active job resets the demo data at 03:30 UTC and trims its history'
);

select lives_ok(
  $$ select public.reset_demo_data('2026-12-01 12:00+00') $$,
  'the reset runs for a day in winter'
);

select results_eq(
  $$ select starts_at, ends_at, reason from public.time_off order by starts_at $$,
  $$
    values
      ('2026-12-01 00:00+00'::timestamptz, '2026-12-02 00:00+00'::timestamptz, 'Feriado: Restauração da Independência'),
      ('2026-12-08 00:00+00', '2026-12-09 00:00+00', 'Feriado: Imaculada Conceição'),
      ('2026-12-09 14:30+00', '2026-12-09 19:30+00', 'Formação'),
      ('2026-12-25 00:00+00', '2026-12-26 00:00+00', 'Feriado: Natal'),
      ('2027-01-01 00:00+00', '2027-01-02 00:00+00', 'Feriado: Ano Novo'),
      ('2027-03-26 00:00+00', '2027-03-27 00:00+00', 'Feriado: Sexta-feira Santa'),
      ('2027-03-28 00:00+00', '2027-03-28 23:00+00', 'Feriado: Páscoa'),
      ('2027-04-24 23:00+00', '2027-04-25 23:00+00', 'Feriado: Dia da Liberdade'),
      ('2027-04-30 23:00+00', '2027-05-01 23:00+00', 'Feriado: Dia do Trabalhador'),
      ('2027-05-26 23:00+00', '2027-05-27 23:00+00', 'Feriado: Corpo de Deus')
  $$,
  'the holidays around the turn of the year and up to 180 days ahead cover whole Lisbon days, and one afternoon is taken'
);

select is(
  public.is_bookable_start(
    '00000000-0000-4000-8000-000000000101',
    public.lisbon_timestamp('2026-12-24', '10:00'),
    45,
    '2026-12-01 12:00+00'
  ),
  true,
  '24 December can be booked'
);

select is(
  public.is_bookable_start(
    '00000000-0000-4000-8000-000000000101',
    public.lisbon_timestamp('2026-12-25', '10:00'),
    45,
    '2026-12-01 12:00+00'
  ),
  false,
  '25 December cannot be booked'
);

create temporary view demo_state as
  select 'services' as source_table, to_jsonb(services) as contents from public.services
  union all
  select 'physiotherapists', to_jsonb(physiotherapists) from public.physiotherapists
  union all
  select 'working_hours', to_jsonb(working_hours) - 'id' from public.working_hours
  union all
  select 'time_off', to_jsonb(time_off) - 'id' from public.time_off
  union all
  select 'patients', to_jsonb(patients) - 'id' - 'created_at' from public.patients
  union all
  select
    'appointments',
    to_jsonb(appointments) - 'id' - 'reference' - 'patient_id' - 'created_at'
      || jsonb_build_object('patient_name', patients.full_name, 'patient_phone', patients.phone)
  from public.appointments
  join public.patients on patients.id = appointments.patient_id;

create temporary table seeded_state as select * from demo_state;

insert into auth.users (id) values ('00000000-0000-0000-0000-000000000901');
insert into public.staff (id, full_name, role)
values ('00000000-0000-0000-0000-000000000901', 'Conta de Teste', 'admin');

update public.services set price_cents = 1, active = false;
insert into public.services (name, duration_minutes, price_cents) values ('Serviço a mais', 30, 100);
update public.physiotherapists set full_name = 'Nome Trocado', active = false, sort_order = 9;
insert into public.physiotherapists (id, full_name)
values ('00000000-0000-0000-0000-000000000903', 'Fisioterapeuta a Mais');
delete from public.working_hours where weekday = 1;
insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
values ('00000000-0000-0000-0000-000000000903', 7, '09:00', '13:00');
delete from public.working_hours where weekday = 5;
update public.appointments set status = 'cancelada';
delete from public.time_off;
insert into public.time_off (physiotherapist_id, starts_at, ends_at, reason)
values ('00000000-0000-0000-0000-000000000903', '2030-05-07 00:00+00', '2030-05-08 00:00+00', 'Formação');
update public.patients set internal_note = 'Alterada';
insert into public.patients (id, full_name, phone)
values ('00000000-0000-0000-0000-000000000902', 'Visitante de Teste', '960000000');
insert into public.appointments
  (physiotherapist_id, patient_id, service_id, starts_at, ends_at, source)
values (
  '00000000-0000-0000-0000-000000000903',
  '00000000-0000-0000-0000-000000000902',
  '00000000-0000-4000-8000-000000000001',
  '2030-05-06 09:00+00',
  '2030-05-06 10:00+00',
  'online'
);

select lives_ok(
  $$ select public.reset_demo_data('2026-12-01 12:00+00') $$,
  'the reset runs over changed data'
);

select bag_eq(
  'select * from demo_state',
  'select * from seeded_state',
  'after changes, a reset gives exactly the seeded state'
);

select lives_ok(
  $$ select public.reset_demo_data('2026-12-01 12:00+00') $$,
  'the reset runs a second time'
);

select bag_eq(
  'select * from demo_state',
  'select * from seeded_state',
  'a second reset leaves the same rows'
);

select results_eq(
  $$ select id from public.services order by sort_order $$,
  $$
    values
      ('00000000-0000-4000-8000-000000000001'::uuid),
      ('00000000-0000-4000-8000-000000000002'),
      ('00000000-0000-4000-8000-000000000003')
  $$,
  'the services keep their ids across resets'
);

select results_eq(
  $$ select id, full_name, active, sort_order from public.physiotherapists order by sort_order $$,
  $$
    values
      ('00000000-0000-4000-8000-000000000101'::uuid, 'Joana Sarmento', true, 1),
      ('00000000-0000-4000-8000-000000000102', 'Duarte Meireles', true, 2)
  $$,
  'the reset leaves Joana and Duarte as the only physiotherapists, with fixed ids'
);

select is(
  (
    select count(*)::int
    from public.time_off
    where reason like 'Feriado: %' and physiotherapist_id is not null
  ),
  0,
  'the holidays close the whole clinic'
);

select is(
  (select count(*)::int from public.staff where id = '00000000-0000-0000-0000-000000000901'),
  1,
  'the reset leaves staff alone'
);

select is(
  (select count(*)::int from auth.users where id = '00000000-0000-0000-0000-000000000901'),
  1,
  'the reset leaves the accounts alone'
);

select lives_ok(
  $$ select public.reset_demo_data('2026-06-01 12:00+00') $$,
  'the reset runs for a day in summer'
);

select results_eq(
  $$ select starts_at, ends_at, reason from public.time_off order by starts_at $$,
  $$
    values
      ('2026-06-03 23:00+00'::timestamptz, '2026-06-04 23:00+00'::timestamptz, 'Feriado: Corpo de Deus'),
      ('2026-06-09 13:30+00', '2026-06-09 18:30+00', 'Formação'),
      ('2026-06-09 23:00+00', '2026-06-10 23:00+00', 'Feriado: Dia de Portugal'),
      ('2026-08-14 23:00+00', '2026-08-15 23:00+00', 'Feriado: Assunção de Nossa Senhora'),
      ('2026-10-04 23:00+00', '2026-10-05 23:00+00', 'Feriado: Implantação da República'),
      ('2026-11-01 00:00+00', '2026-11-02 00:00+00', 'Feriado: Dia de Todos os Santos')
  $$,
  'a holiday in summer time runs from Lisbon midnight to Lisbon midnight'
);

select is_empty(
  $$
    select appointments.starts_at
    from public.appointments
    join public.time_off
      on (time_off.physiotherapist_id is null
        or time_off.physiotherapist_id = appointments.physiotherapist_id)
      and appointments.starts_at < time_off.ends_at
      and appointments.ends_at > time_off.starts_at
  $$,
  'no appointment falls on a summer holiday'
);

select lives_ok(
  $$ select public.reset_demo_data('2026-12-20 12:00+00') $$,
  'the reset runs with several holidays among the appointment days'
);

select is_empty(
  $$
    select appointments.starts_at
    from public.appointments
    join public.time_off
      on (time_off.physiotherapist_id is null
        or time_off.physiotherapist_id = appointments.physiotherapist_id)
      and appointments.starts_at < time_off.ends_at
      and appointments.ends_at > time_off.starts_at
  $$,
  'no appointment falls on Christmas, New Year or the December holidays'
);

select lives_ok(
  $$ select public.reset_demo_data('2027-03-15 12:00+00') $$,
  'the reset runs across the change to summer time'
);

select results_eq(
  $$ select starts_at, ends_at from public.time_off where reason = 'Feriado: Páscoa' $$,
  $$ values ('2027-03-28 00:00+00'::timestamptz, '2027-03-28 23:00+00'::timestamptz) $$,
  'Easter on the day the clocks go forward lasts 23 hours'
);

select lives_ok(
  $$ select public.reset_demo_data('2026-01-22 12:00+00') $$,
  'the reset runs 21 days after a holiday'
);

select isnt_empty(
  $$ select id from public.time_off where reason = 'Feriado: Ano Novo' $$,
  'a holiday 21 days before today is included'
);

select lives_ok(
  $$ select public.reset_demo_data('2026-06-28 12:00+00') $$,
  'the reset runs 180 days before a holiday'
);

select isnt_empty(
  $$ select id from public.time_off where reason = 'Feriado: Natal' $$,
  'a holiday 180 days after today is included'
);

select lives_ok(
  $$ select public.reset_demo_data('2026-06-27 12:00+00') $$,
  'the reset runs 181 days before a holiday'
);

select is_empty(
  $$ select id from public.time_off where reason = 'Feriado: Natal' $$,
  'a holiday 181 days after today is not included'
);

select lives_ok(
  $$ select public.reset_demo_data('2026-06-27 23:30+00') $$,
  'the reset runs after Lisbon midnight and before UTC midnight'
);

select isnt_empty(
  $$ select id from public.time_off where reason = 'Feriado: Natal' $$,
  'the 180 days count from the day in Lisbon'
);

create temporary sequence reference_calls;

-- Replaced for this transaction only: the first two references are equal, the others are not.
create or replace function public.generate_appointment_reference()
returns text
language sql
volatile
set search_path = ''
as $$
  select 'TP-' || translate(
    lpad(greatest(nextval('pg_temp.reference_calls') - 1, 1)::text, 4, '0'), '01', 'AB'
  )
$$;

select lives_ok(
  $$ select public.reset_demo_data('2026-12-01 12:00+00') $$,
  'the reset survives two equal references'
);

select bag_eq(
  'select * from demo_state',
  'select * from seeded_state',
  'the repeated insert loses no appointment'
);

create or replace function public.generate_appointment_reference()
returns text
language sql
volatile
set search_path = ''
as $$
  select 'TP-2222'
$$;

update public.services set price_cents = 1;

select throws_ok(
  $$ select public.reset_demo_data('2026-12-01 12:00+00') $$,
  'XX000',
  'demo_reset_failed',
  'the reset fails when no insert can succeed'
);

select is(
  (select count(*)::int from public.services where price_cents = 1),
  3,
  'a failed reset changes nothing'
);

select * from finish();

rollback;
