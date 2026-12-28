import { runSql, selectRows } from './database.js'

export function readServices() {
  return selectRows(
    `select id, name, price_cents, duration_minutes, active
     from public.services
     order by sort_order`,
  )
}

export function restoreServices(services) {
  runSql(
    `update public.services
     set
       price_cents = saved.price_cents,
       duration_minutes = saved.duration_minutes,
       active = saved.active
     from jsonb_to_recordset(:'services'::jsonb)
       as saved (id uuid, price_cents int, duration_minutes int, active boolean)
     where services.id = saved.id;`,
    { services: JSON.stringify(services) },
  )
}
