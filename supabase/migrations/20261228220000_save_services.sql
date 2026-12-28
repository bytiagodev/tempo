-- The same limits as src/lib/serviceForm.js: change both together. The known values are the ones the
-- person saving was looking at. Name, description, session count, online booking and order are not
-- arguments: the demo is open to anyone, and the texts show on the public site.
create function public.save_service(
  target_service_id uuid,
  known_price_cents int,
  known_duration_minutes int,
  known_active boolean,
  new_price_cents int,
  new_duration_minutes int,
  new_active boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  minimum_price_cents constant int := 100;
  maximum_price_cents constant int := 100000;
  minimum_duration_minutes constant int := 15;
  maximum_duration_minutes constant int := 120;
  duration_step_minutes constant int := 15;
  stored public.services%rowtype;
begin
  if public.current_staff_role() is distinct from 'admin' then
    raise exception 'admin_only' using errcode = 'insufficient_privilege';
  end if;

  if target_service_id is null
    or known_price_cents is null
    or known_duration_minutes is null
    or known_active is null
    or new_price_cents is null
    or new_duration_minutes is null
    or new_active is null
  then
    raise exception 'invalid_details';
  end if;

  if new_price_cents not between minimum_price_cents and maximum_price_cents then
    raise exception 'price_out_of_range';
  end if;

  if new_duration_minutes not between minimum_duration_minutes and maximum_duration_minutes
    or new_duration_minutes % duration_step_minutes <> 0
  then
    raise exception 'invalid_duration';
  end if;

  -- Two saves take turns, so two people cannot turn off the last two services. Reads, bookings
  -- included, go on. Nothing else is locked after this, so it cannot deadlock with
  -- reset_demo_data, which holds physiotherapists while it waits for this table.
  lock table public.services in share row exclusive mode;

  select * into stored from public.services where services.id = target_service_id;

  if not found then
    raise exception 'service_not_found';
  end if;

  -- Already as asked: an earlier try of the same save got through and its reply was lost.
  if (stored.price_cents, stored.duration_minutes, stored.active)
    = (new_price_cents, new_duration_minutes, new_active)
  then
    return jsonb_build_object('saved', true);
  end if;

  if (stored.price_cents, stored.duration_minutes, stored.active)
    <> (known_price_cents, known_duration_minutes, known_active)
  then
    raise exception 'service_changed';
  end if;

  if stored.active and stored.bookable_online and not new_active and not exists (
    select 1
    from public.services
    where services.id <> target_service_id
      and services.active
      and services.bookable_online
  ) then
    raise exception 'last_bookable_service';
  end if;

  update public.services
  set
    price_cents = new_price_cents,
    duration_minutes = new_duration_minutes,
    active = new_active
  where services.id = target_service_id;

  return jsonb_build_object('saved', true);
end
$$;

revoke execute on function public.save_service(uuid, int, int, boolean, int, int, boolean)
from public, anon, authenticated;

grant execute on function public.save_service(uuid, int, int, boolean, int, int, boolean)
to authenticated;

drop policy "Admin adds services" on public.services;
drop policy "Admin changes services" on public.services;
revoke insert, update on table public.services from authenticated;
