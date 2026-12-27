create function public.is_valid_nif(nif text)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  nif_modulus constant int := 11;
  weighted_sum int;
  remainder int;
begin
  if nif is null or nif !~ '^[0-9]{9}$' or nif = '000000000' then
    return false;
  end if;

  select sum(substr(nif, place, 1)::int * (10 - place))
  into weighted_sum
  from generate_series(1, 8) as place;

  remainder := weighted_sum % nif_modulus;

  return substr(nif, 9, 1)::int = case when remainder < 2 then 0 else nif_modulus - remainder end;
end
$$;

-- The same limits as src/lib/validation.js: change both together.
create function public.checked_patient_details(
  full_name text,
  phone text,
  email text,
  nif text,
  internal_note text
)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  -- The ICU collation makes \s and [[:alpha:]] follow Unicode whatever the database locale is.
  cleaned_name constant text :=
    trim(regexp_replace(full_name collate "und-x-icu", '\s+', ' ', 'g'));
  cleaned_email constant text := nullif(trim(email), '');
  cleaned_nif constant text :=
    nullif(regexp_replace(nif collate "und-x-icu", '\s', '', 'g'), '');
  cleaned_note constant text :=
    nullif(regexp_replace(internal_note collate "und-x-icu", '^\s+|\s+$', '', 'g'), '');
