create extension if not exists pg_cron with schema pg_catalog;

grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

create function public.easter_sunday(easter_year int)
returns date
language plpgsql
immutable
set search_path = ''
as $$
declare
  -- The anonymous Gregorian computus, also known as the Meeus, Jones and Butcher algorithm.
  lunar_cycle_year constant int := easter_year % 19;
  century constant int := easter_year / 100;
  year_of_century constant int := easter_year % 100;
  solar_correction constant int := century - century / 4;
  lunar_correction constant int := (century - (century + 8) / 25 + 1) / 3;
  days_to_full_moon constant int :=
    (19 * lunar_cycle_year + solar_correction - lunar_correction + 15) % 30;
  days_to_sunday constant int := (
    32 + 2 * (century % 4) + 2 * (year_of_century / 4) - days_to_full_moon - year_of_century % 4
  ) % 7;
  late_moon_correction constant int :=
    (lunar_cycle_year + 11 * days_to_full_moon + 22 * days_to_sunday) / 451;
  month_and_day constant int :=
    days_to_full_moon + days_to_sunday - 7 * late_moon_correction + 114;
begin
  return make_date(easter_year, month_and_day / 31, month_and_day % 31 + 1);
end
$$;

create function public.portuguese_holidays(calendar_year int)
returns table (holiday_date date, holiday_name text)
language sql
immutable
set search_path = ''
as $$
  -- The mandatory national holidays of article 234 of the Código do Trabalho.
  select make_date(calendar_year, fixed.month_number, fixed.day_number), fixed.name
  from (
    values
      (1, 1, 'Ano Novo'),
      (4, 25, 'Dia da Liberdade'),
      (5, 1, 'Dia do Trabalhador'),
      (6, 10, 'Dia de Portugal'),
      (8, 15, 'Assunção de Nossa Senhora'),
      (10, 5, 'Implantação da República'),
      (11, 1, 'Dia de Todos os Santos'),
      (12, 1, 'Restauração da Independência'),
      (12, 8, 'Imaculada Conceição'),
      (12, 25, 'Natal')
  ) as fixed (month_number, day_number, name)
  union all
  select public.easter_sunday(calendar_year) + movable.days_after_easter, movable.name
  from (
    values
      (-2, 'Sexta-feira Santa'),
      (0, 'Páscoa'),
      (60, 'Corpo de Deus')
  ) as movable (days_after_easter, name)
$$;

-- Demo data. It replaces everything it owns, every date is relative to the current day in Lisbon,
-- and the appointments come from a fixed pattern, so a reset always gives the same shape.
create function public.reset_demo_data(current_instant timestamptz default now())
returns void
language plpgsql
set search_path = ''
as $$
declare
  lisbon_today constant date := (current_instant at time zone 'Europe/Lisbon')::date;
  first_holiday_day constant date := lisbon_today - 21;
  last_holiday_day constant date := lisbon_today + 60;
  maximum_reference_attempts constant int := 5;
