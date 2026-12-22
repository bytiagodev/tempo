create table public.physiotherapists (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  active boolean not null default true,
  sort_order int not null default 0
);

alter table public.physiotherapists enable row level security;

revoke all on table public.physiotherapists from anon, authenticated;
grant select on table public.physiotherapists to anon, authenticated;

create policy "Anyone reads active physiotherapists"
on public.physiotherapists for select
to anon
using (active);

create policy "Staff read every physiotherapist"
on public.physiotherapists for select
to authenticated
using ((select public.current_staff_role()) is not null);

insert into public.physiotherapists (id, full_name, sort_order)
select '00000000-0000-4000-8000-000000000101', 'Joana Sarmento', 1
where exists (select 1 from public.working_hours)
  or exists (select 1 from public.appointments);

alter table public.working_hours
  add column physiotherapist_id uuid references public.physiotherapists (id) on delete restrict;
update public.working_hours
set physiotherapist_id = physiotherapists.id
from public.physiotherapists;
alter table public.working_hours alter column physiotherapist_id set not null;

alter table public.appointments
  add column physiotherapist_id uuid references public.physiotherapists (id) on delete restrict;
update public.appointments
set physiotherapist_id = physiotherapists.id
from public.physiotherapists;
alter table public.appointments
  alter column physiotherapist_id set not null,
  drop constraint no_overlap;
alter table public.appointments
  add constraint no_overlap
    exclude using gist (physiotherapist_id with =, tstzrange(starts_at, ends_at) with &&)
    where (status <> 'cancelada');

-- Null closes the whole clinic, which is what every absence recorded until now did.
alter table public.time_off
  add column physiotherapist_id uuid references public.physiotherapists (id) on delete restrict;

create index working_hours_physiotherapist_id_index
  on public.working_hours (physiotherapist_id, weekday);
create index appointments_physiotherapist_id_index
  on public.appointments (physiotherapist_id, starts_at);
create index time_off_physiotherapist_id_index
  on public.time_off (physiotherapist_id, starts_at);

