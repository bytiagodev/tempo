begin;

select plan(35);

truncate
  public.physiotherapists,
  public.appointments,
  public.patients,
  public.services,
  public.working_hours,
  public.time_off;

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

insert into public.physiotherapists (id, full_name)
values ('00000000-0000-0000-0000-000000000701', 'Primeira Pessoa');

select results_eq(
  $$ select active, sort_order from public.physiotherapists $$,
  $$ values (true, 0) $$,
  'a physiotherapist is active and first in order by default'
);

insert into public.physiotherapists (id, full_name, active, sort_order)
values
  ('00000000-0000-0000-0000-000000000702', 'Segunda Pessoa', true, 2),
  ('00000000-0000-0000-0000-000000000703', 'Pessoa Inativa', false, 3),
  ('00000000-0000-0000-0000-000000000704', 'Só com Horário', true, 4),
  ('00000000-0000-0000-0000-000000000705', 'Só com Ausência', true, 5);

select is(
  (select relrowsecurity from pg_class where oid = 'public.physiotherapists'::regclass),
  true,
  'physiotherapists has row level security'
);
select col_not_null(
  'public', 'working_hours', 'physiotherapist_id', 'working hours always belong to a physiotherapist'
);
select col_not_null(
  'public', 'appointments', 'physiotherapist_id', 'an appointment always has a physiotherapist'
);
select col_is_null(
  'public', 'time_off', 'physiotherapist_id', 'time off can be for the whole clinic'
);
select has_index(
  'public', 'working_hours', 'working_hours_physiotherapist_id_index', 'working hours are indexed by physiotherapist'
);
select has_index(
  'public', 'appointments', 'appointments_physiotherapist_id_index', 'appointments are indexed by physiotherapist'
);
select has_index(
  'public', 'time_off', 'time_off_physiotherapist_id_index', 'time off is indexed by physiotherapist'
);

prepare book(uuid, timestamptz, timestamptz) as
  insert into public.appointments (physiotherapist_id, patient_id, service_id, starts_at, ends_at, source)
  values (
    $1,
    '00000000-0000-0000-0000-000000000501',
    '00000000-0000-0000-0000-000000000201',
    $2,
    $3,
    'rececao'
  );

select lives_ok(
  $$ execute book('00000000-0000-0000-0000-000000000701', '2030-05-06 10:00+00', '2030-05-06 10:45+00') $$,
  'the first physiotherapist gets an appointment'
);
select lives_ok(
  $$ execute book('00000000-0000-0000-0000-000000000702', '2030-05-06 10:00+00', '2030-05-06 10:45+00') $$,
  'another physiotherapist can have an appointment at the same time'
);
select throws_ok(
  $$ execute book('00000000-0000-0000-0000-000000000702', '2030-05-06 10:30+00', '2030-05-06 11:15+00') $$,
  '23P01',
  'conflicting key value violates exclusion constraint "no_overlap"',
  'one physiotherapist never has two appointments at the same time'
);
select lives_ok(
  $$ execute book('00000000-0000-0000-0000-000000000702', '2030-05-06 10:45+00', '2030-05-06 11:30+00') $$,
  'one physiotherapist can have back to back appointments'
);
select throws_ok(
  $$
    update public.appointments
    set physiotherapist_id = '00000000-0000-0000-0000-000000000702'
    where physiotherapist_id = '00000000-0000-0000-0000-000000000701'
  $$,
  '23P01',
  'conflicting key value violates exclusion constraint "no_overlap"',
  'an appointment cannot move to a physiotherapist who is busy then'
);

insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
values ('00000000-0000-0000-0000-000000000704', 1, '09:00', '13:00');
insert into public.time_off (physiotherapist_id, starts_at, ends_at)
values ('00000000-0000-0000-0000-000000000705', '2030-05-06 08:00+00', '2030-05-06 12:00+00');

