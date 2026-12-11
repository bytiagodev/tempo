create extension if not exists btree_gist with schema extensions;
create extension if not exists unaccent with schema extensions;

-- Immutable so it can back a unique index: unaccent() is only stable because the dictionary
-- is looked up through search_path, and naming the dictionary removes that dependency.
create function public.normalize_patient_name(full_name text)
returns text
language sql
immutable
set search_path = ''
as $$
  select lower(
    trim(
      regexp_replace(
        extensions.unaccent('extensions.unaccent'::regdictionary, full_name),
        '\s+',
        ' ',
        'g'
      )
    )
  )
$$;

create table public.patients (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null
    constraint patients_phone_is_portuguese_mobile check (phone ~ '^9[1236][0-9]{7}$'),
  email text,
  nif text
    constraint patients_nif_is_nine_digits check (nif ~ '^[0-9]{9}$'),
  internal_note text,
  created_at timestamptz not null default now()
);

create index patients_phone_index on public.patients (phone);
create unique index patients_phone_and_name_key
  on public.patients (phone, public.normalize_patient_name(full_name));

create type public.appointment_status as enum ('confirmada', 'concluida', 'faltou', 'cancelada');
create type public.appointment_source as enum ('online', 'rececao');

create function public.generate_appointment_reference()
returns text
language sql
volatile
set search_path = ''
as $$
  select 'TP-' || string_agg(
    substr(alphabet.characters, 1 + floor(random() * length(alphabet.characters))::int, 1),
    ''
  )
  from (values ('23456789ABCDEFGHJKMNPQRSTUVWXYZ')) as alphabet (characters),
    generate_series(1, 4)
$$;

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  reference text not null default public.generate_appointment_reference()
    constraint appointments_reference_key unique
    constraint appointments_reference_format check (reference ~ '^TP-[2-9A-HJKMNP-Z]{4}$'),
  patient_id uuid not null references public.patients (id) on delete restrict,
  service_id uuid not null references public.services (id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.appointment_status not null default 'confirmada',
  source public.appointment_source not null,
  created_at timestamptz not null default now(),
  constraint appointments_ends_after_start check (ends_at > starts_at),
  constraint no_overlap
    exclude using gist (tstzrange(starts_at, ends_at) with &&)
    where (status <> 'cancelada')
);

create index appointments_starts_at_index on public.appointments (starts_at);
create index appointments_patient_id_index on public.appointments (patient_id);

alter table public.patients enable row level security;
alter table public.appointments enable row level security;
