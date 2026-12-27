create function public.patient_search_phone_part(search_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(
    regexp_replace(search_text, '[\s.-]', '', 'g'), '^(\+351|00351)', ''
  )
$$;

create function public.patient_matches_search(
  patient_full_name text,
  patient_phone text,
  search_text text
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    char_length(replace(typed.name_part, ' ', '')) >= 3
      and (
        (typed.phone_part ~ '^[0-9]{3,}$' and strpos(patient_phone, typed.phone_part) > 0)
        or not exists (
          select 1
          from unnest(string_to_array(typed.name_part, ' ')) as typed_word
          where strpos(public.normalize_patient_name(patient_full_name), typed_word) = 0
        )
      ),
    false
  )
  from (
    select
      public.normalize_patient_name(search_text) as name_part,
      public.patient_search_phone_part(search_text) as phone_part
  ) as typed
$$;

create or replace function public.search_patients(search_text text)
returns table (id uuid, full_name text, phone text)
language sql
stable
set search_path = ''
as $$
  select patients.id, patients.full_name, patients.phone
  from public.patients
  where public.patient_matches_search(patients.full_name, patients.phone, search_text)
  order by
    (
      starts_with(
        public.normalize_patient_name(patients.full_name),
        public.normalize_patient_name(search_text)
      )
      or starts_with(patients.phone, public.patient_search_phone_part(search_text))
    ) desc,
    public.normalize_patient_name(patients.full_name),
    patients.phone
  limit 8
$$;

create function public.list_patients(
  search_text text,
  appointment_filter text,
  sort_order text,
  page_number int
)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with settings as (
    select 25 as page_size
  ),
  matched as (
    select
      patients.id,
      patients.full_name,
      patients.phone,
      public.normalize_patient_name(patients.full_name) as sort_name,
      next_appointment.starts_at as next_appointment_start
    from public.patients
    left join lateral (
      select appointments.starts_at
      from public.appointments
      where appointments.patient_id = patients.id
        and appointments.status = 'confirmada'
        and appointments.starts_at > now()
      order by appointments.starts_at
      limit 1
    ) as next_appointment on true
    where coalesce(search_text, '') = ''
      or public.patient_matches_search(patients.full_name, patients.phone, search_text)
  ),
  filtered as (
    select *
    from matched
    where case appointment_filter
      when 'with_next' then matched.next_appointment_start is not null
      when 'without_next' then matched.next_appointment_start is null
      else true
    end
  ),
  counted as (
    select count(*)::int as total
    from filtered
  ),
  paging as (
    select
      counted.total,
      settings.page_size,
      least(
        greatest(coalesce(page_number, 1), 1),
        greatest((counted.total + settings.page_size - 1) / settings.page_size, 1)
      ) as page
    from counted, settings
  ),
  ordered as (
    select
      filtered.*,
      row_number() over (
        order by
          case when sort_order = 'next_appointment' then filtered.next_appointment_start end nulls last,
          filtered.sort_name,
          filtered.phone,
          filtered.id
      ) as place
    from filtered
  )
  select jsonb_build_object(
    'total', paging.total,
    'page', paging.page,
    'page_size', paging.page_size,
    'patients', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', ordered.id,
            'full_name', ordered.full_name,
            'phone', ordered.phone,
            'next_appointment_start', ordered.next_appointment_start
          )
          order by ordered.place
        )
        from ordered
        where ordered.place > (paging.page - 1) * paging.page_size
          and ordered.place <= paging.page * paging.page_size
      ),
      '[]'::jsonb
    )
  )
  from paging
$$;

revoke execute on function
  public.patient_search_phone_part(text),
  public.patient_matches_search(text, text, text),
  public.list_patients(text, text, text, int)
from public, anon, authenticated;

grant execute on function
  public.patient_search_phone_part(text),
  public.patient_matches_search(text, text, text),
  public.list_patients(text, text, text, int)
to authenticated;
