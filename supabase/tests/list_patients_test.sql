begin;

select plan(35);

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
  ('00000000-0000-0000-0000-000000000503', 'Silvana Reis', '961222333', null, null, null),
  ('00000000-0000-0000-0000-000000000504', 'Carlos Passado', '961222444', null, null, null),
  ('00000000-0000-0000-0000-000000000505', 'Beatriz Cancelada', '961222555', null, null, null);

create function pg_temp.occupy(patient_id uuid, days_from_now int, status text)
returns void
language sql
as $$
  insert into public.appointments
    (physiotherapist_id, patient_id, service_id, starts_at, ends_at, status, source)
  values (
    '00000000-0000-0000-0000-000000000701',
    $1,
    '00000000-0000-0000-0000-000000000201',
    now() + $2 * interval '1 day',
    now() + $2 * interval '1 day' + interval '45 minutes',
    $3::public.appointment_status,
    'rececao'
  )
$$;

select pg_temp.occupy('00000000-0000-0000-0000-000000000501', 9, 'confirmada');
select pg_temp.occupy('00000000-0000-0000-0000-000000000501', 5, 'confirmada');
select pg_temp.occupy('00000000-0000-0000-0000-000000000501', -5, 'confirmada');
select pg_temp.occupy('00000000-0000-0000-0000-000000000502', 3, 'confirmada');
select pg_temp.occupy('00000000-0000-0000-0000-000000000503', 1, 'cancelada');
select pg_temp.occupy('00000000-0000-0000-0000-000000000503', 7, 'confirmada');
select pg_temp.occupy('00000000-0000-0000-0000-000000000504', -3, 'concluida');
select pg_temp.occupy('00000000-0000-0000-0000-000000000505', 2, 'cancelada');

create function pg_temp.names(
  search_text text default null,
  appointment_filter text default 'all',
  sort_order text default 'name',
  page_number int default 1
)
returns text
language sql
as $$
  select coalesce(
    string_agg(listed.patient ->> 'full_name', ', ' order by listed.place), 'nobody'
  )
  from jsonb_array_elements(
    public.list_patients($1, $2, $3, $4) -> 'patients'
  ) with ordinality as listed (patient, place)
$$;

select isnt_definer(
  'public', 'list_patients', array['text', 'text', 'text', 'integer'],
  'list_patients runs with the rights of the caller'
);
select is(
  (
    select count(*)::int
    from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname in ('list_patients', 'patient_matches_search', 'patient_search_phone_part')
      and 'search_path=""' = any (proconfig)
  ),
  3,
  'the list functions exist once each and run with an empty search_path'
);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000101", "role": "authenticated"}';

select is(
  pg_temp.names(),
  'Antónia Conceição, Beatriz Cancelada, Carlos Passado, José António Silva, Silvana Reis',
  'by name, accents ignored, is the default order'
);
select is(
  pg_temp.names(null, 'all', 'next_appointment'),
  'Antónia Conceição, José António Silva, Silvana Reis, Beatriz Cancelada, Carlos Passado',
  'by next appointment, those without one come last, by name'
);
select is(
  pg_temp.names(null, 'with_next'),
  'Antónia Conceição, José António Silva, Silvana Reis',
  'with an appointment booked'
);
select is(
  pg_temp.names(null, 'without_next'),
  'Beatriz Cancelada, Carlos Passado',
  'without one: past and cancelled appointments do not count'
);
select is(
  pg_temp.names(null, 'something else', 'something else'),
  'Antónia Conceição, Beatriz Cancelada, Carlos Passado, José António Silva, Silvana Reis',
  'an unknown filter or order falls back to everyone by name'
);
select is(
  (
    select (listed.patient ->> 'next_appointment_start')::timestamptz
    from jsonb_array_elements(public.list_patients('jose', 'all', 'name', 1) -> 'patients') as listed (patient)
  ),
  now() + interval '5 days',
  'the next appointment is the earliest future confirmed one'
);
select is(
  (
    select listed.patient ->> 'next_appointment_start'
    from jsonb_array_elements(public.list_patients('carlos', 'all', 'name', 1) -> 'patients') as listed (patient)
  ),
  null,
  'no next appointment is null'
);
select is(
  (
    select string_agg(key, ', ' order by key)
    from jsonb_object_keys(public.list_patients('jose', 'all', 'name', 1) -> 'patients' -> 0) as key
  ),
  'full_name, id, next_appointment_start, phone',
  'the list carries no email, NIF or internal note'
);

