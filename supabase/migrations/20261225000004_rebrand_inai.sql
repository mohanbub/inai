-- INAI rebrand — update stored settings and outbound notification copy.

create or replace function public.register_organization(
  p_name text, p_registration_number text, p_description text, p_contact_email text,
  p_contact_phone text, p_city text, p_district text, p_website text default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_org_status text;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  select role into v_org_status from public.profiles where id = v_uid;
  if v_org_status = 'admin' then raise exception 'Administrators cannot register organizations'; end if;
  if exists (select 1 from public.organizations where owner_id = v_uid) then
    raise exception 'An organization profile already exists for this account';
  end if;
  if p_name is null or char_length(trim(p_name)) < 2 then raise exception 'Organization name is required'; end if;

  insert into public.organizations (owner_id, name, registration_number, description, contact_email, contact_phone, city, district, website)
  values (v_uid, trim(p_name), nullif(trim(coalesce(p_registration_number, '')), ''), coalesce(p_description, ''),
          p_contact_email, p_contact_phone, coalesce(nullif(trim(p_city), ''), 'Tiruvannamalai'), coalesce(nullif(trim(p_district), ''), 'Tiruvannamalai'),
          nullif(trim(coalesce(p_website, '')), ''))
  returning id into v_id;

  perform set_config('annai.privileged', 'on', true);
  update public.profiles set role = 'organization' where id = v_uid;

  perform public.notify_user(v_uid, 'Organization profile submitted', 'அமைப்பு சுயவிவரம் சமர்ப்பிக்கப்பட்டது',
    'Your organization profile is awaiting verification by the INAI team.', 'உங்கள் அமைப்பு சுயவிவரம் இணை குழுவின் சரிபார்ப்புக்காக காத்திருக்கிறது.',
    '/dashboard/organization', 'organization');
  return v_id;
end;
$$;

create or replace function public.notify_initiative_status()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    if new.status = 'published' then
      perform public.notify_user(new.created_by, 'Initiative approved', 'முயற்சி அங்கீகரிக்கப்பட்டது',
        format('"%s" is now live on INAI.', new.title_en), format('"%s" இப்போது இணையில் வெளியிடப்பட்டுள்ளது.', new.title_en),
        '/initiatives/' || new.slug, 'initiative');
    elsif new.status = 'rejected' then
      perform public.notify_user(new.created_by, 'Initiative needs changes', 'முயற்சிக்கு மாற்றங்கள் தேவை',
        format('"%s" was not approved. Review the notes and resubmit.', new.title_en), format('"%s" அங்கீகரிக்கப்படவில்லை. குறிப்புகளைப் பார்த்து மீண்டும் சமர்ப்பிக்கவும்.', new.title_en),
        '/dashboard/organization', 'initiative');
    elsif new.status = 'pending' and old.status = 'rejected' then
      perform public.notify_user(new.created_by, 'Initiative resubmitted', 'முயற்சி மீண்டும் சமர்ப்பிக்கப்பட்டது',
        format('"%s" is back in the review queue.', new.title_en), format('"%s" மீண்டும் மதிப்பாய்வு வரிசையில் உள்ளது.', new.title_en),
        '/dashboard/organization', 'initiative');
    end if;
  end if;
  return new;
end;
$$;

update public.platform_settings
   set value = to_jsonb('hello@inai.org'::text)
 where key = 'contact_email' and value = to_jsonb('hello@annai.org'::text);

update public.platform_settings
   set value = to_jsonb('INAI Pilot Office, Tiruvannamalai, Tamil Nadu 606601'::text)
 where key = 'contact_address' and value = to_jsonb('ANNAI Pilot Office, Tiruvannamalai, Tamil Nadu 606601'::text);

update public.notifications
   set title_en = replace(title_en, 'ANNAI', 'INAI'),
       title_ta = replace(title_ta, 'ANNAI', 'INAI'),
       body_en = replace(body_en, 'ANNAI', 'INAI'),
       body_ta = replace(body_ta, 'ANNAI', 'INAI')
 where title_en ilike '%ANNAI%' or title_ta ilike '%ANNAI%' or body_en ilike '%ANNAI%' or body_ta ilike '%ANNAI%';
