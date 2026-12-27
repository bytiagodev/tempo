begin;

select plan(71);

truncate
  public.physiotherapists,
  public.appointments,
  public.patients,
  public.services,
  public.working_hours,
  public.time_off;

insert into public.physiotherapists (id, full_name, active, sort_order)
values ('00000000-0000-0000-0000-000000000701', 'Primeira Pessoa', true, 1);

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
  (id, name, duration_minutes, price_cents, session_count, bookable_online, active)
values
  ('00000000-0000-0000-0000-000000000201', 'Sessão de teste', 45, 3500, 1, true, true);

insert into public.patients (id, full_name, phone, email, nif, internal_note)
values
  ('00000000-0000-0000-0000-000000000501', 'José António Silva', '912345678', 'jose@example.com', '123456789', 'Prefere de manhã'),
  ('00000000-0000-0000-0000-000000000502', 'Antónia Conceição', '936111222', null, null, null),
  ('00000000-0000-0000-0000-000000000503', 'Registo Antigo', '961222333', 'sem-arroba', '000000000', repeat('a', 300));

insert into public.appointments
  (physiotherapist_id, patient_id, service_id, starts_at, ends_at, status, source)
values
  (
    '00000000-0000-0000-0000-000000000701',
    '00000000-0000-0000-0000-000000000501',
    '00000000-0000-0000-0000-000000000201',
    now() + interval '3 days',
    now() + interval '3 days 45 minutes',
    'confirmada',
    'online'
  ),
  (
    '00000000-0000-0000-0000-000000000701',
    '00000000-0000-0000-0000-000000000501',
    '00000000-0000-0000-0000-000000000201',
    now() - interval '30 days',
    now() - interval '30 days' + interval '45 minutes',
    'concluida',
    'rececao'
  );

create temporary table appointments_before as select * from public.appointments;
create temporary table patients_before as select * from public.patients;
grant select on appointments_before, patients_before to authenticated;

create function pg_temp.details(patient_id uuid)
returns jsonb
language sql
security definer
as $$
  select jsonb_build_object(
    'full_name', full_name,
    'phone', phone,
    'email', email,
    'nif', nif,
    'internal_note', internal_note
  )
  from public.patients
  where id = patient_id
$$;

create function pg_temp.create_person(
  new_id uuid,
  full_name text default 'Pessoa Nova',
  phone text default '913000001',
  email text default null,
  nif text default null,
  note text default null,
  known jsonb default '[]'
)
returns text
language sql
as $$
  select public.create_patient(new_id, known, full_name, phone, email, nif, note)::text
$$;

create function pg_temp.update_person(
  target uuid,
  known jsonb,
  full_name text default 'José António Silva',
  phone text default '912345678',
  email text default 'jose@example.com',
  nif text default '123456789',
  note text default 'Prefere de manhã'
)
returns text
language sql
as $$
  select public.update_patient(target, known, full_name, phone, email, nif, note)::text
$$;

create temporary table loaded as
  select
    pg_temp.details('00000000-0000-0000-0000-000000000501') as jose,
    pg_temp.details('00000000-0000-0000-0000-000000000503') as old_record;
grant select on loaded to authenticated;

select is_definer(
  'public', 'create_patient', array['uuid', 'jsonb', 'text', 'text', 'text', 'text', 'text'],
  'create_patient runs with the rights of its owner'
);
select is_definer(
  'public', 'update_patient', array['uuid', 'jsonb', 'text', 'text', 'text', 'text', 'text'],
  'update_patient runs with the rights of its owner'
);
select is(
  (
    select count(*)::int
    from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname in (
        'create_patient', 'update_patient', 'write_patient_details',
        'checked_patient_details', 'is_valid_nif'
      )
      and proconfig @> array['search_path=""']
  ),
  5,
  'every new function has an empty search_path'
);

select ok(public.is_valid_nif('123456789'), 'a NIF with the right check digit is valid');
select ok(public.is_valid_nif('100000010'), 'a check digit of zero is accepted');
select ok(not public.is_valid_nif('123456788'), 'a wrong check digit is refused');
select ok(not public.is_valid_nif('000000000'), 'nine zeros are refused');
select ok(not public.is_valid_nif('12345678'), 'eight digits are refused');
select ok(not public.is_valid_nif('12345678A'), 'a letter is refused');

