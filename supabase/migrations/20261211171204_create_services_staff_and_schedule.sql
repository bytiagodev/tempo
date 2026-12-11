create type public.staff_role as enum ('admin', 'rececao');

create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  duration_minutes int not null
    constraint services_duration_is_positive check (duration_minutes > 0),
  price_cents int not null
    constraint services_price_is_not_negative check (price_cents >= 0),
  session_count int not null default 1
    constraint services_session_count_is_at_least_one check (session_count >= 1),
  bookable_online boolean not null default false,
  active boolean not null default true,
  sort_order int not null default 0
);

create table public.staff (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  role public.staff_role not null
);

create table public.working_hours (
  id uuid primary key default gen_random_uuid(),
  weekday smallint not null
    constraint working_hours_weekday_is_iso check (weekday between 1 and 7),
  starts_at time not null,
  ends_at time not null,
  constraint working_hours_ends_after_start check (ends_at > starts_at)
);

create table public.time_off (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  constraint time_off_ends_after_start check (ends_at > starts_at)
);

alter table public.services enable row level security;
alter table public.staff enable row level security;
alter table public.working_hours enable row level security;
alter table public.time_off enable row level security;

-- Stable, not immutable: the result depends on the time zone database, which changes when the law does.
create function public.lisbon_timestamp(local_date date, local_time time)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select (local_date + local_time) at time zone 'Europe/Lisbon'
$$;
