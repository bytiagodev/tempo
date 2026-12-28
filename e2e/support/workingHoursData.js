import { runSql, selectRows } from './database.js'

export function readHours(physiotherapistId) {
  return selectRows(
    `select
       weekday,
       to_char(starts_at, 'HH24:MI') as starts_at,
       to_char(ends_at, 'HH24:MI') as ends_at
     from public.working_hours
     where physiotherapist_id = :'physiotherapist_id'
     order by weekday, working_hours.starts_at`,
    { physiotherapist_id: physiotherapistId },
  )
}

export function restoreHours(physiotherapistId, periods) {
  runSql(
    `begin;
     delete from public.working_hours
     where physiotherapist_id = :'physiotherapist_id';
     insert into public.working_hours (physiotherapist_id, weekday, starts_at, ends_at)
     select :'physiotherapist_id'::uuid, weekday, starts_at, ends_at
     from jsonb_to_recordset(:'periods'::jsonb)
       as period (weekday smallint, starts_at time, ends_at time);
     commit;`,
    {
      physiotherapist_id: physiotherapistId,
      periods: JSON.stringify(periods),
    },
  )
}