select is(pg_temp.names(search.typed), search.expected, search.description)
from (
  values
    ('CONCEICAO', 'Antónia Conceição', 'the search ignores accents and capitals'),
    ('  silva   jose ', 'José António Silva', 'words are found in any order'),
    ('jose reis', 'nobody', 'every word has to be in the name'),
    ('+351 912-345-678', 'José António Silva', 'a mobile is found with spaces and the country code'),
    ('jo', 'nobody', 'two characters find nothing'),
    ('%%%', 'nobody', 'a percent sign is text, not a pattern'),
    ('', 'Antónia Conceição, Beatriz Cancelada, Carlos Passado, José António Silva, Silvana Reis', 'an empty search lists everyone')
) as search (typed, expected, description);

select is(
  pg_temp.names('silva', 'without_next'),
  'nobody',
  'the search and the filter apply together'
);
select is(
  (public.list_patients('silva', 'all', 'name', 1) ->> 'total')::int,
  2,
  'the total counts the matches'
);
select is(
  (public.list_patients(null, 'without_next', 'name', 1) ->> 'total')::int,
  2,
  'the total counts the filtered patients'
);

reset role;

insert into public.patients (full_name, phone)
select 'Repetida', '96' || lpad(place::text, 7, '0')
from generate_series(1, 55) as place;

set local role authenticated;

select is(
  (public.list_patients(null, 'all', 'name', 1) ->> 'total')::int,
  60,
  'the total counts every page'
);
select is(
  jsonb_array_length(public.list_patients(null, 'all', 'name', 1) -> 'patients'),
  25,
  'a page holds 25 patients'
);
select is(
  jsonb_array_length(public.list_patients(null, 'all', 'name', 3) -> 'patients'),
  10,
  'the last page holds the rest'
);
select is(
  (
    select count(distinct listed.patient ->> 'id')::int
    from generate_series(1, 3) as page_number,
    jsonb_array_elements(public.list_patients(null, 'all', 'name', page_number) -> 'patients') as listed (patient)
  ),
  60,
  'by name, no patient is repeated or skipped between pages, equal names included'
);
select is(
  (
    select count(distinct listed.patient ->> 'id')::int
    from generate_series(1, 3) as page_number,
    jsonb_array_elements(public.list_patients(null, 'all', 'next_appointment', page_number) -> 'patients') as listed (patient)
  ),
  60,
  'by next appointment, no patient is repeated or skipped between pages'
);
select is(
  public.list_patients(null, 'all', 'name', 99) ->> 'page',
  '3',
  'a page past the end answers with the last one'
);
select is(
  jsonb_array_length(public.list_patients(null, 'all', 'name', 99) -> 'patients'),
  10,
  'and with its patients'
);
select is(
  public.list_patients(null, 'all', 'name', 0) ->> 'page',
  '1',
  'a page below the first is the first'
);
select is(
  public.list_patients(null, 'all', 'name', null) ->> 'page',
  '1',
  'a missing page is the first'
);
select is(
  public.list_patients('ninguem assim', 'all', 'name', 4),
  '{"total": 0, "page": 1, "page_size": 25, "patients": []}'::jsonb,
  'nothing found is an empty first page'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000102", "role": "authenticated"}';
select is(
  (public.list_patients(null, 'all', 'name', 1) ->> 'total')::int,
  60,
  'admin sees the same list'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000103", "role": "authenticated"}';
select is(
  (public.list_patients(null, 'all', 'name', 1) ->> 'total')::int,
  0,
  'a signed-in user with no staff row sees no patients'
);

reset role;
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select throws_ok(
  $$ select public.list_patients(null, 'all', 'name', 1) $$,
  '42501',
  'permission denied for function list_patients',
  'anon cannot list patients'
);
select throws_ok(
  $$ select public.patient_matches_search('Silva', '912345678', 'silva') $$,
  '42501',
  'permission denied for function patient_matches_search',
  'anon cannot execute the matching'
);
select throws_ok(
  $$ select public.patient_search_phone_part('912') $$,
  '42501',
  'permission denied for function patient_search_phone_part',
  'anon cannot execute the phone reading'
);

select * from finish();
rollback;
