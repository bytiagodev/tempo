begin;

select plan(76);

truncate
  public.physiotherapists,
  public.appointments,
  public.patients,
  public.services,
  public.working_hours,
  public.time_off;

insert into public.physiotherapists (id, full_name)
values ('00000000-0000-0000-0000-000000000701', 'Fisioterapeuta de Teste');

insert into auth.users (id)
values
  ('00000000-0000-0000-0000-000000000101'),
  ('00000000-0000-0000-0000-000000000102'),
  ('00000000-0000-0000-0000-000000000103');

insert into public.staff (id, full_name, role)
values
  ('00000000-0000-0000-0000-000000000101', 'Rececionista de Teste', 'rececao'),
  ('00000000-0000-0000-0000-000000000102', 'Administradora de Teste', 'admin');

insert into public.services (id, name, duration_minutes, price_cents, active)
values
  ('00000000-0000-0000-0000-000000000201', 'Sessão ativa', 45, 3500, true),
  ('00000000-0000-0000-0000-000000000202', 'Serviço antigo', 30, 2000, false);

insert into public.working_hours (id, physiotherapist_id, weekday, starts_at, ends_at)
values (
  '00000000-0000-0000-0000-000000000301',
  '00000000-0000-0000-0000-000000000701',
  1,
  '09:00',
  '13:00'
);

insert into public.time_off (id, starts_at, ends_at, reason)
values ('00000000-0000-0000-0000-000000000401', '2030-08-10 08:00+00', '2030-08-10 12:00+00', 'Formação');

insert into public.patients (id, full_name, phone)
values ('00000000-0000-0000-0000-000000000501', 'Ana Teste', '912000001');

insert into public.appointments
  (id, physiotherapist_id, patient_id, service_id, starts_at, ends_at, source)
values (
  '00000000-0000-0000-0000-000000000601',
  '00000000-0000-0000-0000-000000000701',
  '00000000-0000-0000-0000-000000000501',
  '00000000-0000-0000-0000-000000000201',
  '2030-05-06 10:00+00',
  '2030-05-06 10:45+00',
  'online'
);

create temporary view table_privileges_by_role as
  select grantee.role_name, tables.table_name, privileges.privilege
  from (values ('anon'), ('authenticated')) as grantee (role_name)
  cross join (
    values
      ('physiotherapists'),
      ('services'),
      ('staff'),
      ('working_hours'),
      ('time_off'),
      ('patients'),
      ('appointments')
  ) as tables (table_name)
  cross join unnest(
    array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER']
  ) as privileges (privilege)
  where has_table_privilege(grantee.role_name, 'public.' || tables.table_name, privileges.privilege);

