create function public.physiotherapists_by_day_load(
  candidate_physiotherapist_ids uuid[],
  appointment_start timestamptz
)
returns uuid[]
language plpgsql
stable
set search_path = ''
as $$
declare
  appointment_day date;
  day_start timestamptz;
  day_end timestamptz;
begin
  if cardinality(candidate_physiotherapist_ids) = 0 then
    return candidate_physiotherapist_ids;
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
    where physiotherapists.id = any (candidate_physiotherapist_ids)
    group by physiotherapists.id
    order by count(appointments.id), physiotherapists.sort_order, physiotherapists.id
  );
end
$$;

create or replace function public.bookable_physiotherapist_ids(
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
begin
  return public.physiotherapists_by_day_load(
    array(
      select physiotherapists.id
      from public.physiotherapists
      where physiotherapists.active
        and (requested_physiotherapist_id is null or physiotherapists.id = requested_physiotherapist_id)
        and public.is_bookable_start(
          physiotherapists.id, appointment_start, duration_minutes, current_instant
        )
    ),
    appointment_start
  );
end
$$;

create function public.insert_confirmed_appointment(
  booking_physiotherapist_id uuid,
  booking_patient_id uuid,
  booking_service_id uuid,
  appointment_start timestamptz,
  appointment_end timestamptz,
  booking_source public.appointment_source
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
        booking_source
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

create or replace function public.insert_online_appointment(
  booking_physiotherapist_id uuid,
  booking_patient_id uuid,
  booking_service_id uuid,
  appointment_start timestamptz,
  appointment_end timestamptz
)
returns text
language sql
set search_path = ''
as $$
  select public.insert_confirmed_appointment(
    booking_physiotherapist_id,
    booking_patient_id,
    booking_service_id,
    appointment_start,
    appointment_end,
    'online'
  )
$$;

create function public.is_desk_bookable_start(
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
  booking_window_days constant int := 180;
  seconds_between_starts constant int := 15 * 60;
  lisbon_today constant date := (current_instant at time zone 'Europe/Lisbon')::date;
  window_end constant timestamptz :=
    public.lisbon_timestamp(lisbon_today + booking_window_days + 1, '00:00');
  appointment_day date;
  appointment_end timestamptz;
begin
  if appointment_start is null
    or appointment_start <= current_instant
    or appointment_start >= window_end
    or extract(epoch from appointment_start at time zone 'Europe/Lisbon') % seconds_between_starts <> 0
  then
    return false;
  end if;

  appointment_day := (appointment_start at time zone 'Europe/Lisbon')::date;
  appointment_end := appointment_start + duration_minutes * interval '1 minute';

  return exists (
    select 1
    from public.physiotherapist_open_intervals(appointment_day, appointment_day) as open_interval
    where open_interval.physiotherapist_id = requested_physiotherapist_id
      and appointment_start >= open_interval.starts_at
      and appointment_end <= open_interval.ends_at
  ) and not exists (
    select 1
    from public.physiotherapist_busy_intervals(appointment_start, appointment_end) as busy_interval
    where busy_interval.physiotherapist_id = requested_physiotherapist_id
  );
end
$$;

create function public.book_from_desk(
  requested_service_id uuid,
  requested_physiotherapist_id uuid,
  appointment_start timestamptz,
  existing_patient_id uuid,
  new_patient_full_name text,
  new_patient_phone text,
  new_patient_email text
)
returns table (appointment_id uuid, reference text, physiotherapist_id uuid)
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- The ICU collation makes \s and [[:alpha:]] follow Unicode whatever the database locale is.
  cleaned_name constant text :=
    trim(regexp_replace(new_patient_full_name collate "und-x-icu", '\s+', ' ', 'g'));
  cleaned_email constant text := nullif(trim(new_patient_email), '');
  requested_physiotherapist_is_active boolean;
  service_duration_minutes int;
  booking_patient_id uuid;
  duplicate_patient_id uuid;
  candidate_physiotherapist_ids uuid[];
begin
  if public.current_staff_role() is null then
    raise exception 'staff_only' using errcode = 'insufficient_privilege';
  end if;

  if existing_patient_id is not null then
    if num_nonnulls(new_patient_full_name, new_patient_phone, new_patient_email) > 0 then
      raise exception 'invalid_details';
    end if;
  elsif (
    char_length(cleaned_name) between 2 and 120
    and cleaned_name collate "und-x-icu" ~ '[[:alpha:]]'
    and public.normalize_patient_name(cleaned_name) <> ''
    and new_patient_phone ~ '^9[1236][0-9]{7}$'
    and (
      cleaned_email is null
      or (char_length(cleaned_email) <= 254 and cleaned_email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$')
    )
  ) is not true then
    raise exception 'invalid_details';
  end if;

  -- Read before any other table that reset_demo_data empties, because it locks this one first: the
  -- two cannot deadlock.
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
    and services.session_count = 1;

  if not found then
    raise exception 'service_unavailable';
  end if;

  if requested_physiotherapist_id is not null and not requested_physiotherapist_is_active then
    raise exception 'physiotherapist_unavailable';
  end if;

  if existing_patient_id is null then
    insert into public.patients (full_name, phone, email)
    values (cleaned_name, new_patient_phone, cleaned_email)
    on conflict (phone, public.normalize_patient_name(full_name)) do nothing
    returning patients.id into booking_patient_id;

    if booking_patient_id is null then
      select patients.id
      into duplicate_patient_id
      from public.patients
      where patients.phone = new_patient_phone
        and public.normalize_patient_name(patients.full_name) = public.normalize_patient_name(cleaned_name);

      raise exception 'patient_exists' using detail = duplicate_patient_id;
    end if;
  else
    -- Held until the transaction ends, so a second booking for this patient sees the first one.
    -- "for update" would block the foreign key check of an online booking that already holds the
    -- slot this one waits for, and the two would deadlock.
    select patients.id
    into booking_patient_id
    from public.patients
    where patients.id = existing_patient_id
    for no key update;

    if not found then
      raise exception 'patient_not_found';
    end if;

    if exists (
      select 1
      from public.appointments
      where appointments.patient_id = booking_patient_id
        and appointments.status <> 'cancelada'
        and appointments.starts_at - service_duration_minutes * interval '1 minute' < appointment_start
        and appointments.ends_at > appointment_start
    ) then
      raise exception 'patient_already_booked';
    end if;
  end if;

  candidate_physiotherapist_ids := public.physiotherapists_by_day_load(
    array(
      select physiotherapists.id
      from public.physiotherapists
      where physiotherapists.active
        and (requested_physiotherapist_id is null or physiotherapists.id = requested_physiotherapist_id)
        and public.is_desk_bookable_start(
          physiotherapists.id, appointment_start, service_duration_minutes, now()
        )
    ),
    appointment_start
  );

  foreach physiotherapist_id in array candidate_physiotherapist_ids loop
    reference := public.insert_confirmed_appointment(
      physiotherapist_id,
      booking_patient_id,
      requested_service_id,
      appointment_start,
      appointment_start + service_duration_minutes * interval '1 minute',
      'rececao'
    );

    if reference is not null then
      select appointments.id
      into appointment_id
      from public.appointments
      where appointments.reference = book_from_desk.reference;

      return next;
      return;
    end if;
  end loop;

  raise exception 'slot_unavailable';
end
$$;

create function public.search_patients(search_text text)
returns table (id uuid, full_name text, phone text)
language sql
stable
set search_path = ''
as $$
  with typed as (
    select
      public.normalize_patient_name(search_text) as name_part,
      regexp_replace(
        regexp_replace(search_text, '[\s.-]', '', 'g'), '^(\+351|00351)', ''
      ) as phone_part
  )
  select patients.id, patients.full_name, patients.phone
  from public.patients
  cross join typed
  where char_length(replace(typed.name_part, ' ', '')) >= 3
    and (
      (typed.phone_part ~ '^[0-9]{3,}$' and strpos(patients.phone, typed.phone_part) > 0)
      or not exists (
        select 1
        from unnest(string_to_array(typed.name_part, ' ')) as typed_word
        where strpos(public.normalize_patient_name(patients.full_name), typed_word) = 0
      )
    )
  order by
    (
      starts_with(public.normalize_patient_name(patients.full_name), typed.name_part)
      or starts_with(patients.phone, typed.phone_part)
    ) desc,
    public.normalize_patient_name(patients.full_name),
    patients.phone
  limit 8
$$;

revoke execute on function
  public.physiotherapists_by_day_load(uuid[], timestamptz),
  public.insert_confirmed_appointment(
    uuid, uuid, uuid, timestamptz, timestamptz, public.appointment_source
  ),
  public.is_desk_bookable_start(uuid, timestamptz, int, timestamptz),
  public.book_from_desk(uuid, uuid, timestamptz, uuid, text, text, text),
  public.search_patients(text)
from public, anon, authenticated;

grant execute on function
  public.book_from_desk(uuid, uuid, timestamptz, uuid, text, text, text),
  public.search_patients(text)
to authenticated;

drop policy "Staff add appointments" on public.appointments;
revoke insert on table public.appointments from authenticated;
revoke execute on function public.generate_appointment_reference() from authenticated;