-- Who may not

set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select throws_ok(
  $$ select pg_temp.create_person('00000000-0000-0000-0000-000000000601') $$,
  '42501',
  'permission denied for function create_patient',
  'anon cannot create a patient'
);
select throws_ok(
  $$ select pg_temp.update_person('00000000-0000-0000-0000-000000000501', '[]') $$,
  '42501',
  'permission denied for function update_patient',
  'anon cannot change a patient'
);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000103", "role": "authenticated"}';

select throws_ok(
  $$ select pg_temp.create_person('00000000-0000-0000-0000-000000000601') $$,
  '42501',
  'staff_only',
  'an account with no staff row cannot create a patient'
);
select throws_ok(
  $$ select pg_temp.update_person('00000000-0000-0000-0000-000000000501', jsonb_build_array((select jose from loaded)), 'Intruso') $$,
  '42501',
  'staff_only',
  'an account with no staff row cannot change a patient'
);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000101", "role": "authenticated"}';

select throws_ok(
  $$ insert into public.patients (full_name, phone) values ('Direto', '913000009') $$,
  '42501',
  'permission denied for table patients',
  'reception cannot insert a patient directly'
);
select throws_ok(
  $$ update public.patients set full_name = 'Direto' $$,
  '42501',
  'permission denied for table patients',
  'reception cannot update a patient directly'
);
select throws_ok(
  $$ select public.write_patient_details('00000000-0000-0000-0000-000000000501', '[]', '{}') $$,
  '42501',
  'permission denied for function write_patient_details',
  'the writing step cannot be called on its own'
);
select throws_ok(
  $$ select public.checked_patient_details('Ana', '913000001', null, null, null) $$,
  '42501',
  'permission denied for function checked_patient_details',
  'the checks cannot be called on their own'
);
select throws_ok(
  $$ select public.is_valid_nif('123456789') $$,
  '42501',
  'permission denied for function is_valid_nif',
  'the NIF check cannot be called on its own'
);

reset role;

select results_eq(
  $$ select * from public.patients order by id $$,
  $$ select * from patients_before order by id $$,
  'no patient changed after everyone without access tried'
);

-- Limits

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000101", "role": "authenticated"}';

create function pg_temp.refused(call text, description text)
returns text
language sql
as $$
  select throws_ok(call, 'P0001', 'invalid_details', description)
$$;

select pg_temp.refused(
  format('select pg_temp.create_person(%L, %s)', '00000000-0000-0000-0000-000000000601', arguments),
  description
)
from (
  values
    ($$full_name => null$$, 'a missing name is refused'),
    ($$full_name => '  '$$, 'a blank name is refused'),
    ($$full_name => 'A'$$, 'a name of one character is refused'),
    ($$full_name => '12'$$, 'a name without a letter is refused'),
    ($$full_name => repeat('a', 121)$$, 'a name of 121 characters is refused'),
    ($$phone => null$$, 'a missing mobile is refused'),
    ($$phone => '223456789'$$, 'a landline is refused'),
    ($$phone => '912 345 678'$$, 'a mobile with spaces is refused'),
    ($$email => 'ana@exemplo'$$, 'an email without a full domain is refused'),
    ($$email => repeat('a', 243) || '@example.com'$$, 'an email of 255 characters is refused'),
    ($$nif => '000000000'$$, 'a NIF of nine zeros is refused'),
    ($$nif => '000 000 000'$$, 'a NIF of nine zeros typed with spaces is refused'),
    ($$nif => E'000\u00a0000\u00a0000'$$, 'non-breaking spaces do not hide nine zeros'),
    ($$nif => '123456788'$$, 'a wrong check digit is refused on create'),
    ($$nif => '12345678'$$, 'a short NIF is refused'),
    ($$note => repeat('a', 201)$$, 'a note of 201 characters is refused'),
    ($$known => '{}'$$, 'known details that are not a list are refused')
) as cases (arguments, description);

select pg_temp.refused(
  $$ select pg_temp.create_person(null) $$,
  'a missing id is refused'
);
select pg_temp.refused(
  $$ select pg_temp.update_person('00000000-0000-0000-0000-000000000501', jsonb_build_array((select jose from loaded)), nif => '000000000') $$,
  'nine zeros are refused on update too'
);
select pg_temp.refused(
  $$ select pg_temp.update_person('00000000-0000-0000-0000-000000000501', null) $$,
  'an update with no known details is refused'
);

