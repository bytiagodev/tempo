begin;

select plan(15);

create temporary table rule_results (reset_day date, rule text, holds boolean);
create temporary table day_numbers (
  reset_day date,
  physiotherapist_id uuid,
  past_appointments int,
  future_appointments int,
  free_times int
);
create temporary table seen_assignments (full_name text, phone text, physiotherapist_id uuid);

create function pg_temp.reset_and_check_each_day(first_day date, last_day date)
returns void
language plpgsql
as $$
declare
  joana_sarmento_id constant uuid := '00000000-0000-4000-8000-000000000101';
  duarte_meireles_id constant uuid := '00000000-0000-4000-8000-000000000102';
  reset_day date;
  reset_instant timestamptz;
begin
  for reset_day in
    select first_day + day_offset from generate_series(0, last_day - first_day) as day_offset
  loop
    reset_instant := (reset_day + time '12:00') at time zone 'UTC';
    perform public.reset_demo_data(reset_instant);

    insert into seen_assignments
    select distinct patients.full_name, patients.phone, appointments.physiotherapist_id
    from public.appointments
    join public.patients on patients.id = appointments.patient_id;

    with open_intervals as materialized (
      select *
      from public.physiotherapist_open_intervals(reset_day - 21, reset_day + 14)
    ),
    candidate_days as (
      select
        open_intervals.physiotherapist_id,
        (candidate_start at time zone 'Europe/Lisbon')::date as day,
        count(*) as candidate_count
      from open_intervals
      cross join generate_series(
        open_intervals.starts_at,
        open_intervals.ends_at - interval '1 hour',
        interval '1 hour'
      ) as candidate_start
      where not exists (
        select 1
        from public.time_off
        where (time_off.physiotherapist_id is null
            or time_off.physiotherapist_id = open_intervals.physiotherapist_id)
          and time_off.starts_at < candidate_start + interval '1 hour'
          and time_off.ends_at > candidate_start
      )
      group by 1, 2
    ),
    filled_days as (
      select
        candidate_days.*,
        count(appointments.id) as appointment_count,
        count(appointments.id) filter (where appointments.status <> 'cancelada') as taken_count
      from candidate_days
      left join public.appointments
        on appointments.physiotherapist_id = candidate_days.physiotherapist_id
        and (appointments.starts_at at time zone 'Europe/Lisbon')::date = candidate_days.day
      group by candidate_days.physiotherapist_id, candidate_days.day, candidate_days.candidate_count
    ),
    shared_week_starts as (
      select physiotherapist_id, starts_at
      from public.appointments
      where extract(isodow from starts_at at time zone 'Europe/Lisbon') between 2 and 5
    ),
    recorded_numbers as (
      insert into day_numbers
      select
        reset_day,
        physiotherapist_id,
        (
          select count(*)
          from public.appointments
          where appointments.physiotherapist_id = filled_days.physiotherapist_id
            and appointments.starts_at < reset_instant
        ),
        (
          select count(*)
          from public.appointments
          where appointments.physiotherapist_id = filled_days.physiotherapist_id
            and appointments.starts_at >= reset_instant
        ),
        sum(candidate_count - taken_count) filter (where day > reset_day)
      from filled_days
      group by physiotherapist_id
    )
    insert into rule_results (reset_day, rule, holds)
    select reset_day, checked.rule, checked.holds
    from (
      values
        (
          'both physiotherapists have past and future appointments',
          (
            select count(*) = 2
            from (
              select physiotherapist_id
              from public.appointments
              where status <> 'cancelada'
              group by physiotherapist_id
              having bool_or(starts_at < reset_instant) and bool_or(starts_at >= reset_instant)
            ) as physiotherapists_with_both
          )
        ),
        (
          'every appointment lies inside the hours of its physiotherapist',
          not exists (
            select 1
            from public.appointments
            where not exists (
              select 1
              from open_intervals
              where open_intervals.physiotherapist_id = appointments.physiotherapist_id
                and appointments.starts_at >= open_intervals.starts_at
                and appointments.ends_at <= open_intervals.ends_at
            )
          )
        ),
        (
          'no appointment falls on a holiday or an absence',
          not exists (
            select 1
            from public.appointments
            join public.time_off
              on (time_off.physiotherapist_id is null
                or time_off.physiotherapist_id = appointments.physiotherapist_id)
              and appointments.starts_at < time_off.ends_at
              and appointments.ends_at > time_off.starts_at
          )
        ),
        (
          'no patient is in two places at once',
          not exists (
            select 1
            from public.appointments as earlier
            join public.appointments as later
              on later.patient_id = earlier.patient_id
              and later.id <> earlier.id
              and later.starts_at >= earlier.starts_at
              and later.starts_at < earlier.ends_at
          )
        ),
        (
          'every patient stays with one physiotherapist',
          not exists (
            select 1
            from public.appointments
            group by patient_id
            having count(distinct physiotherapist_id) > 1
          )
        ),
        (
          'Duarte has a training afternoon in the coming 14 days, the only personal absence',
          (select count(*) = 1 from public.time_off where physiotherapist_id is not null)
          and exists (
            select 1
            from (
              select
                physiotherapist_id,
                reason,
                starts_at at time zone 'Europe/Lisbon' as lisbon_start,
                ends_at at time zone 'Europe/Lisbon' as lisbon_end
              from public.time_off
            ) as absence
            where absence.physiotherapist_id = duarte_meireles_id
              and absence.reason = 'Formação'
              and absence.lisbon_start::time = '14:30'
              and absence.lisbon_end::time = '19:30'
              and absence.lisbon_start::date = absence.lisbon_end::date
              and absence.lisbon_start::date between reset_day + 1 and reset_day + 14
              and extract(isodow from absence.lisbon_start) between 2 and 5
              and not exists (
                select 1
                from public.portuguese_holidays(extract(year from absence.lisbon_start)::int) as holiday
                where holiday.holiday_date = absence.lisbon_start::date
              )
          )
        ),
        (
          'exactly two future appointments are cancelled',
          (
            select count(*) = 2
            from public.appointments
            where starts_at >= reset_instant and status = 'cancelada'
          )
        ),
        (
          'no future appointment is done or missed',
          not exists (
            select 1
            from public.appointments
            where starts_at >= reset_instant and status in ('concluida', 'faltou')
          )
        ),
        (
          'past appointments are done, missed or cancelled, with some of each',
          (
            select count(distinct status) = 3 and bool_and(status <> 'confirmada')
            from public.appointments
            where starts_at < reset_instant
          )
        ),
        (
          'the two agendas differ',
          (
            select count(*) filter (
              where exists (
                select 1
                from shared_week_starts as joana
                where joana.physiotherapist_id = joana_sarmento_id
                  and joana.starts_at = duarte.starts_at
              )
            ) < 0.75 * count(*)
            from shared_week_starts as duarte
            where duarte.physiotherapist_id = duarte_meireles_id
          )
        ),
        (
          'each physiotherapist has between 40 and 70 per cent of the times filled',
          (
            select count(*) = 2 and bool_and(filled_share between 0.4 and 0.7)
            from (
              select sum(appointment_count) / sum(candidate_count) as filled_share
              from filled_days
              group by physiotherapist_id
            ) as shares
          )
        ),
        (
          'both have free times on most coming days',
          (
            select count(*) = 2 and bool_and(free_share >= 0.75)
            from (
              select avg((taken_count < candidate_count)::int) as free_share
              from filled_days
              where day > reset_day
              group by physiotherapist_id
            ) as shares
          )
        )
    ) as checked (rule, holds);
  end loop;
