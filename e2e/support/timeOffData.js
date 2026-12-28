import { runSql, selectRows } from './database.js'

export function readTimeOffIds() {
  return selectRows('select id from public.time_off order by id').map(
    ({ id }) => id,
  )
}

export function removeTimeOffExcept(ids) {
  runSql(
    `delete from public.time_off
     where id <> all (string_to_array(:'ids', ',')::uuid[]);`,
    { ids: ids.join(',') },
  )
}

export function findDayWithNothingBooked() {
  const [{ day }] = selectRows(
    `select to_char(candidate.day, 'YYYY-MM-DD') as day
     from (
       select (now() at time zone 'Europe/Lisbon')::date + days_ahead as day
       from generate_series(16, 26) as days_ahead
     ) as candidate
     where extract(isodow from candidate.day) between 2 and 5
       and not exists (
         select 1
         from public.time_off
         where time_off.starts_at < public.lisbon_timestamp(candidate.day + 1, '00:00')
           and time_off.ends_at > public.lisbon_timestamp(candidate.day, '00:00')
       )
       and not exists (
         select 1
         from public.appointments
         where appointments.status = 'confirmada'
           and (appointments.starts_at at time zone 'Europe/Lisbon')::date = candidate.day
       )
     order by candidate.day
     limit 1`,
  )
  return day
}
