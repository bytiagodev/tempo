import { expect, test } from '@playwright/test'
import {
  bookingAddress,
  inventPatient,
  noPreferenceChoice,
  stepHeading,
  timeLinks,
} from './support/bookingSite.js'
import {
  findPhysiotherapistId,
  findServiceId,
  runSql,
  selectRows,
} from './support/database.js'

const everyQuarterHourOfTheDays = `
  unnest(:'days'::date[]) as day,
  generate_series(day::timestamp, day + time '23:45', interval '15 minutes') as candidate`

function pickDaysToCompare() {
  return selectRows(
    `with today as (
       select (now() at time zone 'Europe/Lisbon')::date as day
     )
     select to_char(today.day + days_ahead, 'YYYY-MM-DD') as lisbon_day
     from today, generate_series(0, 29) as days_ahead
     where days_ahead in (0, 1, 2, 28, 29)
       or (days_ahead <= 7 and extract(isodow from today.day + days_ahead) in (2, 3, 6, 7))
     order by lisbon_day`,
  ).map(({ lisbon_day }) => lisbon_day)
}

function findNoticeBoundaryTimes(lisbonDays) {
  const boundary = selectRows(
    `select
       to_char(candidate, 'YYYY-MM-DD HH24:MI') as lisbon_start
     from ${everyQuarterHourOfTheDays}
     where abs(extract(epoch from
       public.lisbon_timestamp(candidate::date, candidate::time) - now() - interval '2 hours'
     )) < 300`,
    { days: `{${lisbonDays.join(',')}}` },
  )
  return new Set(boundary.map(({ lisbon_start }) => lisbon_start))
}

function askDatabaseAboutEveryQuarterHour(
  { serviceId, physiotherapistId },
  lisbonDays,
) {
  const answers = runSql(
    `create function pg_temp.try_booking(service_id uuid, physiotherapist_id uuid, appointment_start timestamptz, phone text)
     returns text language plpgsql as $$
     begin
       perform public.book_with_physiotherapist(service_id, physiotherapist_id, appointment_start, 'Teste Regras', phone, '');
       raise exception 'undone';
     exception when others then
       return case sqlerrm when 'undone' then 'accepted' else sqlerrm end;
     end
     $$;

     select json_agg(json_build_object(
       'lisbonStart', to_char(candidate, 'YYYY-MM-DD HH24:MI'),
       'answer', pg_temp.try_booking(
         :'service_id', nullif(:'physiotherapist_id', '')::uuid, public.lisbon_timestamp(candidate::date, candidate::time), :'phone'
       )
     ) order by candidate)
     from ${everyQuarterHourOfTheDays};`,
    {
      service_id: serviceId,
      physiotherapist_id: physiotherapistId ?? '',
      phone: inventPatient().phone,
      days: `{${lisbonDays.join(',')}}`,
    },
  )
  return JSON.parse(answers)
}

async function readOfferedTimes(page, choices, lisbonDays) {
  const offered = []

  for (const lisbonDay of lisbonDays) {
    await page.goto(bookingAddress({ ...choices, lisbonDay }))
    const heading = stepHeading(page, /^Escolha (a hora|o dia)$/)
    if ((await heading.innerText()) === 'Escolha a hora') {
      const times = await timeLinks(page).allInnerTexts()
      offered.push(...times.map((time) => `${lisbonDay} ${time}`))
    }
  }

  return offered
}

for (const serviceName of ['Avaliação inicial', 'Sessão de fisioterapia']) {
  for (const physiotherapistName of [
    'Joana Sarmento',
    'Duarte Meireles',
    undefined,
  ]) {
    test(`the database accepts exactly the times offered for ${serviceName} with ${physiotherapistName ?? 'no preference'}`, async ({
      page,
    }) => {
      test.setTimeout(60_000)
      const serviceId = findServiceId(serviceName)
      const physiotherapistId =
        physiotherapistName && findPhysiotherapistId(physiotherapistName)
      const lisbonDays = pickDaysToCompare()

      const offered = await readOfferedTimes(
        page,
        {
          serviceId,
          physiotherapistChoice: physiotherapistId ?? noPreferenceChoice,
        },
        lisbonDays,
      )
      const answers = askDatabaseAboutEveryQuarterHour(
        { serviceId, physiotherapistId },
        lisbonDays,
      )

      const tooCloseToCall = findNoticeBoundaryTimes(lisbonDays)
      const isClearCut = (lisbonStart) => !tooCloseToCall.has(lisbonStart)
      const accepted = answers
        .filter(({ answer }) => answer === 'accepted')
        .map(({ lisbonStart }) => lisbonStart)
      const refusals = answers
        .filter(({ answer }) => answer !== 'accepted')
        .map(({ answer }) => answer)

      expect(offered.length).toBeGreaterThan(0)
      expect(offered.filter(isClearCut)).toEqual(accepted.filter(isClearCut))
      expect(new Set(refusals)).toEqual(new Set(['slot_unavailable']))
    })
  }
}
