create function public.change_appointment_status(
  target_appointment_id uuid,
  expected_status public.appointment_status,
  new_status public.appointment_status
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  appointment public.appointments%rowtype;
begin
  if public.current_staff_role() is null then
    raise exception 'staff_only' using errcode = 'insufficient_privilege';
  end if;

  select appointments.*
  into appointment
  from public.appointments
  where appointments.id = target_appointment_id
  for update;

  if not found then
    raise exception 'appointment_not_found';
  end if;

  if appointment.status is distinct from expected_status then
    raise exception 'status_changed';
  end if;

  if (
    (appointment.status = 'confirmada' and new_status in ('concluida', 'faltou', 'cancelada'))
    or (appointment.status <> 'confirmada' and new_status = 'confirmada')
  ) is not true then
    raise exception 'transition_not_allowed';
  end if;

  if new_status in ('concluida', 'faltou') and now() < appointment.starts_at then
    raise exception 'appointment_not_started';
  end if;

  if appointment.status = 'cancelada' then
    -- Two overlapping cancellations undone at once would otherwise wait for each other in
    -- no_overlap and end in a deadlock error.
    perform pg_advisory_xact_lock(
      hashtextextended('restore_appointment:' || appointment.physiotherapist_id, 0)
    );

    if exists (
      select 1
      from public.time_off
      where (
          time_off.physiotherapist_id = appointment.physiotherapist_id
          or time_off.physiotherapist_id is null
        )
        and time_off.starts_at < appointment.ends_at
        and time_off.ends_at > appointment.starts_at
    ) then
      raise exception 'slot_unavailable';
    end if;
  end if;

  update public.appointments
  set status = new_status
  where appointments.id = target_appointment_id;
exception
  when exclusion_violation then
    raise exception 'slot_unavailable';
end
$$;

revoke execute on function public.change_appointment_status(
  uuid, public.appointment_status, public.appointment_status
) from public, anon, authenticated;

grant execute on function public.change_appointment_status(
  uuid, public.appointment_status, public.appointment_status
) to authenticated;

drop policy "Staff change appointments" on public.appointments;
revoke update on table public.appointments from authenticated;
