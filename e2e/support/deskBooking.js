import { expect } from '@playwright/test'
import { findPhysiotherapistId, selectRows } from './database.js'

export const sessionName = 'Sessão de fisioterapia'
const sessionMinutes = 45
const timesNeeded = 8

export function startOf({ lisbonDay, time }) {
  const [{ starts_at: startsAt }] = selectRows(
    `select public.lisbon_timestamp(:'day', :'time') as starts_at`,
    { day: lisbonDay, time },
  )
  return startsAt
}

export function findDeskDay(
  physiotherapistNames,
  { after = '2000-01-01' } = {},
) {
  const candidates = selectRows(
    `select
       to_char(candidate, 'YYYY-MM-DD') as "lisbonDay",
       to_char(candidate, 'HH24:MI') as time
     from generate_series(
       greatest((now() at time zone 'Europe/Lisbon')::date + 2, :'after'::date + 1),
       (now() at time zone 'Europe/Lisbon')::date + 27,
       interval '15 minutes'
     ) as candidate
     where (
       select bool_and(
         public.is_desk_bookable_start(
           physiotherapist_id::uuid,
           candidate at time zone 'Europe/Lisbon',
           :'minutes'::int,
           now()
         )
       )
       from unnest(string_to_array(:'physiotherapist_ids', ',')) as physiotherapist_id
     )
     order by candidate`,
    {
      after,
      minutes: sessionMinutes,
      physiotherapist_ids: physiotherapistNames
        .map(findPhysiotherapistId)
        .join(','),
    },
  )
  const timesByDay = Map.groupBy(candidates, ({ lisbonDay }) => lisbonDay)
  const [lisbonDay, times] =
    [...timesByDay].find(([, dayTimes]) => dayTimes.length >= timesNeeded) ?? []

  expect(
    lisbonDay,
    `no day has ${timesNeeded} times free for ${physiotherapistNames.join(' and ')}`,
  ).toBeDefined()
  return { lisbonDay, times: times.map(({ time }) => time) }
}

export function endOfSession(startTime) {
  const [{ end_time: endTime }] = selectRows(
    `select to_char(
       :'start_time'::time + make_interval(mins => :'minutes'::int), 'HH24:MI'
     ) as end_time`,
    { start_time: startTime, minutes: sessionMinutes },
  )
  return endTime
}
