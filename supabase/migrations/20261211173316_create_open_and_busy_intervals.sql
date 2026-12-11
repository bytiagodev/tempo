create function public.open_intervals(first_day date, last_day date)
returns table (starts_at timestamptz, ends_at timestamptz)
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
      public.lisbon_timestamp(calendar.local_date, working_hours.starts_at),
      public.lisbon_timestamp(calendar.local_date, working_hours.ends_at)
    from (
      select first_day + day_offset as local_date
      from generate_series(0, last_day - first_day) as day_offset
    ) as calendar
    join public.working_hours
      on working_hours.weekday = extract(isodow from calendar.local_date)::int
    order by 1, 2;
end
$$;

create function public.busy_intervals(range_start timestamptz, range_end timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz)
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
    select appointments.starts_at, appointments.ends_at
    from public.appointments
    where appointments.status <> 'cancelada'
      and appointments.starts_at < range_end
      and appointments.ends_at > range_start
    union all
    select time_off.starts_at, time_off.ends_at
    from public.time_off
    where time_off.starts_at < range_end
      and time_off.ends_at > range_start
    order by 1, 2;
end
$$;

revoke execute on function
  public.open_intervals(date, date),
  public.busy_intervals(timestamptz, timestamptz)
from public, anon, authenticated;

grant execute on function
  public.open_intervals(date, date),
  public.busy_intervals(timestamptz, timestamptz)
to anon, authenticated;
