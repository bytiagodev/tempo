import { runSql } from './database.js'

export const agendaDay = '2031-03-11'
export const dayAfterAgendaDay = '2031-03-12'

export const agendaPatients = {
  confirmed: 'Ensaio Agenda Confirmada',
  cancelled: 'Ensaio Agenda Cancelada',
  today: 'Ensaio Agenda De Hoje',
}

export const absenceReason = 'Formação de ensaio'

export function removeAgendaData() {
  runSql(
    `delete from public.appointments
     using public.patients
     where patients.id = appointments.patient_id
       and patients.full_name like 'Ensaio Agenda %';
     delete from public.patients where full_name like 'Ensaio Agenda %';
     delete from public.time_off where reason = :'reason';`,
    { reason: absenceReason },
  )
}

export function addPatient({ fullName, phone }) {
  runSql(
    `insert into public.patients (full_name, phone)
     values (:'full_name', :'phone');`,
    { full_name: fullName, phone },
  )
}

export function addAppointment({
  patientName,
  phone,
  physiotherapistName,
  lisbonDay,
  startTime,
  endTime,
  status,
}) {
  runSql(
    `with patient as (
       insert into public.patients (full_name, phone)
       values (:'patient_name', :'phone')
       returning id
     )
     insert into public.appointments
       (patient_id, service_id, physiotherapist_id, starts_at, ends_at, status, source)
     select
       patient.id,
       services.id,
       physiotherapists.id,
       public.lisbon_timestamp(:'day', :'start_time'),
       public.lisbon_timestamp(:'day', :'end_time'),
       :'status'::public.appointment_status,
       'rececao'::public.appointment_source
     from patient, public.services, public.physiotherapists
     where services.name = 'Sessão de fisioterapia'
       and physiotherapists.full_name = :'physiotherapist_name';`,
    {
      patient_name: patientName,
      phone,
      physiotherapist_name: physiotherapistName,
      day: lisbonDay,
      start_time: startTime,
      end_time: endTime,
      status,
    },
  )
}

function addAbsence({ physiotherapistName, lisbonDay, startTime, endTime }) {
  runSql(
    `insert into public.time_off (physiotherapist_id, starts_at, ends_at, reason)
     select
       id,
       public.lisbon_timestamp(:'day', :'start_time'),
       public.lisbon_timestamp(:'day', :'end_time'),
       :'reason'
     from public.physiotherapists
     where full_name = :'physiotherapist_name';`,
    {
      physiotherapist_name: physiotherapistName,
      day: lisbonDay,
      start_time: startTime,
      end_time: endTime,
      reason: absenceReason,
    },
  )
}

export function lisbonToday() {
  return runSql("select (now() at time zone 'Europe/Lisbon')::date;")
}

export function addAgendaData() {
  removeAgendaData()
  addAppointment({
    patientName: agendaPatients.confirmed,
    phone: '910000001',
    physiotherapistName: 'Joana Sarmento',
    lisbonDay: agendaDay,
    startTime: '10:00',
    endTime: '10:45',
    status: 'confirmada',
  })
  addAppointment({
    patientName: agendaPatients.cancelled,
    phone: '910000002',
    physiotherapistName: 'Duarte Meireles',
    lisbonDay: agendaDay,
    startTime: '11:00',
    endTime: '11:45',
    status: 'cancelada',
  })
  addAppointment({
    patientName: agendaPatients.today,
    phone: '910000003',
    physiotherapistName: 'Duarte Meireles',
    lisbonDay: lisbonToday(),
    startTime: '12:00',
    endTime: '12:45',
    status: 'cancelada',
  })
  addAbsence({
    physiotherapistName: 'Duarte Meireles',
    lisbonDay: agendaDay,
    startTime: '14:30',
    endTime: '19:30',
  })
}
