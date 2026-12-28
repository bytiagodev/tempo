-- The limits and the two lists of reasons are the same as src/lib/timeOff.js: change both together.
-- confirmed_appointment_ids are the appointments the person was warned about: with any other set,
-- nothing is saved.
create function public.add_time_off(
  new_time_off_id uuid,
  target_physiotherapist_id uuid,
  first_day date,
  last_day date,
  start_time time,
  end_time time,
  absence_reason text,
  confirmed_appointment_ids uuid[]
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  maximum_length_in_days constant int := 180;
  maximum_days_ahead constant int := 365;
  seconds_between_times constant int := 15 * 60;
  physiotherapist_reasons constant text[] := array['Férias', 'Formação', 'Outro'];
  clinic_reasons constant text[] := array['Feriado', 'Férias da clínica', 'Outro'];
  lisbon_today constant date := (now() at time zone 'Europe/Lisbon')::date;
  absence_start timestamptz;
  absence_end timestamptz;
  affected_ids uuid[];
  affected_appointments jsonb;
begin
  if public.current_staff_role() is null then
    raise exception 'staff_only' using errcode = 'insufficient_privilege';
  end if;

  if new_time_off_id is null
    or first_day is null
    or last_day is null
    or (start_time is null) <> (end_time is null)
    or (
      absence_reason = any (
        case
          when target_physiotherapist_id is null then clinic_reasons
          else physiotherapist_reasons
        end
      )
    ) is not true
  then
    raise exception 'invalid_details';
  end if;

  if start_time is not null and (
    first_day <> last_day
    or extract(epoch from start_time) % seconds_between_times <> 0
    or extract(epoch from end_time) % seconds_between_times <> 0
    or start_time >= '24:00'
    or end_time >= '24:00'
  ) then
    raise exception 'invalid_details';
  end if;

  if last_day < first_day then
    raise exception 'last_day_before_first';
  end if;

  absence_start := public.lisbon_timestamp(first_day, coalesce(start_time, '00:00'));
  absence_end := case
    when end_time is null then public.lisbon_timestamp(last_day + 1, '00:00')
    else public.lisbon_timestamp(last_day, end_time)
  end;

  -- Compared as instants: when the clocks go forward, an hour of the clock does not exist.
  if absence_end <= absence_start then
    raise exception 'end_before_start';
  end if;

  -- A booking takes its view of the agenda in a statement of its own, after it has read
  -- physiotherapists. Locking that table makes this wait for the bookings under way, so their
  -- appointments are counted below, and makes later ones wait before they look, so they see the
  -- absence. Undoing a cancellation reads time_off only, hence the second table. reset_demo_data
  -- locks physiotherapists first too, so none of them can deadlock. It also makes two saves take
  -- turns.
  lock table public.physiotherapists, public.time_off in access exclusive mode;

  -- The form chose this id: an earlier try of the same save got through and its reply was lost.
  if exists (select 1 from public.time_off where time_off.id = new_time_off_id) then
    if exists (
      select 1
      from public.time_off
      where time_off.id = new_time_off_id
        and time_off.physiotherapist_id is not distinct from target_physiotherapist_id
        and time_off.starts_at = absence_start
        and time_off.ends_at = absence_end
        and time_off.reason = absence_reason
    ) then
      return jsonb_build_object('saved', true);
    end if;

    raise exception 'time_off_already_saved';
  end if;

  if first_day < lisbon_today then
    raise exception 'first_day_in_the_past';
  end if;

  if first_day > lisbon_today + maximum_days_ahead then
    raise exception 'too_far_ahead';
  end if;

  if last_day > first_day + (maximum_length_in_days - 1) then
    raise exception 'too_long';
  end if;

  if absence_end <= now() then
    raise exception 'already_over';
  end if;

  if target_physiotherapist_id is not null and not exists (
    select 1
    from public.physiotherapists
    where physiotherapists.id = target_physiotherapist_id
      and physiotherapists.active
  ) then
    raise exception 'physiotherapist_unavailable';
  end if;

  if exists (
    select 1
    from public.time_off
    where time_off.physiotherapist_id is not distinct from target_physiotherapist_id
      and time_off.starts_at = absence_start
      and time_off.ends_at = absence_end
  ) then
    raise exception 'time_off_exists';
  end if;

  select
    coalesce(array_agg(appointments.id order by appointments.id), '{}'),
    coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', appointments.id,
          'starts_at', appointments.starts_at,
          'physiotherapist_id', appointments.physiotherapist_id,
          'patient_name', patients.full_name
        )
        order by appointments.starts_at, appointments.id
      ),
      '[]'
    )
  into affected_ids, affected_appointments
  from public.appointments
  join public.patients on patients.id = appointments.patient_id
  where (
      target_physiotherapist_id is null
      or appointments.physiotherapist_id = target_physiotherapist_id
    )
    and appointments.status = 'confirmada'
    and appointments.starts_at > now()
    and appointments.starts_at < absence_end
    and appointments.ends_at > absence_start;

  if affected_ids <> array(
    select distinct confirmed.id
    from unnest(confirmed_appointment_ids) as confirmed (id)
    order by confirmed.id
  ) then
    return jsonb_build_object('saved', false, 'affected', affected_appointments);
  end if;

  insert into public.time_off (id, physiotherapist_id, starts_at, ends_at, reason)
  values (new_time_off_id, target_physiotherapist_id, absence_start, absence_end, absence_reason);

  return jsonb_build_object('saved', true);
end
$$;

-- One that is already gone counts as removed, so a second try after a lost reply succeeds.
create function public.remove_time_off(target_time_off_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.current_staff_role() is null then
    raise exception 'staff_only' using errcode = 'insufficient_privilege';
  end if;

  delete from public.time_off where time_off.id = target_time_off_id;
end
$$;

revoke execute on function
  public.add_time_off(uuid, uuid, date, date, time, time, text, uuid[]),
  public.remove_time_off(uuid)
from public, anon, authenticated;

grant execute on function
  public.add_time_off(uuid, uuid, date, date, time, time, text, uuid[]),
  public.remove_time_off(uuid)
to authenticated;

drop policy "Staff add time off" on public.time_off;
drop policy "Staff change time off" on public.time_off;
drop policy "Staff remove time off" on public.time_off;
revoke insert, update, delete on table public.time_off from authenticated;
