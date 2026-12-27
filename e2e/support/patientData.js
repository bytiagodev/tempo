import { runSql, selectRows } from './database.js'

export function removePatientsNamed(namePrefix) {
  runSql(
    `delete from public.appointments
     using public.patients
     where patients.id = appointments.patient_id
       and patients.full_name ilike :'pattern';
     delete from public.patients where full_name ilike :'pattern';`,
    { pattern: `${namePrefix} %` },
  )
}

export function addPatient({
  fullName,
  phone,
  email = '',
  nif = '',
  note = '',
}) {
  runSql(
    `insert into public.patients (full_name, phone, email, nif, internal_note)
     values (
       :'full_name', :'phone', nullif(:'email', ''), nullif(:'nif', ''),
       nullif(:'note', '')
     );`,
    { full_name: fullName, phone, email, nif, note },
  )
}

export function findPatientsByPhone(phone) {
  return selectRows(
    `select id, full_name, phone, email, nif, internal_note
     from public.patients
     where phone = :'phone'
     order by full_name`,
    { phone },
  )
}