reset role;

select results_eq(
  $$ select * from public.patients order by id $$,
  $$ select * from patients_before order by id $$,
  'nothing was written by any refused call'
);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000101", "role": "authenticated"}';

-- Creating

select is(
  pg_temp.create_person(
    '00000000-0000-0000-0000-000000000601',
    E'  Maria \t  do Carmo ', '913000001', '  maria@example.com ', '100 000 010', E' \n Às terças \n '
  ),
  '00000000-0000-0000-0000-000000000601',
  'reception creates a patient under the id the form chose'
);
select is(
  pg_temp.details('00000000-0000-0000-0000-000000000601'),
  '{"full_name": "Maria do Carmo", "phone": "913000001", "email": "maria@example.com", "nif": "100000010", "internal_note": "Às terças"}'::jsonb,
  'the details are stored cleaned'
);
select is(
  pg_temp.create_person(
    '00000000-0000-0000-0000-000000000601',
    'Maria do Carmo', '913000001', 'maria@example.com', '100000010', 'Às terças'
  ),
  '00000000-0000-0000-0000-000000000601',
  'saving the same new patient again answers with the same id'
);
select is(
  pg_temp.create_person(
    '00000000-0000-0000-0000-000000000601',
    'Maria do Carmo Reis', '913000001',
    known => jsonb_build_array(pg_temp.details('00000000-0000-0000-0000-000000000601'))
  ),
  '00000000-0000-0000-0000-000000000601',
  'a retry with corrected text rewrites the record the first try saved'
);
select is(
  (select count(*)::int from public.patients where phone = '913000001'),
  1,
  'no second patient was created'
);
select throws_ok(
  $$ select pg_temp.create_person('00000000-0000-0000-0000-000000000601', 'Outro Texto', '913000001') $$,
  'P0001',
  'patient_changed',
  'a retry does not overwrite a record it has not seen'
);
select is(
  pg_temp.details('00000000-0000-0000-0000-000000000601') ->> 'full_name',
  'Maria do Carmo Reis',
  'and leaves it as it was'
);
select throws_ok(
  $$ select pg_temp.create_person('00000000-0000-0000-0000-000000000602', 'jose  antonio SILVA', '912345678') $$,
  'P0001',
  'patient_exists',
  'the same name and mobile are refused, whatever the accents, case and spaces'
);

create function pg_temp.duplicate_detail(call text)
returns text
language plpgsql
as $$
declare
  found_detail text;
begin
  execute call;
  return 'no error';
exception
  when others then
    get stacked diagnostics found_detail = pg_exception_detail;
    return found_detail;
end
$$;

select is(
  pg_temp.duplicate_detail($$ select pg_temp.create_person('00000000-0000-0000-0000-000000000602', 'Jose Antonio Silva', '912345678') $$),
  '00000000-0000-0000-0000-000000000501',
  'the refusal of a new duplicate gives only the other patient id'
);
select lives_ok(
  $$ select pg_temp.create_person('00000000-0000-0000-0000-000000000603', 'Beatriz Silva', '912345678', 'jose@example.com') $$,
  'the same mobile with another name, and a repeated email, are allowed'
);

-- Updating

