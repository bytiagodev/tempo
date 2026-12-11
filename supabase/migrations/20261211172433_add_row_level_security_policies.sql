create function public.current_staff_role()
returns public.staff_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.staff where id = (select auth.uid())
$$;

revoke all on table
  public.services,
  public.staff,
  public.working_hours,
  public.time_off,
  public.patients,
  public.appointments
from anon, authenticated;

grant select on table public.services to anon;

grant select, insert, update on table public.services to authenticated;
grant select on table public.staff to authenticated;
grant select, insert, update, delete on table public.working_hours to authenticated;
grant select, insert, update, delete on table public.time_off to authenticated;
grant select, insert, update on table public.patients to authenticated;
grant select, insert, update on table public.appointments to authenticated;

revoke execute on function
  public.lisbon_timestamp(date, time),
  public.normalize_patient_name(text),
  public.generate_appointment_reference(),
  public.current_staff_role()
from public, anon, authenticated;

grant execute on function
  public.normalize_patient_name(text),
  public.generate_appointment_reference(),
  public.current_staff_role()
to authenticated;

create policy "Anyone reads active services"
on public.services for select
to anon
using (active);

create policy "Staff read every service"
on public.services for select
to authenticated
using ((select public.current_staff_role()) is not null);

create policy "Admin adds services"
on public.services for insert
to authenticated
with check ((select public.current_staff_role()) = 'admin');

create policy "Admin changes services"
on public.services for update
to authenticated
using ((select public.current_staff_role()) = 'admin')
with check ((select public.current_staff_role()) = 'admin');

create policy "Staff read their own row and admin reads all"
on public.staff for select
to authenticated
using (
  id = (select auth.uid())
  or (select public.current_staff_role()) = 'admin'
);

create policy "Staff read working hours"
on public.working_hours for select
to authenticated
using ((select public.current_staff_role()) is not null);

create policy "Admin adds working hours"
on public.working_hours for insert
to authenticated
with check ((select public.current_staff_role()) = 'admin');

create policy "Admin changes working hours"
on public.working_hours for update
to authenticated
using ((select public.current_staff_role()) = 'admin')
with check ((select public.current_staff_role()) = 'admin');

create policy "Admin removes working hours"
on public.working_hours for delete
to authenticated
using ((select public.current_staff_role()) = 'admin');

create policy "Staff read time off"
on public.time_off for select
to authenticated
using ((select public.current_staff_role()) is not null);

create policy "Staff add time off"
on public.time_off for insert
to authenticated
with check ((select public.current_staff_role()) is not null);

create policy "Staff change time off"
on public.time_off for update
to authenticated
using ((select public.current_staff_role()) is not null)
with check ((select public.current_staff_role()) is not null);

create policy "Staff remove time off"
on public.time_off for delete
to authenticated
using ((select public.current_staff_role()) is not null);

create policy "Staff read patients"
on public.patients for select
to authenticated
using ((select public.current_staff_role()) is not null);

create policy "Staff add patients"
on public.patients for insert
to authenticated
with check ((select public.current_staff_role()) is not null);

create policy "Staff change patients"
on public.patients for update
to authenticated
using ((select public.current_staff_role()) is not null)
with check ((select public.current_staff_role()) is not null);

create policy "Staff read appointments"
on public.appointments for select
to authenticated
using ((select public.current_staff_role()) is not null);

create policy "Staff add appointments"
on public.appointments for insert
to authenticated
with check ((select public.current_staff_role()) is not null);

create policy "Staff change appointments"
on public.appointments for update
to authenticated
using ((select public.current_staff_role()) is not null)
with check ((select public.current_staff_role()) is not null);
