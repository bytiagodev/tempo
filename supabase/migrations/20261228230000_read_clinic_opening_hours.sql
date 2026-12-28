-- The only thing the public learns from working_hours: when the clinic is open, never who works.
-- physiotherapists stays first in the query, the lock order of save_working_hours and add_time_off.
create function public.clinic_opening_hours()
returns table (weekday smallint, starts_at time, ends_at time)
language sql
stable
security definer
set search_path = ''
as $$
  with active_periods as (
    select working_hours.weekday, working_hours.starts_at, working_hours.ends_at
    from public.physiotherapists
    join public.working_hours on working_hours.physiotherapist_id = physiotherapists.id
    where physiotherapists.active
  ),
  marked_periods as (
    select
      active_periods.*,
      case
        when active_periods.starts_at <= max(active_periods.ends_at) over (
          partition by active_periods.weekday
          order by active_periods.starts_at, active_periods.ends_at
          rows between unbounded preceding and 1 preceding
        ) then 0
        else 1
      end as opens_the_clinic
    from active_periods
  ),
  numbered_periods as (
    select
      marked_periods.*,
      sum(marked_periods.opens_the_clinic) over (
        partition by marked_periods.weekday
        order by marked_periods.starts_at, marked_periods.ends_at
        rows unbounded preceding
      ) as opening_number
    from marked_periods
  )
  select
    numbered_periods.weekday,
    min(numbered_periods.starts_at),
    max(numbered_periods.ends_at)
  from numbered_periods
  group by numbered_periods.weekday, numbered_periods.opening_number
  order by 1, 2
$$;

revoke execute on function public.clinic_opening_hours() from public, anon, authenticated;
grant execute on function public.clinic_opening_hours() to anon, authenticated;