select results_eq(
  $$
    select table_name, privilege
    from table_privileges_by_role
    where role_name = 'anon'
    order by 1, 2
  $$,
  $$ values ('physiotherapists', 'SELECT'), ('services', 'SELECT') $$,
  'anon holds no table privilege but reading physiotherapists and services'
);
select results_eq(
  $$
    select table_name, privilege
    from table_privileges_by_role
    where role_name = 'authenticated'
    order by 1, 2
  $$,
  $$
    values
      ('appointments', 'INSERT'),
      ('appointments', 'SELECT'),
      ('patients', 'INSERT'),
      ('patients', 'SELECT'),
      ('patients', 'UPDATE'),
      ('physiotherapists', 'SELECT'),
      ('services', 'INSERT'),
      ('services', 'SELECT'),
      ('services', 'UPDATE'),
      ('staff', 'SELECT'),
      ('time_off', 'DELETE'),
      ('time_off', 'INSERT'),
      ('time_off', 'SELECT'),
      ('time_off', 'UPDATE'),
      ('working_hours', 'DELETE'),
      ('working_hours', 'INSERT'),
      ('working_hours', 'SELECT'),
      ('working_hours', 'UPDATE')
  $$,
  'signed-in users hold only the privileges some staff role needs'
);
select volatility_is(
  'public',
  'current_staff_role',
  array[]::text[],
  'stable',
  'current_staff_role is stable'
);
select is_definer('public', 'current_staff_role', array[]::text[], 'current_staff_role is security definer');

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select results_eq(
  $$ select id from public.services $$,
  $$ values ('00000000-0000-0000-0000-000000000201'::uuid) $$,
  'anon reads active services'
);
select is_empty(
  $$ select id from public.services where not active $$,
  'anon cannot see inactive services'
);
select throws_ok(
  $$ insert into public.services (name, duration_minutes, price_cents) values ('Novo', 45, 3500) $$,
  '42501',
  'permission denied for table services',
  'anon cannot add a service'
);
select throws_ok(
  $$ update public.services set price_cents = 0 $$,
  '42501',
  'permission denied for table services',
  'anon cannot change a service'
);
select throws_ok(
  $$ delete from public.services $$,
  '42501',
  'permission denied for table services',
  'anon cannot delete a service'
);
select throws_ok(
  $$ select id from public.staff $$,
  '42501',
  'permission denied for table staff',
  'anon cannot read staff'
);
select throws_ok(
  $$ select id from public.working_hours $$,
  '42501',
  'permission denied for table working_hours',
  'anon cannot read working hours'
);
select throws_ok(
  $$ select id from public.time_off $$,
  '42501',
  'permission denied for table time_off',
  'anon cannot read time off'
);
select throws_ok(
  $$ select id from public.patients $$,
  '42501',
  'permission denied for table patients',
  'anon cannot read patients'
);
select throws_ok(
  $$ select id from public.appointments $$,
  '42501',
  'permission denied for table appointments',
  'anon cannot read appointments'
);
select throws_ok(
  $$ insert into public.patients (full_name, phone) values ('Intruso', '913000000') $$,
  '42501',
  'permission denied for table patients',
  'anon cannot add a patient'
);
select throws_ok(
  $$
    insert into public.appointments (patient_id, service_id, starts_at, ends_at, source)
    values (
      '00000000-0000-0000-0000-000000000501',
      '00000000-0000-0000-0000-000000000201',
      '2030-05-07 10:00+00',
      '2030-05-07 10:45+00',
      'online'
    )
  $$,
  '42501',
  'permission denied for table appointments',
  'anon cannot add an appointment directly'
);
select throws_ok(
  $$ select public.lisbon_timestamp('2030-01-01', '10:00') $$,
  '42501',
  'permission denied for function lisbon_timestamp',
  'anon cannot execute lisbon_timestamp'
);
select throws_ok(
  $$ select public.normalize_patient_name('Ana') $$,
  '42501',
  'permission denied for function normalize_patient_name',
  'anon cannot execute normalize_patient_name'
);
select throws_ok(
  $$ select public.generate_appointment_reference() $$,
  '42501',
  'permission denied for function generate_appointment_reference',
  'anon cannot execute generate_appointment_reference'
);
select throws_ok(
  $$ select public.current_staff_role() $$,
  '42501',
  'permission denied for function current_staff_role',
  'anon cannot execute current_staff_role'
);

reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000103", "role": "authenticated"}';

select is(
  public.current_staff_role(),
  null::public.staff_role,
  'a signed-in user with no staff row has no role'
);
select is_empty($$ select id from public.services $$, 'a user with no staff row sees no services');
select is_empty($$ select id from public.staff $$, 'a user with no staff row sees no staff');
select is_empty($$ select id from public.working_hours $$, 'a user with no staff row sees no working hours');
select is_empty($$ select id from public.time_off $$, 'a user with no staff row sees no time off');
select is_empty($$ select id from public.patients $$, 'a user with no staff row sees no patients');
select is_empty($$ select id from public.appointments $$, 'a user with no staff row sees no appointments');
select throws_ok(
  $$ insert into public.time_off (starts_at, ends_at) values ('2030-09-01 08:00+00', '2030-09-01 12:00+00') $$,
  '42501',
  'new row violates row-level security policy for table "time_off"',
  'a user with no staff row cannot add time off'
);
select throws_ok(
  $$ insert into public.patients (full_name, phone) values ('Intruso', '913000000') $$,
  '42501',
  'new row violates row-level security policy for table "patients"',
  'a user with no staff row cannot add a patient'
);
select throws_ok(
  $$ update public.appointments set status = 'cancelada' $$,
  '42501',
  'permission denied for table appointments',
  'a user with no staff row cannot change appointments'
);

reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000101", "role": "authenticated"}';

select is(public.current_staff_role(), 'rececao'::public.staff_role, 'rececao gets its role');

select results_eq(
  $$ select id from public.services order by id $$,
  $$
    values
      ('00000000-0000-0000-0000-000000000201'::uuid),
      ('00000000-0000-0000-0000-000000000202'::uuid)
  $$,
  'rececao reads every service, inactive ones too'
);
select throws_ok(
  $$ insert into public.services (name, duration_minutes, price_cents) values ('Novo', 45, 3500) $$,
  '42501',
  'new row violates row-level security policy for table "services"',
  'rececao cannot add a service'
);
select is_empty(
  $$ update public.services set price_cents = 0 returning id $$,
  'rececao cannot change a service'
);
select throws_ok(
  $$ delete from public.services $$,
  '42501',
  'permission denied for table services',
  'rececao cannot delete a service'
);