select throws_ok(
  $$ delete from public.physiotherapists where id = '00000000-0000-0000-0000-000000000701' $$,
  '23503',
  'update or delete on table "physiotherapists" violates foreign key constraint "appointments_physiotherapist_id_fkey" on table "appointments"',
  'a physiotherapist with appointments cannot be deleted'
);
select throws_ok(
  $$ delete from public.physiotherapists where id = '00000000-0000-0000-0000-000000000704' $$,
  '23503',
  'update or delete on table "physiotherapists" violates foreign key constraint "working_hours_physiotherapist_id_fkey" on table "working_hours"',
  'a physiotherapist with working hours cannot be deleted'
);
select throws_ok(
  $$ delete from public.physiotherapists where id = '00000000-0000-0000-0000-000000000705' $$,
  '23503',
  'update or delete on table "physiotherapists" violates foreign key constraint "time_off_physiotherapist_id_fkey" on table "time_off"',
  'a physiotherapist with time off cannot be deleted'
);

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select results_eq(
  $$ select full_name from public.physiotherapists order by sort_order $$,
  $$ values ('Primeira Pessoa'), ('Segunda Pessoa'), ('Só com Horário'), ('Só com Ausência') $$,
  'anon reads the active physiotherapists only'
);
select throws_ok(
  $$ insert into public.physiotherapists (full_name) values ('Intruso') $$,
  '42501',
  'permission denied for table physiotherapists',
  'anon cannot add a physiotherapist'
);
select throws_ok(
  $$ update public.physiotherapists set active = false $$,
  '42501',
  'permission denied for table physiotherapists',
  'anon cannot change a physiotherapist'
);
select throws_ok(
  $$ delete from public.physiotherapists $$,
  '42501',
  'permission denied for table physiotherapists',
  'anon cannot delete a physiotherapist'
);

reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000103", "role": "authenticated"}';

select is_empty(
  $$ select id from public.physiotherapists $$,
  'a user with no staff row sees no physiotherapists'
);

reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000101", "role": "authenticated"}';

select is(
  (select count(*)::int from public.physiotherapists),
  5,
  'rececao reads every physiotherapist, inactive ones too'
);
select throws_ok(
  $$ insert into public.physiotherapists (full_name) values ('Nova Pessoa') $$,
  '42501',
  'permission denied for table physiotherapists',
  'rececao cannot add a physiotherapist'
);
select throws_ok(
  $$ update public.physiotherapists set active = false $$,
  '42501',
  'permission denied for table physiotherapists',
  'rececao cannot change a physiotherapist'
);
select throws_ok(
  $$ delete from public.physiotherapists $$,
  '42501',
  'permission denied for table physiotherapists',
  'rececao cannot delete a physiotherapist'
);
select results_eq(
  $$
    insert into public.time_off (physiotherapist_id, starts_at, ends_at)
    values
      ('00000000-0000-0000-0000-000000000702', '2030-09-01 08:00+00', '2030-09-01 12:00+00'),
      (null, '2030-09-02 08:00+00', '2030-09-02 12:00+00')
    returning physiotherapist_id
  $$,
  $$ values ('00000000-0000-0000-0000-000000000702'::uuid), (null) $$,
  'rececao adds time off for one physiotherapist and for the whole clinic'
);
select results_eq(
  $$ select distinct physiotherapist_id from public.appointments order by 1 $$,
  $$
    values
      ('00000000-0000-0000-0000-000000000701'::uuid),
      ('00000000-0000-0000-0000-000000000702')
  $$,
  'rececao reads the appointments of every physiotherapist'
);

reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000102", "role": "authenticated"}';

select is(
  (select count(*)::int from public.physiotherapists),
  5,
  'admin reads every physiotherapist, inactive ones too'
);
select throws_ok(
  $$ insert into public.physiotherapists (full_name) values ('Nova Pessoa') $$,
  '42501',
  'permission denied for table physiotherapists',
  'admin cannot add a physiotherapist through the API'
);
select throws_ok(
  $$ update public.physiotherapists set active = false $$,
  '42501',
  'permission denied for table physiotherapists',
  'admin cannot change a physiotherapist through the API'
);
select throws_ok(
  $$ delete from public.physiotherapists $$,
  '42501',
  'permission denied for table physiotherapists',
  'admin cannot delete a physiotherapist through the API'
);
select results_eq(
  $$
    insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
    values ('00000000-0000-0000-0000-000000000702', 2, '10:00', '12:00')
    returning physiotherapist_id
  $$,
  $$ values ('00000000-0000-0000-0000-000000000702'::uuid) $$,
  'admin adds working hours for one physiotherapist'
);
select throws_ok(
  $$ insert into public.working_hours (weekday, starts_at, ends_at) values (2, '14:00', '16:00') $$,
  '23502',
  'null value in column "physiotherapist_id" of relation "working_hours" violates not-null constraint',
  'admin cannot add working hours without a physiotherapist'
);

reset role;

select is(
  (select count(*)::int from public.physiotherapists where active),
  4,
  'no physiotherapist was changed or deleted'
);
select is(
  (select count(*)::int from public.appointments),
  3,
  'the refused appointment was not kept'
);

select * from finish();

rollback;