create function public.physiotherapist_open_intervals(first_day date, last_day date)
returns table (physiotherapist_id uuid, starts_at timestamptz, ends_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if first_day is null or last_day is null then
    raise exception 'first_day and last_day are required'
      using errcode = 'invalid_parameter_value';
  end if;
  if last_day < first_day then
    raise exception 'last_day must not be before first_day'
      using errcode = 'invalid_parameter_value';
  end if;
  if last_day - first_day + 1 > 62 then
    raise exception 'the range must not be longer than 62 days'
      using errcode = 'invalid_parameter_value';
  end if;

  return query
    select
      physiotherapists.id,
      public.lisbon_timestamp(calendar.local_date, working_hours.starts_at),
      public.lisbon_timestamp(calendar.local_date, working_hours.ends_at)
    from public.physiotherapists
    join public.working_hours on working_hours.physiotherapist_id = physiotherapists.id
    join (
      select first_day + day_offset as local_date
      from generate_series(0, last_day - first_day) as day_offset
    ) as calendar
      on working_hours.weekday = extract(isodow from calendar.local_date)::int
    where physiotherapists.active
    order by 2, 3, 1;
end
$$;

create function public.physiotherapist_busy_intervals(range_start timestamptz, range_end timestamptz)
returns table (physiotherapist_id uuid, starts_at timestamptz, ends_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if range_start is null or range_end is null then
    raise exception 'range_start and range_end are required'
      using errcode = 'invalid_parameter_value';
  end if;
  if range_end <= range_start then
    raise exception 'range_end must be after range_start'
      using errcode = 'invalid_parameter_value';
  end if;
  if range_end - range_start > interval '62 days' then
    raise exception 'the range must not be longer than 62 days'
      using errcode = 'invalid_parameter_value';
  end if;

  return query
    select physiotherapists.id, appointments.starts_at, appointments.ends_at
    from public.physiotherapists
    join public.appointments on appointments.physiotherapist_id = physiotherapists.id
    where physiotherapists.active
      and appointments.status <> 'cancelada'
      and appointments.starts_at < range_end
      and appointments.ends_at > range_start
    union all
    select physiotherapists.id, time_off.starts_at, time_off.ends_at
    from public.physiotherapists
    join public.time_off
      on time_off.physiotherapist_id = physiotherapists.id
      or time_off.physiotherapist_id is null
    where physiotherapists.active
      and time_off.starts_at < range_end
      and time_off.ends_at > range_start
    order by 2, 3, 1;
end
$$;

drop function public.is_bookable_start(timestamptz, int, timestamptz);

create function public.is_bookable_start(
  requested_physiotherapist_id uuid,
  appointment_start timestamptz,
  duration_minutes int,
  current_instant timestamptz
)
returns boolean
language plpgsql
stable
set search_path = ''
as $$
declare
  minimum_notice constant interval := '2 hours';
  booking_window_days constant int := 28;
  seconds_between_starts constant int := 30 * 60;
  lisbon_today constant date := (current_instant at time zone 'Europe/Lisbon')::date;
  window_end constant timestamptz :=
    public.lisbon_timestamp(lisbon_today + booking_window_days + 1, '00:00');
  appointment_day date;
  appointment_end timestamptz;
begin
  if appointment_start is null
    or appointment_start < current_instant + minimum_notice
    or appointment_start >= window_end
  then
    return false;
  end if;

  appointment_day := (appointment_start at time zone 'Europe/Lisbon')::date;
  appointment_end := appointment_start + duration_minutes * interval '1 minute';

  if not exists (
    select 1
    from public.physiotherapist_open_intervals(appointment_day, appointment_day) as open_interval
    where open_interval.physiotherapist_id = requested_physiotherapist_id
      and appointment_start >= open_interval.starts_at
      and appointment_end <= open_interval.ends_at
      and extract(epoch from appointment_start - open_interval.starts_at) % seconds_between_starts = 0
  ) then
    return false;
  end if;

  return not exists (
    select 1
    from public.physiotherapist_busy_intervals(appointment_start, appointment_end) as busy_interval
    where busy_interval.physiotherapist_id = requested_physiotherapist_id
  );
end
$$;

create function public.bookable_physiotherapist_ids(
  requested_physiotherapist_id uuid,
  appointment_start timestamptz,
  duration_minutes int,
  current_instant timestamptz
)
returns uuid[]
language plpgsql
stable
set search_path = ''
as $$
declare
  free_physiotherapist_ids constant uuid[] := array(
    select physiotherapists.id
    from public.physiotherapists
    where physiotherapists.active
      and (requested_physiotherapist_id is null or physiotherapists.id = requested_physiotherapist_id)
      and public.is_bookable_start(
        physiotherapists.id, appointment_start, duration_minutes, current_instant
      )
  );
  appointment_day date;
  day_start timestamptz;
  day_end timestamptz;
begin
  if cardinality(free_physiotherapist_ids) = 0 then
    return free_physiotherapist_ids;
  end if;

  appointment_day := (appointment_start at time zone 'Europe/Lisbon')::date;
  day_start := public.lisbon_timestamp(appointment_day, '00:00');
  day_end := public.lisbon_timestamp(appointment_day + 1, '00:00');

  return array(
    select physiotherapists.id
    from public.physiotherapists
    left join public.appointments
      on appointments.physiotherapist_id = physiotherapists.id
      and appointments.status <> 'cancelada'
      and appointments.starts_at >= day_start
      and appointments.starts_at < day_end
    where physiotherapists.id = any (free_physiotherapist_ids)
    group by physiotherapists.id
    order by count(appointments.id), physiotherapists.sort_order, physiotherapists.id
  );
end
$$;

create function public.insert_online_appointment(
  booking_physiotherapist_id uuid,
  booking_patient_id uuid,
  booking_service_id uuid,
  appointment_start timestamptz,
  appointment_end timestamptz
)
returns text
language plpgsql
set search_path = ''
as $$
declare
  maximum_reference_attempts constant int := 5;
  booking_reference text;
begin
  for reference_attempt in 1..maximum_reference_attempts loop
    begin
      -- "on conflict" instead of catching the violation: two plain inserts racing for one slot can
      -- wait for each other and end in a deadlock error.
      insert into public.appointments
        (physiotherapist_id, patient_id, service_id, starts_at, ends_at, status, source)
      values (
        booking_physiotherapist_id,
        booking_patient_id,
        booking_service_id,
        appointment_start,
        appointment_end,
        'confirmada',
        'online'
      )
      on conflict on constraint no_overlap do nothing
      returning appointments.reference into booking_reference;

      return booking_reference;
    exception
      when unique_violation then
        null;
    end;
  end loop;

  raise exception 'booking_failed' using errcode = 'internal_error';
end
$$;

create function public.book_with_physiotherapist(
  requested_service_id uuid,
  requested_physiotherapist_id uuid,
  appointment_start timestamptz,
  patient_full_name text,
  patient_phone text,
  honeypot text
)
returns table (reference text, physiotherapist_name text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  maximum_future_bookings constant int := 2;
  -- The ICU collation makes \s and [[:alpha:]] follow Unicode whatever the database locale is.
  cleaned_name constant text :=
    trim(regexp_replace(patient_full_name collate "und-x-icu", '\s+', ' ', 'g'));
  requested_physiotherapist_is_active boolean;
  service_duration_minutes int;
  candidate_physiotherapist_ids uuid[];
  candidate_physiotherapist_id uuid;
  future_booking_count int;
  booking_patient_id uuid;
begin
  if honeypot <> '' then
    raise exception 'booking_refused';
  end if;

  if (
    char_length(cleaned_name) between 2 and 120
    and cleaned_name collate "und-x-icu" ~ '[[:alpha:]]'
    and public.normalize_patient_name(cleaned_name) <> ''
    and patient_phone ~ '^9[1236][0-9]{7}$'
  ) is not true then
    raise exception 'invalid_details';
  end if;

  -- Read before any other table, because reset_demo_data locks this one first: the two cannot
  -- deadlock.
  requested_physiotherapist_is_active := exists (
    select 1
    from public.physiotherapists
    where physiotherapists.id = requested_physiotherapist_id
      and physiotherapists.active
  );

  select services.duration_minutes
  into service_duration_minutes
  from public.services
  where services.id = requested_service_id
    and services.active
    and services.bookable_online;

  if not found then
    raise exception 'service_unavailable';
  end if;

  if requested_physiotherapist_id is not null and not requested_physiotherapist_is_active then
    raise exception 'physiotherapist_unavailable';
  end if;

  candidate_physiotherapist_ids := public.bookable_physiotherapist_ids(
    requested_physiotherapist_id, appointment_start, service_duration_minutes, now()
  );

  if cardinality(candidate_physiotherapist_ids) = 0 then
    raise exception 'slot_unavailable';
  end if;

  -- Held until the transaction ends, so a second booking for this phone counts the first one.
  perform pg_advisory_xact_lock(hashtextextended('book_appointment:' || patient_phone, 0));

  select count(*)
  into future_booking_count
  from public.appointments
  join public.patients on patients.id = appointments.patient_id
  where patients.phone = patient_phone
    and appointments.source = 'online'
    and appointments.status <> 'cancelada'
    and appointments.starts_at > now();

  if future_booking_count >= maximum_future_bookings then
    raise exception 'too_many_bookings';
  end if;

  insert into public.patients (full_name, phone)
  values (cleaned_name, patient_phone)
  on conflict (phone, public.normalize_patient_name(full_name)) do nothing;

  select patients.id
  into booking_patient_id
  from public.patients
  where patients.phone = patient_phone
    and public.normalize_patient_name(patients.full_name) = public.normalize_patient_name(cleaned_name);

  foreach candidate_physiotherapist_id in array candidate_physiotherapist_ids loop
    reference := public.insert_online_appointment(
      candidate_physiotherapist_id,
      booking_patient_id,
      requested_service_id,
      appointment_start,
      appointment_start + service_duration_minutes * interval '1 minute'
    );

    if reference is not null then
      select physiotherapists.full_name
      into physiotherapist_name
      from public.physiotherapists
      where physiotherapists.id = candidate_physiotherapist_id;

      return next;
      return;
    end if;
  end loop;

  raise exception 'slot_unavailable';
end
$$;

create function public.first_active_physiotherapist_id()
returns uuid
language sql
stable
set search_path = ''
as $$
  select physiotherapists.id
  from public.physiotherapists
  where physiotherapists.active
  order by physiotherapists.sort_order, physiotherapists.id
  limit 1
$$;

create or replace function public.open_intervals(first_day date, last_day date)
returns table (starts_at timestamptz, ends_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select open_interval.starts_at, open_interval.ends_at
  from public.physiotherapist_open_intervals(first_day, last_day) as open_interval
  where open_interval.physiotherapist_id = (select public.first_active_physiotherapist_id())
  order by 1, 2
$$;

create or replace function public.busy_intervals(range_start timestamptz, range_end timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select busy_interval.starts_at, busy_interval.ends_at
  from public.physiotherapist_busy_intervals(range_start, range_end) as busy_interval
  where busy_interval.physiotherapist_id = (select public.first_active_physiotherapist_id())
  order by 1, 2
$$;

create or replace function public.book_appointment(
  requested_service_id uuid,
  appointment_start timestamptz,
  patient_full_name text,
  patient_phone text,
  honeypot text
)
returns text
language sql
security definer
set search_path = ''
as $$
  select booking.reference
  from public.book_with_physiotherapist(
    requested_service_id,
    public.first_active_physiotherapist_id(),
    appointment_start,
    patient_full_name,
    patient_phone,
    honeypot
  ) as booking
$$;

revoke execute on function
  public.physiotherapist_open_intervals(date, date),
  public.physiotherapist_busy_intervals(timestamptz, timestamptz),
  public.is_bookable_start(uuid, timestamptz, int, timestamptz),
  public.bookable_physiotherapist_ids(uuid, timestamptz, int, timestamptz),
  public.insert_online_appointment(uuid, uuid, uuid, timestamptz, timestamptz),
  public.book_with_physiotherapist(uuid, uuid, timestamptz, text, text, text),
  public.first_active_physiotherapist_id()
from public, anon, authenticated;

grant execute on function
  public.physiotherapist_open_intervals(date, date),
  public.physiotherapist_busy_intervals(timestamptz, timestamptz),
  public.book_with_physiotherapist(uuid, uuid, timestamptz, text, text, text)
to anon, authenticated;

create or replace function public.reset_demo_data(current_instant timestamptz default now())
returns void
language plpgsql
set search_path = ''
as $$
declare
  lisbon_today constant date := (current_instant at time zone 'Europe/Lisbon')::date;
  first_holiday_day constant date := lisbon_today - 21;
  last_holiday_day constant date := lisbon_today + 60;
  maximum_reference_attempts constant int := 5;
begin
  -- Locks are taken in this order. A booking reads physiotherapists first, so the two cannot
  -- deadlock.
  truncate
    public.physiotherapists,
    public.services,
    public.working_hours,
    public.appointments,
    public.time_off,
    public.patients;

  insert into public.physiotherapists (id, full_name, sort_order)
  values ('00000000-0000-4000-8000-000000000101', 'Joana Sarmento', 1);

  insert into public.services
    (id, name, description, duration_minutes, session_count, price_cents, bookable_online, sort_order)
  values
    ('00000000-0000-4000-8000-000000000001', 'Avaliação inicial', 'Conversa, observação e plano.', 60, 1, 4500, true, 1),
    ('00000000-0000-4000-8000-000000000002', 'Sessão de fisioterapia', 'Depois da avaliação.', 45, 1, 3500, true, 2),
    ('00000000-0000-4000-8000-000000000003', 'Pack de 10 sessões', '', 45, 10, 32000, false, 3);

  insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
  select physiotherapists.id, opening.weekday, opening.starts_at, opening.ends_at
  from public.physiotherapists
  cross join (
    select weekday, '09:00'::time, '13:00'::time from generate_series(1, 6) as weekday
    union all
    select weekday, '14:30'::time, '19:30'::time from generate_series(1, 5) as weekday
  ) as opening (weekday, starts_at, ends_at);

  insert into public.time_off (starts_at, ends_at, reason)
  select
    public.lisbon_timestamp(holiday.holiday_date, '00:00'),
    public.lisbon_timestamp(holiday.holiday_date + 1, '00:00'),
    'Feriado: ' || holiday.holiday_name
  from generate_series(
    extract(year from first_holiday_day)::int,
    extract(year from last_holiday_day)::int
  ) as calendar_year
  cross join public.portuguese_holidays(calendar_year) as holiday
  where holiday.holiday_date between first_holiday_day and last_holiday_day;

  with phone_settings as (
    select '910000' as prefix
  ),
  patient_rows (full_name, phone_counter, email, internal_note) as (
    values
      ('Maria Fernanda Soares', 1, null, 'Prefere de manhã'),
      ('António Manuel Pereira', 2, null, null),
      ('Rita Almeida Campos', 3, 'rita.campos@example.com', null),
      ('João Pedro Ribeiro', 4, null, null),
      ('Beatriz Nogueira', 5, 'beatriz.nogueira@example.com', null),
      ('Carlos Alberto Monteiro', 6, null, 'Liga antes de vir'),
      ('Inês Vasconcelos', 7, null, null),
      ('Tomás Barroso', 8, null, null),
      ('Helena Maria Cardoso', 9, null, 'Prefere de tarde'),
      ('Rui Miguel Cardoso', 9, 'rui.cardoso@example.com', null),
      ('Sofia Matos', 10, null, null),
      ('Duarte Quintela', 11, null, null),
      ('Ana Luísa Pinheiro', 12, 'ana.pinheiro@example.com', null),
      ('Miguel Ângelo Faria', 13, null, null),
      ('Lúcia Rocha', 14, null, 'Prefere de tarde'),
      ('Francisco Amaral', 15, null, null),
      ('Joaquim Ferreira da Costa', 16, null, 'Chega sempre cedo'),
      ('Carla Sofia Mendes', 17, null, null),
      ('Pedro Gonçalves', 18, 'pedro.goncalves@example.com', null),
      ('Teresa Vilaça', 19, null, null),
      ('Gabriel Sampaio', 20, null, null),
      ('Leonor Azevedo', 21, null, null),
      ('Manuel Joaquim Silva', 22, null, 'Liga antes de vir'),
      ('Cristina Moreira', 23, null, null),
      ('Diogo Santos Lima', 24, null, null),
      ('Madalena Correia', 25, 'madalena.correia@example.com', null),
      ('Fernando Tavares', 26, null, null),
      ('Alice Rodrigues', 27, null, 'Prefere de manhã'),
      ('Hugo Batista', 28, null, null),
      ('Patrícia Neves', 29, null, null),
      ('Bruno Teles', 30, null, null),
      ('Isabel Cunha Fonseca', 31, null, null),
      ('Nuno Esteves', 32, 'nuno.esteves@example.com', null),
      ('Marta Sequeira', 33, null, null),
      ('Vasco Pimenta', 34, null, null),
      ('Amélia Dias', 35, null, 'Liga antes de vir'),
      ('Paulo Dias Henriques', 35, null, null),
      ('Catarina Lobo', 36, null, null),
      ('Filipe Castro', 37, null, null),
      ('Diana Marques', 38, null, null),
      ('Armando Pires', 39, null, 'Liga antes de vir'),
      ('Susana Ventura', 40, null, null),
      ('Ricardo Valente', 41, 'ricardo.valente@example.com', null),
      ('Margarida Antunes', 42, null, null),
      ('Luís Carvalho', 43, null, null),
      ('Olívia Peixoto', 44, null, null),
      ('André Fontes', 45, null, null),
      ('Graça Medeiros', 46, null, 'Prefere de manhã'),
      ('Eduardo Medeiros', 46, null, null),
      ('Raquel Bastos', 47, null, null),
      ('Jorge Santana', 48, null, null),
      ('Mariana Louro', 49, 'mariana.louro@example.com', null),
      ('Sérgio Oliveira', 50, null, null),
      ('Berta Guimarães', 51, null, 'Prefere de manhã'),
      ('Álvaro Coelho', 52, null, null),
      ('Violeta Cruz', 53, null, null),
      ('Henrique Sá', 54, 'henrique.sa@example.com', null),
      ('Clara Freitas', 55, null, null),
      ('Simão Torres', 56, null, null),
      ('Lurdes Torres', 56, null, 'Liga antes de vir')
  )
  insert into public.patients (full_name, phone, email, internal_note)
  select
    patient_rows.full_name,
    phone_settings.prefix || lpad(patient_rows.phone_counter::text, 3, '0'),
    patient_rows.email,
    patient_rows.internal_note
  from patient_rows
  cross join phone_settings;

  -- References are random, so two of the generated ones can be equal: the insert is then repeated.
  for reference_attempt in 1..maximum_reference_attempts loop
    begin
      with days as (
        select lisbon_today + day_offset as day
        from generate_series(-21, 14) as day_offset
        where not exists (
          select 1
          from public.time_off
          where time_off.starts_at = public.lisbon_timestamp(lisbon_today + day_offset, '00:00')
        )
      ),
      slots as (
        select
          working_hours.physiotherapist_id,
          days.day,
          working_hours.starts_at + slot_number * interval '1 hour' as slot_time
        from days
        join public.working_hours
          on working_hours.weekday = extract(isodow from days.day)::int
        cross join generate_series(0, 4) as slot_number
        where working_hours.starts_at + (slot_number + 1) * interval '1 hour' <= working_hours.ends_at
      ),
      fingerprints as (
        select
          slots.physiotherapist_id,
          slots.day,
          slots.slot_time,
          decode(md5(slots.day::text || slots.slot_time::text), 'hex') as fingerprint
        from slots
      ),
      numbered_patients as (
        select
          patients.id,
          row_number() over (order by patients.phone, patients.full_name) as patient_number,
          count(*) over () as patient_total
        from public.patients
      ),
      planned as (
        select
          fingerprints.physiotherapist_id,
          public.lisbon_timestamp(fingerprints.day, fingerprints.slot_time) as starts_at,
          case
            when get_byte(fingerprints.fingerprint, 1) % 10 < 2 then 'Avaliação inicial'
            else 'Sessão de fisioterapia'
          end as service_name,
          get_byte(fingerprints.fingerprint, 2) * 256 + get_byte(fingerprints.fingerprint, 3) as patient_pick,
          get_byte(fingerprints.fingerprint, 4) % 100 as status_roll,
          get_byte(fingerprints.fingerprint, 5) % 100 as source_roll
        from fingerprints
        where get_byte(fingerprints.fingerprint, 0) < 140
      ),
      ranked as (
        select
          planned.*,
          row_number() over (
            partition by planned.starts_at >= current_instant
            order by planned.status_roll, planned.starts_at
          ) as rank_in_period
        from planned
      )
      insert into public.appointments
        (physiotherapist_id, patient_id, service_id, starts_at, ends_at, status, source)
      select
        ranked.physiotherapist_id,
        numbered_patients.id,
        services.id,
        ranked.starts_at,
        ranked.starts_at + services.duration_minutes * interval '1 minute',
        (
          case
            when ranked.starts_at < current_instant and ranked.status_roll < 82 then 'concluida'
            when ranked.starts_at < current_instant and ranked.status_roll < 91 then 'faltou'
            when ranked.starts_at < current_instant then 'cancelada'
            when ranked.rank_in_period <= 2 then 'cancelada'
            else 'confirmada'
          end
        )::public.appointment_status,
        (case when ranked.source_roll < 55 then 'online' else 'rececao' end)::public.appointment_source
      from ranked
      join public.services
        on services.name = ranked.service_name
      join numbered_patients
        on numbered_patients.patient_number = 1 + ranked.patient_pick % numbered_patients.patient_total;

      return;
    exception
      when unique_violation then
        null;
    end;
  end loop;

  raise exception 'demo_reset_failed' using errcode = 'internal_error';
end
$$;
