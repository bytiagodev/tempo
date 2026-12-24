begin;

select plan(69);

truncate
  public.physiotherapists,
  public.appointments,
  public.patients,
  public.services,
  public.working_hours,
  public.time_off;

insert into public.physiotherapists (id, full_name)
values
  ('00000000-0000-0000-0000-000000000701', 'Primeira Pessoa'),
  ('00000000-0000-0000-0000-000000000702', 'Segunda Pessoa');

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

create function pg_temp.add_appointment(
  physiotherapist_id uuid,
  starts_at timestamptz,
  ends_at timestamptz,
  status text
)
returns uuid
language sql
as $$
  insert into public.appointments
    (physiotherapist_id, patient_id, service_id, starts_at, ends_at, status, source)
  values (
    $1,
    '00000000-0000-0000-0000-000000000501',
    '00000000-0000-0000-0000-000000000201',
    $2,
    $3,
    $4::public.appointment_status,
    'rececao'
  )
  returning id
$$;

create function pg_temp.attempt(
  appointment_start timestamptz,
  current_status text,
  expected_status text,
  new_status text
)
returns text
language plpgsql
as $$
declare
  appointment_id uuid;
  outcome text;
begin
  appointment_id := pg_temp.add_appointment(
    '00000000-0000-0000-0000-000000000701',
    appointment_start,
    appointment_start + interval '45 minutes',
    current_status
  );

  begin
    perform public.change_appointment_status(
      appointment_id,
      expected_status::public.appointment_status,
      new_status::public.appointment_status
    );
    outcome := 'changed to ';
  exception
    when raise_exception then
      outcome := sqlerrm || ', still ';
  end;

  outcome := outcome || (select status from public.appointments where id = appointment_id);
  delete from public.appointments where id = appointment_id;
  return outcome;
end
$$;