select results_eq(
  $$ select id from public.staff $$,
  $$ values ('00000000-0000-0000-0000-000000000101'::uuid) $$,
  'rececao reads its own staff row'
);
select is_empty(
  $$ select id from public.staff where id = '00000000-0000-0000-0000-000000000102' $$,
  'rececao cannot read another staff row'
);
select throws_ok(
  $$ update public.staff set role = 'admin' $$,
  '42501',
  'permission denied for table staff',
  'rececao cannot change a staff row, its own included'
);

select results_eq(
  $$ select id from public.working_hours $$,
  $$ values ('00000000-0000-0000-0000-000000000301'::uuid) $$,
  'rececao reads working hours'
);
select throws_ok(
  $$ insert into public.working_hours (weekday, starts_at, ends_at) values (2, '09:00', '13:00') $$,
  '42501',
  'new row violates row-level security policy for table "working_hours"',
  'rececao cannot add working hours'
);
select is_empty(
  $$ update public.working_hours set ends_at = '12:00' returning id $$,
  'rececao cannot change working hours'
);
select is_empty(
  $$ delete from public.working_hours returning id $$,
  'rececao cannot delete working hours'
);

select results_eq(
  $$ select id from public.time_off $$,
  $$ values ('00000000-0000-0000-0000-000000000401'::uuid) $$,
  'rececao reads time off'
);
select results_eq(
  $$
    insert into public.time_off (starts_at, ends_at, reason)
    values ('2030-09-01 08:00+00', '2030-09-01 12:00+00', 'Feriado')
    returning reason
  $$,
  $$ values ('Feriado') $$,
  'rececao adds time off'
);
select results_eq(
  $$
    update public.time_off
    set reason = 'Formação externa'
    where id = '00000000-0000-0000-0000-000000000401'
    returning reason
  $$,
  $$ values ('Formação externa') $$,
  'rececao changes time off'
);
select results_eq(
  $$ delete from public.time_off where reason = 'Feriado' returning reason $$,
  $$ values ('Feriado') $$,
  'rececao deletes time off'
);

select results_eq(
  $$ select id from public.patients $$,
  $$ values ('00000000-0000-0000-0000-000000000501'::uuid) $$,
  'rececao reads patients'
);
select results_eq(
  $$
    insert into public.patients (id, full_name, phone)
    values ('00000000-0000-0000-0000-000000000502', 'Rui Teste', '912000002')
    returning full_name
  $$,
  $$ values ('Rui Teste') $$,
  'rececao adds a patient'
);
select results_eq(
  $$
    update public.patients
    set internal_note = 'Prefere de manhã'
    where id = '00000000-0000-0000-0000-000000000501'
    returning internal_note
  $$,
  $$ values ('Prefere de manhã') $$,
  'rececao changes a patient'
);
select throws_ok(
  $$ delete from public.patients where id = '00000000-0000-0000-0000-000000000502' $$,
  '42501',
  'permission denied for table patients',
  'rececao cannot delete a patient'
);

select results_eq(
  $$ select id from public.appointments $$,
  $$ values ('00000000-0000-0000-0000-000000000601'::uuid) $$,
  'rececao reads appointments'
);
select results_eq(
  $$
    insert into public.appointments
      (physiotherapist_id, patient_id, service_id, starts_at, ends_at, source)
    values (
      '00000000-0000-0000-0000-000000000701',
      '00000000-0000-0000-0000-000000000502',
      '00000000-0000-0000-0000-000000000201',
      '2030-05-07 10:00+00',
      '2030-05-07 10:45+00',
      'rececao'
    )
    returning reference ~ '^TP-[2-9A-HJKMNP-Z]{4}$'
  $$,
  $$ values (true) $$,
  'rececao adds an appointment and it gets a reference'
);
select throws_ok(
  $$
    update public.appointments
    set status = 'concluida'
    where id = '00000000-0000-0000-0000-000000000601'
  $$,
  '42501',
  'permission denied for table appointments',
  'rececao cannot change an appointment directly'
);
select throws_ok(
  $$ delete from public.appointments $$,
  '42501',
  'permission denied for table appointments',
  'rececao cannot delete an appointment'
);

reset role;