begin
  if (
    char_length(cleaned_name) between 2 and 120
    and cleaned_name collate "und-x-icu" ~ '[[:alpha:]]'
    and public.normalize_patient_name(cleaned_name) <> ''
    and phone ~ '^9[1236][0-9]{7}$'
    and (
      cleaned_email is null
      or (char_length(cleaned_email) <= 254 and cleaned_email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$')
    )
    and (cleaned_nif is null or public.is_valid_nif(cleaned_nif))
    and (cleaned_note is null or char_length(cleaned_note) <= 200)
  ) is not true then
    raise exception 'invalid_details';
  end if;

  return jsonb_build_object(
    'full_name', cleaned_name,
    'phone', phone,
    'email', cleaned_email,
    'nif', cleaned_nif,
    'internal_note', cleaned_note
  );
end
$$;

-- known_details lists what the person saving has seen or sent: the record as it was opened, and any
-- save of theirs that got no reply. A record that shows anything else was changed by someone else.
create function public.write_patient_details(
  target_patient_id uuid,
  known_details jsonb,
  new_details jsonb
)
returns void
language plpgsql
set search_path = ''
as $$
declare
  patient public.patients%rowtype;
  current_details jsonb;
  previous_phone text;
  locked_phone text;
  duplicate_patient_id uuid;
begin
  select patients.phone
  into previous_phone
  from public.patients
  where patients.id = target_patient_id;

  if not found then
    raise exception 'patient_not_found';
  end if;

  -- The lock an online booking takes for its phone. Without it, a booking could find this patient by
  -- name and phone and lose them to a rename before reading their id. Sorted, so two edits that
  -- swap phones cannot deadlock.
  foreach locked_phone in array array(
    select distinct phones.phone
    from unnest(array[previous_phone, new_details ->> 'phone']) as phones (phone)
    order by 1
  ) loop
    perform pg_advisory_xact_lock(hashtextextended('book_appointment:' || locked_phone, 0));
  end loop;

  -- "for update" would block the foreign key check of an appointment being written for this patient.
  select patients.*
  into patient
  from public.patients
  where patients.id = target_patient_id
  for no key update;

  if not found then
    raise exception 'patient_not_found';
  end if;

  current_details := jsonb_build_object(
    'full_name', patient.full_name,
    'phone', patient.phone,
    'email', patient.email,
    'nif', patient.nif,
    'internal_note', patient.internal_note
  );

  if current_details = new_details then
    return;
  end if;

  if not exists (
    select 1
    from jsonb_array_elements(known_details) as known (details)
    where known.details = current_details
  ) then
    raise exception 'patient_changed';
  end if;

  begin
    update public.patients
    set
      full_name = new_details ->> 'full_name',
      phone = new_details ->> 'phone',
      email = new_details ->> 'email',
      nif = new_details ->> 'nif',
      internal_note = new_details ->> 'internal_note'
    where patients.id = target_patient_id;
  exception
    -- Two edits that swap the name and phone of two patients wait for each other.
    when unique_violation or deadlock_detected then
      select patients.id
      into duplicate_patient_id
      from public.patients
      where patients.id <> target_patient_id
        and patients.phone = new_details ->> 'phone'
        and public.normalize_patient_name(patients.full_name)
          = public.normalize_patient_name(new_details ->> 'full_name');

      if duplicate_patient_id is null then
        raise exception 'save_failed';
      end if;

      raise exception 'patient_exists' using detail = duplicate_patient_id;
  end;
end
$$;

create function public.create_patient(
  new_patient_id uuid,
  known_details jsonb,
  new_full_name text,
  new_phone text,
  new_email text,
  new_nif text,
  new_internal_note text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_details jsonb;
  duplicate_patient_id uuid;
begin
  if public.current_staff_role() is null then
    raise exception 'staff_only' using errcode = 'insufficient_privilege';
  end if;

  if new_patient_id is null or jsonb_typeof(known_details) is distinct from 'array' then
    raise exception 'invalid_details';
  end if;

  new_details := public.checked_patient_details(
    new_full_name, new_phone, new_email, new_nif, new_internal_note
  );

  insert into public.patients (id, full_name, phone, email, nif, internal_note)
  values (
    new_patient_id,
    new_details ->> 'full_name',
    new_details ->> 'phone',
    new_details ->> 'email',
    new_details ->> 'nif',
    new_details ->> 'internal_note'
  )
  on conflict do nothing;

  if found then
    return new_patient_id;
  end if;

  -- The id is chosen by the form, so finding it means an earlier try of the same form was saved.
  if exists (select 1 from public.patients where patients.id = new_patient_id) then
    perform public.write_patient_details(new_patient_id, known_details, new_details);
    return new_patient_id;
  end if;

  select patients.id
  into duplicate_patient_id
  from public.patients
  where patients.phone = new_details ->> 'phone'
    and public.normalize_patient_name(patients.full_name)
      = public.normalize_patient_name(new_details ->> 'full_name');

  if duplicate_patient_id is null then
    raise exception 'save_failed';
  end if;

  raise exception 'patient_exists' using detail = duplicate_patient_id;
end
$$;

create function public.update_patient(
  target_patient_id uuid,
  known_details jsonb,
  new_full_name text,
  new_phone text,
  new_email text,
  new_nif text,
  new_internal_note text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.current_staff_role() is null then
    raise exception 'staff_only' using errcode = 'insufficient_privilege';
  end if;

  if jsonb_typeof(known_details) is distinct from 'array' then
    raise exception 'invalid_details';
  end if;

  perform public.write_patient_details(
    target_patient_id,
    known_details,
    public.checked_patient_details(
      new_full_name, new_phone, new_email, new_nif, new_internal_note
    )
  );

  return target_patient_id;
end
$$;

revoke execute on function
  public.is_valid_nif(text),
  public.checked_patient_details(text, text, text, text, text),
  public.write_patient_details(uuid, jsonb, jsonb),
  public.create_patient(uuid, jsonb, text, text, text, text, text),
  public.update_patient(uuid, jsonb, text, text, text, text, text)
from public, anon, authenticated;

grant execute on function
  public.create_patient(uuid, jsonb, text, text, text, text, text),
  public.update_patient(uuid, jsonb, text, text, text, text, text)
to authenticated;

drop policy "Staff add patients" on public.patients;
drop policy "Staff change patients" on public.patients;
revoke insert, update on table public.patients from authenticated;