select has_function(
  'public',
  'change_appointment_status',
  array['uuid', 'appointment_status', 'appointment_status'],
  'change_appointment_status exists'
);
select is_definer(
  'public',
  'change_appointment_status',
  array['uuid', 'appointment_status', 'appointment_status'],
  'change_appointment_status is security definer'
);
select is(
  (
    select 'search_path=""' = any (proconfig)
    from pg_proc
    where oid = 'public.change_appointment_status(uuid, public.appointment_status, public.appointment_status)'::regprocedure
  ),
  true,
  'change_appointment_status runs with an empty search_path'
);
select is(
  pg_get_function_arguments(
    'public.change_appointment_status(uuid, public.appointment_status, public.appointment_status)'::regprocedure
  ),
  'target_appointment_id uuid, expected_status appointment_status, new_status appointment_status',
  'the backoffice calls change_appointment_status with these argument names'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000101", "role": "authenticated"}';

create temporary table transitions (current_status text, new_status text, outcome text);
insert into transitions (current_status, new_status, outcome)
values
  ('confirmada', 'concluida', 'changed to concluida'),
  ('confirmada', 'faltou', 'changed to faltou'),
  ('confirmada', 'cancelada', 'changed to cancelada'),
  ('concluida', 'confirmada', 'changed to confirmada'),
  ('faltou', 'confirmada', 'changed to confirmada'),
  ('cancelada', 'confirmada', 'changed to confirmada'),
  ('confirmada', 'confirmada', 'transition_not_allowed, still confirmada'),
  ('concluida', 'concluida', 'transition_not_allowed, still concluida'),
  ('concluida', 'faltou', 'transition_not_allowed, still concluida'),
  ('concluida', 'cancelada', 'transition_not_allowed, still concluida'),
  ('faltou', 'faltou', 'transition_not_allowed, still faltou'),
  ('faltou', 'concluida', 'transition_not_allowed, still faltou'),
  ('faltou', 'cancelada', 'transition_not_allowed, still faltou'),
  ('cancelada', 'cancelada', 'transition_not_allowed, still cancelada'),
  ('cancelada', 'concluida', 'transition_not_allowed, still cancelada'),
  ('cancelada', 'faltou', 'transition_not_allowed, still cancelada');

select is(
  pg_temp.attempt(now() - interval '2 hours', current_status, current_status, new_status),
  outcome,
  format('a past appointment from %s to %s: %s', current_status, new_status, outcome)
)
from transitions
order by current_status, new_status;

select is(
  pg_temp.attempt(now() - interval '2 hours', 'confirmada', 'confirmada', null),
  'transition_not_allowed, still confirmada',
  'a missing new status is refused'
);

select is(
  pg_temp.attempt(now(), 'confirmada', 'confirmada', 'concluida'),
  'changed to concluida',
  'an appointment can be done exactly from its start time'
);
select is(
  pg_temp.attempt(now(), 'confirmada', 'confirmada', 'faltou'),
  'changed to faltou',
  'an appointment can be missed exactly from its start time'
);
select is(
  pg_temp.attempt(now() + interval '1 microsecond', 'confirmada', 'confirmada', 'concluida'),
  'appointment_not_started, still confirmada',
  'an appointment cannot be done just before it starts'
);
select is(
  pg_temp.attempt(now() + interval '1 microsecond', 'confirmada', 'confirmada', 'faltou'),
  'appointment_not_started, still confirmada',
  'an appointment cannot be missed just before it starts'
);
select is(
  pg_temp.attempt(now() + interval '30 days', 'confirmada', 'confirmada', 'cancelada'),
  'changed to cancelada',
  'a future appointment can be cancelled'
);
select is(
  pg_temp.attempt(now() + interval '30 days', 'cancelada', 'cancelada', 'confirmada'),
  'changed to confirmada',
  'a future cancellation can be undone'
);

select is(
  pg_temp.attempt(now() - interval '2 hours', 'concluida', 'confirmada', 'faltou'),
  'status_changed, still concluida',
  'a change based on an old status is refused'
);
select is(
  pg_temp.attempt(now() - interval '2 hours', 'cancelada', 'confirmada', 'concluida'),
  'status_changed, still cancelada',
  'an appointment cancelled meanwhile is not marked as done'
);
select is(
  pg_temp.attempt(now() - interval '2 hours', 'cancelada', 'concluida', 'confirmada'),
  'status_changed, still cancelada',
  'an undo based on an old status does not bring back a cancelled appointment'
);
select is(
  pg_temp.attempt(now() - interval '2 hours', 'confirmada', null, 'concluida'),
  'status_changed, still confirmada',
  'a change that does not say which status it saw is refused'
);
select throws_ok(
  $$
    select public.change_appointment_status(
      '00000000-0000-0000-0000-000000000999', 'confirmada', 'cancelada'
    )
  $$,
  'P0001',
  'appointment_not_found',
  'an unknown appointment is refused'
);

create function pg_temp.undo_beside(
  other_physiotherapist_id uuid,
  other_start timestamptz,
  other_end timestamptz,
  other_status text
)
returns text
language plpgsql
as $$
declare
  other_id uuid;
  outcome text;
begin
  other_id := pg_temp.add_appointment(
    other_physiotherapist_id, other_start, other_end, other_status
  );
  outcome := pg_temp.attempt('2030-05-06 10:00+00', 'cancelada', 'cancelada', 'confirmada');
  delete from public.appointments where id = other_id;
  return outcome;
end
$$;

select is(
  pg_temp.undo_beside(
    '00000000-0000-0000-0000-000000000701', '2030-05-06 10:00+00', '2030-05-06 10:45+00', other_status
  ),
  'slot_unavailable, still cancelada',
  format('a cancellation is not undone over an appointment that is %s', other_status)
)
from unnest(array['confirmada', 'concluida', 'faltou']) as other_status;
select is(
  pg_temp.undo_beside(
    '00000000-0000-0000-0000-000000000701', '2030-05-06 10:44+00', '2030-05-06 11:30+00', 'confirmada'
  ),
  'slot_unavailable, still cancelada',
  'one minute over the next appointment is enough to refuse the undo'
);
select is(
  pg_temp.undo_beside(
    '00000000-0000-0000-0000-000000000701', '2030-05-06 09:15+00', '2030-05-06 10:01+00', 'confirmada'
  ),
  'slot_unavailable, still cancelada',
  'one minute over the previous appointment is enough to refuse the undo'
);
select is(
  pg_temp.undo_beside(
    '00000000-0000-0000-0000-000000000701', '2030-05-06 10:45+00', '2030-05-06 11:30+00', 'confirmada'
  ),
  'changed to confirmada',
  'an appointment that starts when it ends does not stop the undo'
);
select is(
  pg_temp.undo_beside(
    '00000000-0000-0000-0000-000000000701', '2030-05-06 09:15+00', '2030-05-06 10:00+00', 'confirmada'
  ),
  'changed to confirmada',
  'an appointment that ends when it starts does not stop the undo'
);
select is(
  pg_temp.undo_beside(
    '00000000-0000-0000-0000-000000000701', '2030-05-06 10:00+00', '2030-05-06 10:45+00', 'cancelada'
  ),
  'changed to confirmada',
  'another cancelled appointment does not stop the undo'
);
select is(
  pg_temp.undo_beside(
    '00000000-0000-0000-0000-000000000702', '2030-05-06 10:00+00', '2030-05-06 10:45+00', 'confirmada'
  ),
  'changed to confirmada',
  'an appointment of another physiotherapist does not stop the undo'
);

create function pg_temp.undo_during_absence(
  absent_physiotherapist_id uuid,
  absence_start timestamptz,
  absence_end timestamptz
)
returns text
language plpgsql
as $$
declare
  absence_id uuid;
  outcome text;
begin
  insert into public.time_off (physiotherapist_id, starts_at, ends_at)
  values (absent_physiotherapist_id, absence_start, absence_end)
  returning id into absence_id;
  outcome := pg_temp.attempt('2030-05-06 10:00+00', 'cancelada', 'cancelada', 'confirmada');
  delete from public.time_off where id = absence_id;
  return outcome;
end
$$;

select is(
  pg_temp.undo_during_absence(
    '00000000-0000-0000-0000-000000000701', '2030-05-06 10:44+00', '2030-05-06 12:00+00'
  ),
  'slot_unavailable, still cancelada',
  'an absence of the physiotherapist stops the undo'
);
select is(
  pg_temp.undo_during_absence(null, '2030-05-06 00:00+00', '2030-05-07 00:00+00'),
  'slot_unavailable, still cancelada',
  'an absence of the whole clinic stops the undo'
);
select is(
  pg_temp.undo_during_absence(
    '00000000-0000-0000-0000-000000000702', '2030-05-06 00:00+00', '2030-05-07 00:00+00'
  ),
  'changed to confirmada',
  'an absence of another physiotherapist does not stop the undo'
);
select is(
  pg_temp.undo_during_absence(
    '00000000-0000-0000-0000-000000000701', '2030-05-06 10:45+00', '2030-05-06 12:00+00'
  ),
  'changed to confirmada',
  'an absence that starts when it ends does not stop the undo'
);
select is(
  pg_temp.undo_during_absence(null, '2030-05-06 08:00+00', '2030-05-06 10:00+00'),
  'changed to confirmada',
  'an absence that ends when it starts does not stop the undo'
);

insert into public.time_off (starts_at, ends_at)
values (now() - interval '1 day', now() + interval '1 day');

select is(
  pg_temp.attempt(now() - interval '2 hours', 'concluida', 'concluida', 'confirmada'),
  'changed to confirmada',
  'an absence does not stop the undo of a done appointment, which still holds its time'
);
select is(
  pg_temp.attempt(now() - interval '2 hours', 'faltou', 'faltou', 'confirmada'),
  'changed to confirmada',
  'an absence does not stop the undo of a missed appointment, which still holds its time'
);

delete from public.time_off;

insert into public.appointments
  (id, physiotherapist_id, patient_id, service_id, starts_at, ends_at, source)
values (
  '00000000-0000-0000-0000-000000000601',
  '00000000-0000-0000-0000-000000000701',
  '00000000-0000-0000-0000-000000000501',
  '00000000-0000-0000-0000-000000000201',
  now() - interval '1 hour',
  now() - interval '15 minutes',
  'online'
);
create temporary table appointment_before as
  select * from public.appointments where id = '00000000-0000-0000-0000-000000000601';

prepare change(public.appointment_status, public.appointment_status) as
  select public.change_appointment_status('00000000-0000-0000-0000-000000000601', $1, $2);

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';
select throws_ok(
  $$ execute change('confirmada', 'cancelada') $$,
  '42501',
  'permission denied for function change_appointment_status',
  'anon cannot change a status'
);
select throws_ok(
  $$ update public.appointments set status = 'cancelada' $$,
  '42501',
  'permission denied for table appointments',
  'anon cannot update an appointment'
);
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000103", "role": "authenticated"}';
select throws_ok(
  $$ execute change('confirmada', 'cancelada') $$,
  '42501',
  'staff_only',
  'a signed-in user with no staff row cannot change a status'
);
select throws_ok(
  $$
    select public.change_appointment_status(
      '00000000-0000-0000-0000-000000000999', 'confirmada', 'cancelada'
    )
  $$,
  '42501',
  'staff_only',
  'a signed-in user with no staff row does not learn which appointments exist'
);
reset role;

select results_eq(
  $$ select * from public.appointments $$,
  $$ select * from appointment_before $$,
  'the appointment is untouched after everyone without access tried'
);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000101", "role": "authenticated"}';
select lives_ok($$ execute change('confirmada', 'concluida') $$, 'rececao marks as done');
select lives_ok($$ execute change('concluida', 'confirmada') $$, 'rececao undoes a done appointment');
select lives_ok($$ execute change('confirmada', 'faltou') $$, 'rececao marks as missed');
select lives_ok($$ execute change('faltou', 'confirmada') $$, 'rececao undoes a missed appointment');
select lives_ok($$ execute change('confirmada', 'cancelada') $$, 'rececao cancels');
select lives_ok($$ execute change('cancelada', 'confirmada') $$, 'rececao undoes a cancellation');
select throws_ok(
  $$ update public.appointments set status = 'cancelada' $$,
  '42501',
  'permission denied for table appointments',
  'rececao cannot go around the rules with a direct update'
);
select throws_ok(
  $$ update public.appointments set starts_at = starts_at - interval '1 day' $$,
  '42501',
  'permission denied for table appointments',
  'rececao cannot move an appointment into the past to record it'
);
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000102", "role": "authenticated"}';
select lives_ok($$ execute change('confirmada', 'concluida') $$, 'admin marks as done');
select lives_ok($$ execute change('concluida', 'confirmada') $$, 'admin undoes a done appointment');
select lives_ok($$ execute change('confirmada', 'faltou') $$, 'admin marks as missed');
select lives_ok($$ execute change('faltou', 'confirmada') $$, 'admin undoes a missed appointment');
select lives_ok($$ execute change('confirmada', 'cancelada') $$, 'admin cancels');
select lives_ok($$ execute change('cancelada', 'confirmada') $$, 'admin undoes a cancellation');
select throws_ok(
  $$ update public.appointments set status = 'cancelada' $$,
  '42501',
  'permission denied for table appointments',
  'admin cannot go around the rules with a direct update'
);
reset role;

select results_eq(
  $$ select * from public.appointments $$,
  $$ select * from appointment_before $$,
  'a change and its undo leave every other column as it was'
);

select * from finish();

rollback;