select results_eq(
  $$ select name, price_cents from public.services order by name $$,
  $$ values ('Serviço antigo', 2000), ('Sessão ativa', 3500) $$,
  'services are untouched after rececao tried to change them'
);
select results_eq(
  $$ select id, ends_at from public.working_hours $$,
  $$ values ('00000000-0000-0000-0000-000000000301'::uuid, '13:00'::time) $$,
  'working hours are untouched after rececao tried to change and delete them'
);
select results_eq(
  $$ select status::text from public.appointments where id = '00000000-0000-0000-0000-000000000601' $$,
  $$ values ('confirmada') $$,
  'the appointment is untouched after direct changes were tried'
);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000102", "role": "authenticated"}';

select is(public.current_staff_role(), 'admin'::public.staff_role, 'admin gets its role');

select results_eq(
  $$ select id from public.services order by id $$,
  $$
    values
      ('00000000-0000-0000-0000-000000000201'::uuid),
      ('00000000-0000-0000-0000-000000000202'::uuid)
  $$,
  'admin reads every service'
);
select results_eq(
  $$
    insert into public.services (name, duration_minutes, price_cents)
    values ('Pack de 10 sessões', 45, 32000)
    returning name
  $$,
  $$ values ('Pack de 10 sessões') $$,
  'admin adds a service'
);
select results_eq(
  $$
    update public.services
    set active = true
    where id = '00000000-0000-0000-0000-000000000202'
    returning active
  $$,
  $$ values (true) $$,
  'admin changes a service'
);
select throws_ok(
  $$ delete from public.services where name = 'Pack de 10 sessões' $$,
  '42501',
  'permission denied for table services',
  'admin cannot delete a service'
);

select results_eq(
  $$ select id from public.staff order by id $$,
  $$
    values
      ('00000000-0000-0000-0000-000000000101'::uuid),
      ('00000000-0000-0000-0000-000000000102'::uuid)
  $$,
  'admin reads every staff row'
);
select throws_ok(
  $$
    insert into public.staff (id, full_name, role)
    values ('00000000-0000-0000-0000-000000000103', 'Nova Pessoa', 'admin')
  $$,
  '42501',
  'permission denied for table staff',
  'admin cannot add staff through the API'
);
select throws_ok(
  $$ update public.staff set full_name = 'Outro Nome' $$,
  '42501',
  'permission denied for table staff',
  'admin cannot change staff through the API'
);

select results_eq(
  $$
    insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
    values ('00000000-0000-0000-0000-000000000701', 6, '09:00', '13:00')
    returning weekday
  $$,
  $$ values (6::smallint) $$,
  'admin adds working hours'
);
select results_eq(
  $$
    update public.working_hours
    set ends_at = '12:30'
    where id = '00000000-0000-0000-0000-000000000301'
    returning ends_at
  $$,
  $$ values ('12:30'::time) $$,
  'admin changes working hours'
);
select results_eq(
  $$ delete from public.working_hours where weekday = 6 returning weekday $$,
  $$ values (6::smallint) $$,
  'admin deletes working hours'
);

select results_eq(
  $$
    insert into public.time_off (starts_at, ends_at)
    values ('2030-10-01 08:00+00', '2030-10-01 12:00+00')
    returning starts_at
  $$,
  $$ values ('2030-10-01 08:00+00'::timestamptz) $$,
  'admin adds time off'
);
select results_eq(
  $$ delete from public.time_off where starts_at = '2030-10-01 08:00+00' returning starts_at $$,
  $$ values ('2030-10-01 08:00+00'::timestamptz) $$,
  'admin deletes time off'
);

select results_eq(
  $$
    update public.patients
    set email = 'ana@example.com'
    where id = '00000000-0000-0000-0000-000000000501'
    returning email
  $$,
  $$ values ('ana@example.com') $$,
  'admin changes a patient'
);
select throws_ok(
  $$ delete from public.patients where id = '00000000-0000-0000-0000-000000000502' $$,
  '42501',
  'permission denied for table patients',
  'admin cannot delete a patient'
);

select throws_ok(
  $$
    update public.appointments
    set status = 'cancelada'
    where id = '00000000-0000-0000-0000-000000000601'
  $$,
  '42501',
  'permission denied for table appointments',
  'admin cannot change an appointment directly'
);
select throws_ok(
  $$ delete from public.appointments $$,
  '42501',
  'permission denied for table appointments',
  'admin cannot delete an appointment'
);

reset role;

select results_eq(
  $$ select count(*)::int from public.patients $$,
  $$ values (2) $$,
  'no patient was deleted'
);
select results_eq(
  $$ select count(*)::int from public.appointments $$,
  $$ values (2) $$,
  'no appointment was deleted'
);

select * from finish();

rollback;
