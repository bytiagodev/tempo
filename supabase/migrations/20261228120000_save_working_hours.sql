create function public.week_periods(periods jsonb)
returns table (weekday smallint, starts_at time, ends_at time)
language sql
immutable
set search_path = ''
as $$
  select
    (period.details ->> 'weekday')::smallint,
    (period.details ->> 'starts_at')::time,
    (period.details ->> 'ends_at')::time
  from jsonb_array_elements(periods) as period (details)
$$;

-- The same limits as src/lib/workingHours.js: change both together.
create function public.check_working_week(periods jsonb)
returns void
language plpgsql
immutable
set search_path = ''
as $$
declare
  quarter_hour constant text := '^([01][0-9]|2[0-3]):(00|15|30|45)$';
  maximum_periods_per_day constant int := 4;
begin
  if jsonb_typeof(periods) is distinct from 'array' then
    raise exception 'invalid_periods';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(periods) as period (details)
    where (
      jsonb_typeof(period.details -> 'weekday') = 'number'
      and period.details ->> 'weekday' ~ '^[1-7]$'
      and period.details ->> 'starts_at' ~ quarter_hour
      and period.details ->> 'ends_at' ~ quarter_hour
    ) is not true
  ) then
    raise exception 'invalid_periods';
  end if;

  if exists (
    select 1
    from public.week_periods(periods) as period
    where period.ends_at <= period.starts_at
  ) then
    raise exception 'period_ends_before_start';
  end if;

  if exists (
    select 1
    from public.week_periods(periods) as period
    group by period.weekday
    having count(*) > maximum_periods_per_day
  ) then
    raise exception 'too_many_periods';
  end if;

  -- Periods that touch are refused too: a booking has to fit inside one of them.
  if exists (
    select 1
    from (
      select
        period.starts_at,
        lag(period.ends_at) over (
          partition by period.weekday order by period.starts_at, period.ends_at
        ) as previous_end
      from public.week_periods(periods) as period
    ) as ordered_period
    where ordered_period.starts_at <= ordered_period.previous_end
  ) then
    raise exception 'periods_overlap';
  end if;
end
$$;

-- Confirmed appointments still to come that the current hours hold and the new ones would not.
create function public.appointments_left_outside(
  target_physiotherapist_id uuid,
  new_periods jsonb
)
returns table (id uuid, starts_at timestamptz, patient_name text)
language sql
stable
set search_path = ''
as $$
  select appointments.id, appointments.starts_at, patients.full_name
  from public.appointments
  join public.patients on patients.id = appointments.patient_id
  cross join lateral (
    select (appointments.starts_at at time zone 'Europe/Lisbon')::date as lisbon_day
  ) as appointment
  where appointments.physiotherapist_id = target_physiotherapist_id
    and appointments.status = 'confirmada'
    and appointments.starts_at > now()
    and exists (
      select 1
      from public.working_hours
      where working_hours.physiotherapist_id = target_physiotherapist_id
        and working_hours.weekday = extract(isodow from appointment.lisbon_day)
        and appointments.starts_at
          >= public.lisbon_timestamp(appointment.lisbon_day, working_hours.starts_at)
        and appointments.ends_at
          <= public.lisbon_timestamp(appointment.lisbon_day, working_hours.ends_at)
    )
    and not exists (
      select 1
      from public.week_periods(new_periods) as period
      where period.weekday = extract(isodow from appointment.lisbon_day)
        and appointments.starts_at
          >= public.lisbon_timestamp(appointment.lisbon_day, period.starts_at)
        and appointments.ends_at
          <= public.lisbon_timestamp(appointment.lisbon_day, period.ends_at)
    )
$$;

-- known_periods is the week the person saving was looking at. confirmed_appointment_ids are the
-- appointments they were warned about: with any other set, nothing is saved.
create function public.save_working_hours(
  target_physiotherapist_id uuid,
  known_periods jsonb,
  new_periods jsonb,
  confirmed_appointment_ids uuid[]
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  stored_week text[];
  affected_ids uuid[];
  affected_appointments jsonb;
begin
  if public.current_staff_role() is distinct from 'admin' then
    raise exception 'admin_only' using errcode = 'insufficient_privilege';
  end if;

  if jsonb_typeof(known_periods) is distinct from 'array' then
    raise exception 'invalid_periods';
  end if;

  perform public.check_working_week(new_periods);

  -- A booking takes its view of the agenda in a statement of its own, after it has read
  -- physiotherapists. Locking that table makes this wait for the bookings under way, so their
  -- appointments are counted below, and makes later ones wait before they look, so they read the
  -- new hours: a lock on working_hours alone would let them wait holding the old ones. It is taken
  -- before anything is read, in the order bookings and reset_demo_data use, so none of them can
  -- deadlock. It also makes two saves take turns.
  lock table public.physiotherapists, public.working_hours in access exclusive mode;

  if not exists (
    select 1
    from public.physiotherapists
    where physiotherapists.id = target_physiotherapist_id
      and physiotherapists.active
  ) then
    raise exception 'physiotherapist_unavailable';
  end if;

  stored_week := array(
    select row(working_hours.weekday, working_hours.starts_at, working_hours.ends_at)::text
    from public.working_hours
    where working_hours.physiotherapist_id = target_physiotherapist_id
    order by working_hours.weekday, working_hours.starts_at, working_hours.ends_at
  );

  -- Already as asked: an earlier try of the same save got through and its reply was lost.
  if stored_week = array(
    select row(period.weekday, period.starts_at, period.ends_at)::text
    from public.week_periods(new_periods) as period
    order by period.weekday, period.starts_at, period.ends_at
  ) then
    return jsonb_build_object('saved', true);
  end if;

  if stored_week <> array(
    select row(period.weekday, period.starts_at, period.ends_at)::text
    from public.week_periods(known_periods) as period
    order by period.weekday, period.starts_at, period.ends_at
  ) then
    raise exception 'hours_changed';
  end if;

  select
    coalesce(array_agg(affected.id order by affected.id), '{}'),
    coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', affected.id,
          'starts_at', affected.starts_at,
          'patient_name', affected.patient_name
        )
        order by affected.starts_at, affected.id
      ),
      '[]'
    )
  into affected_ids, affected_appointments
  from public.appointments_left_outside(target_physiotherapist_id, new_periods) as affected;

  if affected_ids <> array(
    select distinct confirmed.id
    from unnest(confirmed_appointment_ids) as confirmed (id)
    order by confirmed.id
  ) then
    return jsonb_build_object('saved', false, 'affected', affected_appointments);
  end if;

  delete from public.working_hours
  where working_hours.physiotherapist_id = target_physiotherapist_id;

  insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
  select target_physiotherapist_id, period.weekday, period.starts_at, period.ends_at
  from public.week_periods(new_periods) as period;

  return jsonb_build_object('saved', true);
end
$$;

revoke execute on function
  public.week_periods(jsonb),
  public.check_working_week(jsonb),
  public.appointments_left_outside(uuid, jsonb),
  public.save_working_hours(uuid, jsonb, jsonb, uuid[])
from public, anon, authenticated;

grant execute on function public.save_working_hours(uuid, jsonb, jsonb, uuid[]) to authenticated;

drop policy "Admin adds working hours" on public.working_hours;
drop policy "Admin changes working hours" on public.working_hours;
drop policy "Admin removes working hours" on public.working_hours;
revoke insert, update, delete on table public.working_hours from authenticated;
