begin;

select plan(39);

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

insert into public.services
  (id, name, description, duration_minutes, price_cents, session_count, bookable_online, active, sort_order)
values
  ('00000000-0000-0000-0000-000000000201', 'Avaliação de teste', 'Primeira.', 60, 4500, 1, true, true, 1),
  ('00000000-0000-0000-0000-000000000202', 'Sessão de teste', 'Seguinte.', 45, 3500, 1, true, true, 2),
  ('00000000-0000-0000-0000-000000000203', 'Pack de teste', 'Várias.', 45, 32000, 10, false, true, 3);

insert into public.patients (id, full_name, phone)
values ('00000000-0000-0000-0000-000000000501', 'Ana Teste', '912000001');

insert into public.appointments
  (id, physiotherapist_id, patient_id, service_id, starts_at, ends_at, source)
values (
  '00000000-0000-0000-0000-000000000601',
  '00000000-0000-0000-0000-000000000701',
  '00000000-0000-0000-0000-000000000501',
  '00000000-0000-0000-0000-000000000202',
  '2030-05-06 10:00+00',
  '2030-05-06 10:45+00',
  'online'
);

create temporary table services_before as select * from public.services;
grant select on services_before to authenticated;

create function pg_temp.stored(service_number int)
returns text
language sql
security definer
as $$
  select price_cents || ' ' || duration_minutes || ' ' || active
  from public.services
  where id = ('00000000-0000-0000-0000-000000000' || service_number)::uuid
$$;

create function pg_temp.save(
  service_number int,
  new_price_cents int,
  new_duration_minutes int,
  new_active boolean
)
returns jsonb
language sql
as $$
  select public.save_service(
    ('00000000-0000-0000-0000-000000000' || service_number)::uuid,
    split_part(pg_temp.stored(service_number), ' ', 1)::int,
    split_part(pg_temp.stored(service_number), ' ', 2)::int,
    split_part(pg_temp.stored(service_number), ' ', 3)::boolean,
    new_price_cents,
    new_duration_minutes,
    new_active
  )
$$;

select is_definer(
  'public', 'save_service', array['uuid', 'integer', 'integer', 'boolean', 'integer', 'integer', 'boolean'],
  'save_service is security definer'
);

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select throws_ok(
  $$ select public.save_service('00000000-0000-0000-0000-000000000201', 4500, 60, true, 100, 60, true) $$,
  '42501',
  'permission denied for function save_service',
  'a visitor cannot save a service'
);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000101", "role": "authenticated"}';

