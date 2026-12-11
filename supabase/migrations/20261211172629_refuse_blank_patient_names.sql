alter table public.patients
  add constraint patients_full_name_is_not_blank
  check (public.normalize_patient_name(full_name) <> '');

drop index public.patients_phone_index;
