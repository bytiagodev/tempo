begin;

select plan(40);

truncate
  public.physiotherapists,
  public.appointments,
  public.patients,
  public.services,
  public.working_hours,
  public.time_off;

insert into public.physiotherapists (id, full_name)
values ('00000000-0000-0000-0000-000000000701', 'Fisioterapeuta de Teste');

select has_table('public', 'patients', 'patients exists');
select has_table('public', 'appointments', 'appointments exists');

select has_enum('public', 'appointment_status', 'appointment_status exists');
select enum_has_labels(
  'public',
  'appointment_status',
  array['confirmada', 'concluida', 'faltou', 'cancelada'],
  'appointment_status has the four statuses'
);
select has_enum('public', 'appointment_source', 'appointment_source exists');
select enum_has_labels(
  'public',
  'appointment_source',
  array['online', 'rececao'],
  'appointment_source has online and rececao'
);

select is(
  (select relrowsecurity from pg_class where oid = 'public.patients'::regclass),
  true,
  'patients has row level security'
);
select is(
  (select relrowsecurity from pg_class where oid = 'public.appointments'::regclass),
  true,
  'appointments has row level security'
);

select is(
  public.normalize_patient_name(E'  José  da\tSilva '),
  'jose da silva',
  'a name is trimmed, collapsed, lower cased and stripped of accents'
);
select is(
  public.normalize_patient_name('jose DA silva'),
  'jose da silva',
  'case does not change the normalised name'
);
select is(
  public.normalize_patient_name(U&'Jose\0301 da Silva'),
  'jose da silva',
  'an accent typed as a separate character is removed too'
);
select volatility_is(
  'public',
  'normalize_patient_name',
  array['text'],
  'immutable',
  'normalize_patient_name is immutable'
);

insert into public.patients (id, full_name, phone)
values ('00000000-0000-0000-0000-000000000011', 'José da Silva', '912345678');

select lives_ok(
  $$
    insert into public.patients (full_name, phone, nif)
    values ('Maria da Silva', '912345678', '123456789')
  $$,
  'two patients can share a phone when their names differ'
);
select throws_ok(
  $$
    insert into public.patients (full_name, phone)
    values ('  JOSE  DA  SILVA ', '912345678')
  $$,
  '23505',
  'duplicate key value violates unique constraint "patients_phone_and_name_key"',
  'the same phone and name cannot be registered twice'
);
select throws_ok(
  $$ insert into public.patients (full_name, phone) values ('', '913456789') $$,
  '23514',
  'new row for relation "patients" violates check constraint "patients_full_name_is_not_blank"',
  'an empty name is rejected'
);
select throws_ok(
  $$ insert into public.patients (full_name, phone) values (E' \t ', '913456789') $$,
  '23514',
  'new row for relation "patients" violates check constraint "patients_full_name_is_not_blank"',
  'a name of only whitespace is rejected'
);
select hasnt_index(
  'public',
  'patients',
  'patients_phone_index',
  'phone lookups use the unique phone and name index, not a second one'
);
select throws_ok(
  $$ insert into public.patients (full_name, phone) values ('Fixo', '223456789') $$,
  '23514',
  'new row for relation "patients" violates check constraint "patients_phone_is_portuguese_mobile"',
  'a landline is rejected'
);
select throws_ok(
  $$ insert into public.patients (full_name, phone) values ('Prefixo', '942345678') $$,
  '23514',
  'new row for relation "patients" violates check constraint "patients_phone_is_portuguese_mobile"',
  'a prefix that is not a mobile one is rejected'
);
select throws_ok(
  $$ insert into public.patients (full_name, phone) values ('Espaços', '912 345 678') $$,
  '23514',
  'new row for relation "patients" violates check constraint "patients_phone_is_portuguese_mobile"',
  'a phone with spaces is rejected'
);
select throws_ok(
  $$ insert into public.patients (full_name, phone) values ('Curto', '91234567') $$,
  '23514',
  'new row for relation "patients" violates check constraint "patients_phone_is_portuguese_mobile"',
  'a phone with eight digits is rejected'
);
select throws_ok(
  $$ insert into public.patients (full_name, phone, nif) values ('NIF curto', '913456789', '12345678') $$,
  '23514',
  'new row for relation "patients" violates check constraint "patients_nif_is_nine_digits"',
  'a nif with eight digits is rejected'
);
select throws_ok(
  $$ insert into public.patients (full_name, phone, nif) values ('NIF letras', '913456789', '12345678A') $$,
  '23514',
  'new row for relation "patients" violates check constraint "patients_nif_is_nine_digits"',
  'a nif with a letter is rejected'
);

insert into public.services (id, name, duration_minutes, price_cents)
values ('00000000-0000-0000-0000-000000000021', 'Sessão de teste', 45, 3500);

insert into public.appointments
  (id, physiotherapist_id, patient_id, service_id, starts_at, ends_at, source)
values (
  '00000000-0000-0000-0000-000000000031',
  '00000000-0000-0000-0000-000000000701',
  '00000000-0000-0000-0000-000000000011',
  '00000000-0000-0000-0000-000000000021',
  '2030-05-06 10:00+00',
  '2030-05-06 10:45+00',
  'online'
);

