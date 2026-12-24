create function public.is_desk_start_within_hours(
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
  );
end
$$;

create or replace function public.is_desk_bookable_start(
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
begin
  if not public.is_desk_start_within_hours(
    requested_physiotherapist_id, appointment_start, duration_minutes, current_instant
  ) then
    return false;
  end if;

  return not exists (
    select 1
    from public.physiotherapist_busy_intervals(
      appointment_start, appointment_start + duration_minutes * interval '1 minute'
    ) as busy_interval
    where busy_interval.physiotherapist_id = requested_physiotherapist_id
  );
end
$$;

-- Recreated with a third argument, so that a move does not count the appointment being moved.
drop function public.physiotherapists_by_day_load(uuid[], timestamptz);

create function public.physiotherapists_by_day_load(
  candidate_physiotherapist_ids uuid[],
  appointment_start timestamptz,
  ignored_appointment_id uuid default null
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
      and appointments.id is distinct from ignored_appointment_id
    where physiotherapists.id = any (candidate_physiotherapist_ids)
    group by physiotherapists.id
    order by count(appointments.id), physiotherapists.sort_order, physiotherapists.id
  );
end
$$;

create function public.move_appointment(
  target_appointment_id uuid,
  expected_start timestamptz,
  expected_physiotherapist_id uuid,
  new_start timestamptz,
  requested_physiotherapist_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  appointment public.appointments%rowtype;
  appointment_patient_id uuid;
  requested_physiotherapist_is_active boolean;
  appointment_length interval;
  new_end timestamptz;
  free_physiotherapist_ids uuid[];
  new_physiotherapist_id uuid;
begin
  if public.current_staff_role() is null then
    raise exception 'staff_only' using errcode = 'insufficient_privilege';
  end if;

  -- Read before any other table that reset_demo_data empties, because it locks this one first: the
  -- two cannot deadlock.
  requested_physiotherapist_is_active := exists (
    select 1
    from public.physiotherapists
    where physiotherapists.id = requested_physiotherapist_id
      and physiotherapists.active
  );

  select appointments.patient_id
  into appointment_patient_id
  from public.appointments
  where appointments.id = target_appointment_id;

  if not found then
    raise exception 'appointment_not_found';
  end if;

  -- The patient before the appointments, in the same order as a booking from the desk.
  perform 1
  from public.patients
  where patients.id = appointment_patient_id
  for no key update;

  -- An update that runs into no_overlap cannot say "on conflict", and two writers there can wait
  -- for each other until one ends in a deadlock error. A move is therefore the only writer of the
  -- agenda while it lasts; reading stays possible.
  lock table public.appointments in exclusive mode;

  select appointments.*
  into appointment
  from public.appointments
  where appointments.id = target_appointment_id
  for update;

  if not found then
    raise exception 'appointment_not_found';
  end if;

  if appointment.status <> 'confirmada' then
    raise exception 'status_changed';
  end if;

  if appointment.starts_at is distinct from expected_start
    or appointment.physiotherapist_id is distinct from expected_physiotherapist_id
  then
    raise exception 'appointment_changed';
  end if;

  if appointment.starts_at <= now() then
    raise exception 'appointment_started';
  end if;

  if requested_physiotherapist_id is not null and not requested_physiotherapist_is_active then
    raise exception 'physiotherapist_unavailable';
  end if;

  appointment_length := appointment.ends_at - appointment.starts_at;
  new_end := new_start + appointment_length;

  if exists (
    select 1
    from public.appointments
    where appointments.patient_id = appointment.patient_id
      and appointments.id <> appointment.id
      and appointments.status <> 'cancelada'
      and appointments.starts_at < new_end
      and appointments.ends_at > new_start
  ) then
    raise exception 'patient_already_booked';
  end if;

  free_physiotherapist_ids := array(
    select physiotherapists.id
    from public.physiotherapists
    where physiotherapists.active
      and (requested_physiotherapist_id is null or physiotherapists.id = requested_physiotherapist_id)
      and public.is_desk_start_within_hours(
        physiotherapists.id,
        new_start,
        (extract(epoch from appointment_length) / 60)::int,
        now()
      )
      and not exists (
        select 1
        from public.time_off
        where (time_off.physiotherapist_id = physiotherapists.id or time_off.physiotherapist_id is null)
          and time_off.starts_at < new_end
          and time_off.ends_at > new_start
      )
      and not exists (
        select 1
        from public.appointments
        where appointments.physiotherapist_id = physiotherapists.id
          and appointments.id <> appointment.id
          and appointments.status <> 'cancelada'
          and appointments.starts_at < new_end
          and appointments.ends_at > new_start
      )
  );

  if new_start = appointment.starts_at
    and appointment.physiotherapist_id = any (free_physiotherapist_ids)
  then
    free_physiotherapist_ids :=
      array_remove(free_physiotherapist_ids, appointment.physiotherapist_id);

    if cardinality(free_physiotherapist_ids) = 0 then
      raise exception 'appointment_unchanged';
    end if;
  end if;

  new_physiotherapist_id := (
    public.physiotherapists_by_day_load(free_physiotherapist_ids, new_start, appointment.id)
  )[1];

  if new_physiotherapist_id is null then
    raise exception 'slot_unavailable';
  end if;

  update public.appointments
  set
    starts_at = new_start,
    ends_at = new_end,
    physiotherapist_id = new_physiotherapist_id
  where appointments.id = appointment.id;

  return new_physiotherapist_id;
end
$$;

revoke execute on function
  public.is_desk_start_within_hours(uuid, timestamptz, int, timestamptz),
  public.physiotherapists_by_day_load(uuid[], timestamptz, uuid),
  public.move_appointment(uuid, timestamptz, uuid, timestamptz, uuid)
from public, anon, authenticated;

grant execute on function public.move_appointment(uuid, timestamptz, uuid, timestamptz, uuid)
to authenticated;
