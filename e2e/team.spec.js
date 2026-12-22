import { expect, test } from '@playwright/test'
import { team } from '../src/lib/team.js'
import { selectRows } from './support/database.js'

test('the team on the website is the team that takes bookings', () => {
  const physiotherapists = selectRows(
    'select full_name from public.physiotherapists where active order by sort_order, id',
  )

  expect(team.map(({ name }) => name)).toEqual(
    physiotherapists.map(({ full_name }) => full_name),
  )
})