begin
  -- Locks are taken in this order, the one book_appointment reads in, so the two cannot deadlock.
  truncate
    public.services,
    public.working_hours,
    public.appointments,
    public.time_off,
    public.patients;

  insert into public.services
    (id, name, description, duration_minutes, session_count, price_cents, bookable_online, sort_order)
  values
    ('00000000-0000-4000-8000-000000000001', 'Avaliação inicial', 'Conversa, observação e plano.', 60, 1, 4500, true, 1),
    ('00000000-0000-4000-8000-000000000002', 'Sessão de fisioterapia', 'Depois da avaliação.', 45, 1, 3500, true, 2),
    ('00000000-0000-4000-8000-000000000003', 'Pack de 10 sessões', '', 45, 10, 32000, false, 3);

  insert into public.working_hours (weekday, starts_at, ends_at)
  select weekday, '09:00'::time, '13:00'::time from generate_series(1, 6) as weekday
  union all
  select weekday, '14:30'::time, '19:30'::time from generate_series(1, 5) as weekday;

  insert into public.time_off (starts_at, ends_at, reason)
  select
    public.lisbon_timestamp(holiday.holiday_date, '00:00'),
    public.lisbon_timestamp(holiday.holiday_date + 1, '00:00'),
    'Feriado: ' || holiday.holiday_name
  from generate_series(
    extract(year from first_holiday_day)::int,
    extract(year from last_holiday_day)::int
  ) as calendar_year
  cross join public.portuguese_holidays(calendar_year) as holiday
  where holiday.holiday_date between first_holiday_day and last_holiday_day;

  with phone_settings as (
    select '910000' as prefix
  ),
  patient_rows (full_name, phone_counter, email, internal_note) as (
    values
      ('Maria Fernanda Soares', 1, null, 'Prefere de manhã'),
      ('António Manuel Pereira', 2, null, null),
      ('Rita Almeida Campos', 3, 'rita.campos@example.com', null),
      ('João Pedro Ribeiro', 4, null, null),
      ('Beatriz Nogueira', 5, 'beatriz.nogueira@example.com', null),
      ('Carlos Alberto Monteiro', 6, null, 'Liga antes de vir'),
      ('Inês Vasconcelos', 7, null, null),
      ('Tomás Barroso', 8, null, null),
      ('Helena Maria Cardoso', 9, null, 'Prefere de tarde'),
      ('Rui Miguel Cardoso', 9, 'rui.cardoso@example.com', null),
      ('Sofia Matos', 10, null, null),
      ('Duarte Quintela', 11, null, null),
      ('Ana Luísa Pinheiro', 12, 'ana.pinheiro@example.com', null),
      ('Miguel Ângelo Faria', 13, null, null),
      ('Lúcia Rocha', 14, null, 'Prefere de tarde'),
      ('Francisco Amaral', 15, null, null),
      ('Joaquim Ferreira da Costa', 16, null, 'Chega sempre cedo'),
      ('Carla Sofia Mendes', 17, null, null),
      ('Pedro Gonçalves', 18, 'pedro.goncalves@example.com', null),
      ('Teresa Vilaça', 19, null, null),
      ('Gabriel Sampaio', 20, null, null),
      ('Leonor Azevedo', 21, null, null),
      ('Manuel Joaquim Silva', 22, null, 'Liga antes de vir'),
      ('Cristina Moreira', 23, null, null),
      ('Diogo Santos Lima', 24, null, null),
      ('Madalena Correia', 25, 'madalena.correia@example.com', null),
      ('Fernando Tavares', 26, null, null),
      ('Alice Rodrigues', 27, null, 'Prefere de manhã'),
      ('Hugo Batista', 28, null, null),
      ('Patrícia Neves', 29, null, null),
      ('Bruno Teles', 30, null, null),
      ('Isabel Cunha Fonseca', 31, null, null),
      ('Nuno Esteves', 32, 'nuno.esteves@example.com', null),
      ('Marta Sequeira', 33, null, null),
      ('Vasco Pimenta', 34, null, null),
      ('Amélia Dias', 35, null, 'Liga antes de vir'),
      ('Paulo Dias Henriques', 35, null, null),
      ('Catarina Lobo', 36, null, null),
      ('Filipe Castro', 37, null, null),
      ('Diana Marques', 38, null, null),
      ('Armando Pires', 39, null, 'Liga antes de vir'),
      ('Susana Ventura', 40, null, null),
      ('Ricardo Valente', 41, 'ricardo.valente@example.com', null),
      ('Margarida Antunes', 42, null, null),
      ('Luís Carvalho', 43, null, null),
      ('Olívia Peixoto', 44, null, null),
      ('André Fontes', 45, null, null),
      ('Graça Medeiros', 46, null, 'Prefere de manhã'),
      ('Eduardo Medeiros', 46, null, null),
      ('Raquel Bastos', 47, null, null),
      ('Jorge Santana', 48, null, null),
      ('Mariana Louro', 49, 'mariana.louro@example.com', null),
      ('Sérgio Oliveira', 50, null, null),
      ('Berta Guimarães', 51, null, 'Prefere de manhã'),
      ('Álvaro Coelho', 52, null, null),
      ('Violeta Cruz', 53, null, null),
      ('Henrique Sá', 54, 'henrique.sa@example.com', null),
      ('Clara Freitas', 55, null, null),
      ('Simão Torres', 56, null, null),
      ('Lurdes Torres', 56, null, 'Liga antes de vir')
  )
  insert into public.patients (full_name, phone, email, internal_note)
  select
    patient_rows.full_name,
    phone_settings.prefix || lpad(patient_rows.phone_counter::text, 3, '0'),
    patient_rows.email,
    patient_rows.internal_note
  from patient_rows
  cross join phone_settings;

  -- References are random, so two of the generated ones can be equal: the insert is then repeated.
  for reference_attempt in 1..maximum_reference_attempts loop
    begin
      with days as (
        select lisbon_today + day_offset as day
        from generate_series(-21, 14) as day_offset
        where not exists (
          select 1
          from public.time_off
          where time_off.starts_at = public.lisbon_timestamp(lisbon_today + day_offset, '00:00')
        )
      ),
      slots as (
        select days.day, working_hours.starts_at + slot_number * interval '1 hour' as slot_time
        from days
        join public.working_hours
          on working_hours.weekday = extract(isodow from days.day)::int
        cross join generate_series(0, 4) as slot_number
        where working_hours.starts_at + (slot_number + 1) * interval '1 hour' <= working_hours.ends_at
      ),
      fingerprints as (
        select slots.day, slots.slot_time, decode(md5(slots.day::text || slots.slot_time::text), 'hex') as fingerprint
        from slots
      ),
      numbered_patients as (
        select
          patients.id,
          row_number() over (order by patients.phone, patients.full_name) as patient_number,
          count(*) over () as patient_total
        from public.patients
      ),
      planned as (
        select
          public.lisbon_timestamp(fingerprints.day, fingerprints.slot_time) as starts_at,
          case
            when get_byte(fingerprints.fingerprint, 1) % 10 < 2 then 'Avaliação inicial'
            else 'Sessão de fisioterapia'
          end as service_name,
          get_byte(fingerprints.fingerprint, 2) * 256 + get_byte(fingerprints.fingerprint, 3) as patient_pick,
          get_byte(fingerprints.fingerprint, 4) % 100 as status_roll,
          get_byte(fingerprints.fingerprint, 5) % 100 as source_roll
        from fingerprints
        where get_byte(fingerprints.fingerprint, 0) < 140
      ),
      ranked as (
        select
          planned.*,
          row_number() over (
            partition by planned.starts_at >= current_instant
            order by planned.status_roll, planned.starts_at
          ) as rank_in_period
        from planned
      )
      insert into public.appointments (patient_id, service_id, starts_at, ends_at, status, source)
      select
        numbered_patients.id,
        services.id,
        ranked.starts_at,
        ranked.starts_at + services.duration_minutes * interval '1 minute',
        (
          case
            when ranked.starts_at < current_instant and ranked.status_roll < 82 then 'concluida'
            when ranked.starts_at < current_instant and ranked.status_roll < 91 then 'faltou'
            when ranked.starts_at < current_instant then 'cancelada'
            when ranked.rank_in_period <= 2 then 'cancelada'
            else 'confirmada'
          end
        )::public.appointment_status,
        (case when ranked.source_roll < 55 then 'online' else 'rececao' end)::public.appointment_source
      from ranked
      join public.services
        on services.name = ranked.service_name
      join numbered_patients
        on numbered_patients.patient_number = 1 + ranked.patient_pick % numbered_patients.patient_total;

      return;
    exception
      when unique_violation then
        null;
    end;
  end loop;

  raise exception 'demo_reset_failed' using errcode = 'internal_error';
end
$$;

revoke execute on function
  public.easter_sunday(int),
  public.portuguese_holidays(int),
  public.reset_demo_data(timestamptz)
from public, anon, authenticated, service_role;

-- The history of job runs is never cleaned by pg_cron, so the job trims it too.
select cron.schedule(
  'reset-demo-data',
  '30 3 * * *',
  $$select public.reset_demo_data(); delete from cron.job_run_details where end_time < now() - interval '7 days'$$
);