select is(
  pg_temp.update_person(
    '00000000-0000-0000-0000-000000000501',
    jsonb_build_array((select jose from loaded)),
    'José António Silva', '919999999', null, null, null
  ),
  '00000000-0000-0000-0000-000000000501',
  'reception updates a patient'
);
select is(
  pg_temp.details('00000000-0000-0000-0000-000000000501'),
  '{"full_name": "José António Silva", "phone": "919999999", "email": null, "nif": null, "internal_note": null}'::jsonb,
  'optional fields can be emptied'
);
select lives_ok(
  $$ select pg_temp.update_person('00000000-0000-0000-0000-000000000501', jsonb_build_array((select jose from loaded)), 'José António Silva', '919999999', null, null, null) $$,
  'saving the same change again is not a conflict'
);
select throws_ok(
  $$ select pg_temp.update_person('00000000-0000-0000-0000-000000000501', jsonb_build_array((select jose from loaded)), 'José Silva') $$,
  'P0001',
  'patient_changed',
  'saving over a record that changed since it was opened is refused'
);
select is(
  pg_temp.details('00000000-0000-0000-0000-000000000501') ->> 'phone',
  '919999999',
  'and leaves the other change in place'
);
select lives_ok(
  $$
    select pg_temp.update_person(
      '00000000-0000-0000-0000-000000000501',
      jsonb_build_array(
        (select jose from loaded),
        '{"full_name": "José António Silva", "phone": "919999999", "email": null, "nif": null, "internal_note": null}'::jsonb
      ),
      'José Silva'
    )
  $$,
  'a save of their own that got no reply is not a conflict'
);
select throws_ok(
  $$ select pg_temp.update_person('00000000-0000-0000-0000-000000000501', jsonb_build_array(pg_temp.details('00000000-0000-0000-0000-000000000501')), 'antonia conceicao', '936111222') $$,
  'P0001',
  'patient_exists',
  'taking the name and mobile of another patient is refused'
);
select is(
  pg_temp.duplicate_detail($$ select pg_temp.update_person('00000000-0000-0000-0000-000000000501', jsonb_build_array(pg_temp.details('00000000-0000-0000-0000-000000000501')), 'Antónia Conceição', '936111222') $$),
  '00000000-0000-0000-0000-000000000502',
  'the refusal of an edited duplicate gives only the other patient id'
);
select lives_ok(
  $$ select pg_temp.update_person('00000000-0000-0000-0000-000000000501', jsonb_build_array(pg_temp.details('00000000-0000-0000-0000-000000000501')), 'JOSE SILVA') $$,
  'a patient can change the case of their own name'
);
select throws_ok(
  $$ select pg_temp.update_person('00000000-0000-0000-0000-000000000999', '[]') $$,
  'P0001',
  'patient_not_found',
  'updating nobody is refused'
);
select throws_ok(
  $$ select pg_temp.update_person('00000000-0000-0000-0000-000000000503', jsonb_build_array((select old_record from loaded)), 'Registo Antigo', '961222333', 'sem-arroba', '000000000', null) $$,
  'P0001',
  'invalid_details',
  'an old record that breaks the new rules is not saved as it is'
);
select lives_ok(
  $$ select pg_temp.update_person('00000000-0000-0000-0000-000000000503', jsonb_build_array((select old_record from loaded)), 'Registo Antigo', '961222333', null, null, null) $$,
  'and can be saved once corrected'
);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000102", "role": "authenticated"}';

select lives_ok(
  $$ select pg_temp.create_person('00000000-0000-0000-0000-000000000604', 'Criada Pela Administração', '913000004') $$,
  'admin creates a patient'
);
select lives_ok(
  $$ select pg_temp.update_person('00000000-0000-0000-0000-000000000604', jsonb_build_array(pg_temp.details('00000000-0000-0000-0000-000000000604')), 'Alterada Pela Administração', '913000004') $$,
  'admin updates a patient'
);
select lives_ok(
  $$ select pg_temp.update_person('00000000-0000-0000-0000-000000000501', jsonb_build_array(pg_temp.details('00000000-0000-0000-0000-000000000501')), phone => '914000000') $$,
  'admin changes the mobile of a patient with a future online booking'
);

-- The online limit follows the current mobile

reset role;

select is(
  (
    select count(*)::int
    from public.appointments
    join public.patients on patients.id = appointments.patient_id
    where patients.phone = '914000000' and appointments.source = 'online'
  ),
  1,
  'the future online booking follows the patient to their current mobile'
);
select results_eq(
  $$ select * from public.appointments order by id $$,
  $$ select * from appointments_before order by id $$,
  'no appointment changed through any of this'
);
select is(
  (select count(*)::int from public.appointments where patient_id = '00000000-0000-0000-0000-000000000501'),
  2,
  'the history stays on the record'
);
select is(
  (select created_at from public.patients where id = '00000000-0000-0000-0000-000000000501'),
  (select created_at from patients_before where id = '00000000-0000-0000-0000-000000000501'),
  'editing keeps when the patient was created'
);

select lives_ok(
  $$ select public.reset_demo_data() $$,
  'the nightly reset still runs'
);
select is(
  (select count(*)::int from public.patients where nif is not null),
  0,
  'and the demo patients have no NIF'
);

select * from finish();

rollback;
