create function public.is_bookable_start(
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
    from public.open_intervals(appointment_day, appointment_day) as open_interval
    where appointment_start >= open_interval.starts_at
      and appointment_end <= open_interval.ends_at
      and extract(epoch from appointment_start - open_interval.starts_at) % seconds_between_starts = 0
  ) then
    return false;
  end if;

  return not exists (
    select 1 from public.busy_intervals(appointment_start, appointment_end)
  );
end
$$;

create function public.book_appointment(
  requested_service_id uuid,
  appointment_start timestamptz,
  patient_full_name text,
  patient_phone text,
  honeypot text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  maximum_future_bookings constant int := 2;
  maximum_reference_attempts constant int := 5;
  -- The ICU collation makes \s and [[:alpha:]] follow Unicode whatever the database locale is.
  cleaned_name constant text :=
    trim(regexp_replace(patient_full_name collate "und-x-icu", '\s+', ' ', 'g'));
  service_duration_minutes int;
  future_booking_count int;
  booking_patient_id uuid;
  booking_reference text;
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

  select services.duration_minutes
  into service_duration_minutes
  from public.services
  where services.id = requested_service_id
    and services.active
    and services.bookable_online;

  if not found then
    raise exception 'service_unavailable';
  end if;

  if not public.is_bookable_start(appointment_start, service_duration_minutes, now()) then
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

  for reference_attempt in 1..maximum_reference_attempts loop
    begin
      -- "on conflict" instead of catching the violation: two plain inserts racing for one slot can
      -- wait for each other and end in a deadlock error.
      insert into public.appointments (patient_id, service_id, starts_at, ends_at, status, source)
      values (
        booking_patient_id,
        requested_service_id,
        appointment_start,
        appointment_start + service_duration_minutes * interval '1 minute',
        'confirmada',
        'online'
      )
      on conflict on constraint no_overlap do nothing
      returning appointments.reference into booking_reference;

      if booking_reference is null then
        raise exception 'slot_unavailable';
      end if;

      return booking_reference;
    exception
      when unique_violation then
        null;
    end;
  end loop;

  raise exception 'booking_failed' using errcode = 'internal_error';
end
$$;

revoke execute on function
  public.is_bookable_start(timestamptz, int, timestamptz),
  public.book_appointment(uuid, timestamptz, text, text, text)
from public, anon, authenticated;

grant execute on function
  public.book_appointment(uuid, timestamptz, text, text, text)
to anon, authenticated;