select throws_ok(
  $$ select pg_temp.save(201, 5000, 60, true) $$,
  '42501', 'admin_only', 'reception cannot save a service'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000103", "role": "authenticated"}';

select throws_ok(
  $$ select pg_temp.save(201, 5000, 60, true) $$,
  '42501', 'admin_only', 'a signed-in user with no staff row cannot save a service'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000102", "role": "authenticated"}';

select throws_ok(
  $$ update public.services set name = 'Outro nome' $$,
  '42501', 'permission denied for table services', 'the admin cannot change a name directly'
);
select throws_ok(
  $$ update public.services set description = 'Outro texto' $$,
  '42501', 'permission denied for table services', 'the admin cannot change a description directly'
);
select throws_ok(
  $$ insert into public.services (name, duration_minutes, price_cents) values ('Novo', 45, 3500) $$,
  '42501', 'permission denied for table services', 'the admin cannot add a service'
);
select throws_ok(
  $$ delete from public.services $$,
  '42501', 'permission denied for table services', 'the admin cannot delete a service'
);

select throws_ok(
  $$ select public.save_service(null, 4500, 60, true, 5000, 60, true) $$,
  'P0001', 'invalid_details', 'the service is required'
);
select throws_ok(
  $$ select public.save_service('00000000-0000-0000-0000-000000000201', null, 60, true, 5000, 60, true) $$,
  'P0001', 'invalid_details', 'the values that were seen are required'
);
select throws_ok(
  $$ select pg_temp.save(201, null, 60, true) $$,
  'P0001', 'invalid_details', 'a price is required'
);
select throws_ok(
  $$ select pg_temp.save(201, 99, 60, true) $$,
  'P0001', 'price_out_of_range', 'a price under 1 euro is refused'
);
select throws_ok(
  $$ select pg_temp.save(201, 100001, 60, true) $$,
  'P0001', 'price_out_of_range', 'a price over 1000 euros is refused'
);
select throws_ok(
  $$ select pg_temp.save(201, 4500, 0, true) $$,
  'P0001', 'invalid_duration', 'a duration under 15 minutes is refused'
);
select throws_ok(
  $$ select pg_temp.save(201, 4500, 135, true) $$,
  'P0001', 'invalid_duration', 'a duration over 120 minutes is refused'
);
select throws_ok(
  $$ select pg_temp.save(201, 4500, 50, true) $$,
  'P0001', 'invalid_duration', 'a duration off the quarter hour is refused'
);
select throws_ok(
  $$ select public.save_service('00000000-0000-0000-0000-000000000299', 4500, 60, true, 5000, 60, true) $$,
  'P0001', 'service_not_found', 'an unknown service is refused'
);
select results_eq(
  $$ select * from public.services order by id $$,
  $$ select * from services_before order by id $$,
  'no refusal changed anything'
);

select is(
  pg_temp.save(201, 100, 15, true), '{"saved": true}'::jsonb,
  'the lowest price and the shortest duration are saved'
);
select is(pg_temp.stored(201), '100 15 true', 'they are stored');
select is(
  pg_temp.save(201, 100000, 120, true), '{"saved": true}'::jsonb,
  'the highest price and the longest duration are saved'
);
select is(pg_temp.stored(201), '100000 120 true', 'they are stored too');
select results_eq(
  $$
    select name, description, session_count, bookable_online, sort_order
    from public.services
    order by id
  $$,
  $$
    select name, description, session_count, bookable_online, sort_order
    from services_before
    order by id
  $$,
  'saving leaves the texts, sessions, online booking and order alone'
);

select throws_ok(
  $$ select public.save_service('00000000-0000-0000-0000-000000000201', 4500, 60, true, 5000, 60, true) $$,
  'P0001', 'service_changed', 'a save over values that changed meanwhile is refused'
);
select throws_ok(
  $$ select public.save_service('00000000-0000-0000-0000-000000000201', 100000, 90, true, 5000, 60, true) $$,
  'P0001', 'service_changed', 'a changed duration alone is noticed'
);
select throws_ok(
  $$ select public.save_service('00000000-0000-0000-0000-000000000201', 100000, 120, false, 5000, 60, true) $$,
  'P0001', 'service_changed', 'a changed state alone is noticed'
);
select is(pg_temp.stored(201), '100000 120 true', 'nothing was saved');
select is(
  public.save_service('00000000-0000-0000-0000-000000000201', 4500, 60, true, 100000, 120, true),
  '{"saved": true}'::jsonb,
  'a second try after a lost reply counts as saved'
);

select is(
  pg_temp.save(202, 3500, 60, true), '{"saved": true}'::jsonb, 'a new duration is saved'
);
select is(
  (select ends_at from public.appointments where id = '00000000-0000-0000-0000-000000000601'),
  '2030-05-06 10:45+00'::timestamptz,
  'a booked appointment keeps its end'
);

select is(
  pg_temp.save(201, 100000, 120, false), '{"saved": true}'::jsonb,
  'a service is turned off while another can still be booked online'
);
select throws_ok(
  $$ select pg_temp.save(202, 3500, 60, false) $$,
  'P0001', 'last_bookable_service',
  'the last service booked online stays on, even with a pack still active'
);
select is(pg_temp.stored(202), '3500 60 true', 'it is still on');
select is(
  pg_temp.save(202, 4000, 60, true), '{"saved": true}'::jsonb,
  'the last bookable service can still change its price'
);
select is(
  pg_temp.save(203, 30000, 45, false), '{"saved": true}'::jsonb,
  'a service not booked online can always be turned off'
);
select is(
  (select status::text from public.appointments where id = '00000000-0000-0000-0000-000000000601'),
  'confirmada',
  'booked appointments stay booked'
);
select is(
  pg_temp.save(201, 100000, 120, true), '{"saved": true}'::jsonb, 'a service is turned on again'
);
select is(
  pg_temp.save(202, 4000, 60, false), '{"saved": true}'::jsonb,
  'then the other one can be turned off'
);
select is(pg_temp.stored(202), '4000 60 false', 'it is off');

reset role;

select * from finish();

rollback;
