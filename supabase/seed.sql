-- Demo data. Safe to run again: it replaces what it owns. Every date is relative to today in Lisbon,
-- and the appointments come from a fixed pattern, so a reset always gives the same shape.

truncate public.appointments, public.patients, public.services, public.working_hours;

insert into public.services
  (name, description, duration_minutes, session_count, price_cents, bookable_online, sort_order)
values
  ('Avaliação inicial', 'Conversa, observação e plano.', 60, 1, 4500, true, 1),
  ('Sessão de fisioterapia', 'Depois da avaliação.', 45, 1, 3500, true, 2),
  ('Pack de 10 sessões', '', 45, 10, 32000, false, 3);

insert into public.working_hours (weekday, starts_at, ends_at)
select weekday, '09:00'::time, '13:00'::time from generate_series(1, 6) as weekday
union all
select weekday, '14:30'::time, '19:30'::time from generate_series(1, 5) as weekday;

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

with lisbon_today as (
  select (now() at time zone 'Europe/Lisbon')::date as day
),
days as (
  select lisbon_today.day + day_offset as day
  from lisbon_today
  cross join generate_series(-21, 14) as day_offset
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
      partition by planned.starts_at >= now()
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
      when ranked.starts_at < now() and ranked.status_roll < 82 then 'concluida'
      when ranked.starts_at < now() and ranked.status_roll < 91 then 'faltou'
      when ranked.starts_at < now() then 'cancelada'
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