select is(
  (select status::text from public.appointments where id = '00000000-0000-0000-0000-000000000031'),
  'confirmada',
  'a new appointment is confirmed'
);
select matches(
  (select reference from public.appointments where id = '00000000-0000-0000-0000-000000000031'),
  '^TP-[2-9A-HJKMNP-Z]{4}$',
  'a new appointment gets a reference'
);
select is(
  (
    select bool_and(public.generate_appointment_reference() ~ '^TP-[2-9A-HJKMNP-Z]{4}$')
    from generate_series(1, 1000)
  ),
  true,
  'generated references never use look-alike characters'
);

prepare book(timestamptz, timestamptz, public.appointment_status) as
  insert into public.appointments
    (physiotherapist_id, patient_id, service_id, starts_at, ends_at, status, source)
  values (
    '00000000-0000-0000-0000-000000000701',
    '00000000-0000-0000-0000-000000000011',
    '00000000-0000-0000-0000-000000000021',
    $1,
    $2,
    $3,
    'rececao'
  );

select throws_ok(
  $$ execute book('2030-05-06 10:30+00', '2030-05-06 11:15+00', 'confirmada') $$,
  '23P01',
  'conflicting key value violates exclusion constraint "no_overlap"',
  'an overlapping appointment is rejected'
);
select throws_ok(
  $$ execute book('2030-05-06 09:00+00', '2030-05-06 12:00+00', 'concluida') $$,
  '23P01',
  'conflicting key value violates exclusion constraint "no_overlap"',
  'an appointment that contains another one is rejected'
);
select throws_ok(
  $$ execute book('2030-05-06 10:00+00', '2030-05-06 10:45+00', 'faltou') $$,
  '23P01',
  'conflicting key value violates exclusion constraint "no_overlap"',
  'a missed appointment still holds its slot'
);
select lives_ok(
  $$ execute book('2030-05-06 10:45+00', '2030-05-06 11:30+00', 'confirmada') $$,
  'an appointment can start when another ends'
);
select lives_ok(
  $$ execute book('2030-05-06 09:15+00', '2030-05-06 10:00+00', 'confirmada') $$,
  'an appointment can end when another starts'
);
select lives_ok(
  $$ execute book('2030-05-06 10:00+00', '2030-05-06 10:45+00', 'cancelada') $$,
  'a cancelled appointment can be recorded over an occupied slot'
);

update public.appointments
set status = 'cancelada'
where id = '00000000-0000-0000-0000-000000000031';

select lives_ok(
  $$ execute book('2030-05-06 10:00+00', '2030-05-06 10:45+00', 'confirmada') $$,
  'a cancelled appointment does not block its slot'
);
select throws_ok(
  $$
    update public.appointments
    set status = 'confirmada'
    where id = '00000000-0000-0000-0000-000000000031'
  $$,
  '23P01',
  'conflicting key value violates exclusion constraint "no_overlap"',
  'a cancelled appointment cannot be confirmed again into an occupied slot'
);

select throws_ok(
  $$ execute book('2030-05-07 10:00+00', '2030-05-07 10:00+00', 'confirmada') $$,
  '23514',
  'new row for relation "appointments" violates check constraint "appointments_ends_after_start"',
  'an appointment cannot end when it starts'
);
select throws_ok(
  $$ execute book('2030-05-07 10:00+00', '2030-05-07 09:00+00', 'confirmada') $$,
  '23514',
  'new row for relation "appointments" violates check constraint "appointments_ends_after_start"',
  'an appointment cannot end before it starts'
);

select throws_ok(
  $$
    insert into public.appointments
      (reference, physiotherapist_id, patient_id, service_id, starts_at, ends_at, source)
    select
      reference, physiotherapist_id, patient_id, service_id, '2030-05-08 10:00+00', '2030-05-08 10:45+00', source
    from public.appointments
    where id = '00000000-0000-0000-0000-000000000031'
  $$,
  '23505',
  'duplicate key value violates unique constraint "appointments_reference_key"',
  'a reference is used only once'
);
select throws_ok(
  $$
    update public.appointments
    set reference = 'TP-0O1I'
    where id = '00000000-0000-0000-0000-000000000031'
  $$,
  '23514',
  'new row for relation "appointments" violates check constraint "appointments_reference_format"',
  'a reference with look-alike characters is rejected'
);

select throws_ok(
  $$ delete from public.patients where id = '00000000-0000-0000-0000-000000000011' $$,
  '23503',
  'update or delete on table "patients" violates foreign key constraint "appointments_patient_id_fkey" on table "appointments"',
  'a patient with appointments cannot be deleted'
);
select throws_ok(
  $$ delete from public.services where id = '00000000-0000-0000-0000-000000000021' $$,
  '23503',
  'update or delete on table "services" violates foreign key constraint "appointments_service_id_fkey" on table "appointments"',
  'a service with appointments cannot be deleted'
);

select * from finish();

rollback;