end
$$;

select lives_ok(
  $$ select pg_temp.reset_and_check_each_day('2026-12-01', '2027-12-31') $$,
  'the reset runs on every day from December 2026 to the end of 2027'
);

select is(
  (
    select format(
      '%s days held, first failure: %s',
      count(*) filter (where holds),
      min(reset_day) filter (where holds is not true)
    )
    from rule_results
    where rule_results.rule = expected.rule
  ),
  '396 days held, first failure: ',
  expected.rule
)
from (
  values
    ('both physiotherapists have past and future appointments'),
    ('every appointment lies inside the hours of its physiotherapist'),
    ('no appointment falls on a holiday or an absence'),
    ('no patient is in two places at once'),
    ('every patient stays with one physiotherapist'),
    ('Duarte has a training afternoon in the coming 14 days, the only personal absence'),
    ('exactly two future appointments are cancelled'),
    ('no future appointment is done or missed'),
    ('past appointments are done, missed or cancelled, with some of each'),
    ('the two agendas differ'),
    ('each physiotherapist has between 40 and 70 per cent of the times filled'),
    ('both have free times on most coming days')
) as expected (rule);

select is_empty(
  $$
    select full_name, phone
    from seen_assignments
    group by full_name, phone
    having count(distinct physiotherapist_id) > 1
  $$,
  'a patient keeps the same physiotherapist from one day to the next'
);

select results_eq(
  $$
    select
      day_numbers.reset_day,
      physiotherapists.sort_order,
      past_appointments,
      future_appointments,
      free_times
    from day_numbers
    join public.physiotherapists on physiotherapists.id = day_numbers.physiotherapist_id
    where day_numbers.reset_day in ('2027-01-12', '2027-07-13')
    order by 1, 2
  $$,
  $$
    values
      ('2027-01-12'::date, 1, 77, 62, 43),
      ('2027-01-12', 2, 45, 42, 27),
      ('2027-07-13', 1, 73, 58, 45),
      ('2027-07-13', 2, 64, 41, 30)
  $$,
  'a winter and a summer day give these appointments and free times to each'
);

select * from finish();

rollback;
