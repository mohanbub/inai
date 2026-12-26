-- ANNAI MVP — core schema, helpers, triggers
-- Applied through the Supabase MCP in project qggfkbncsxdbgxiqwqcn.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  phone text check (phone is null or char_length(phone) <= 20),
  city text check (city is null or char_length(city) <= 80),
  locale text not null default 'en' check (locale in ('en', 'ta')),
  role text not null default 'user' check (role in ('user', 'organization', 'admin')),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_en text not null,
  name_ta text not null,
  description_en text not null default '',
  description_ta text not null default '',
  icon text not null default 'HeartHandshake',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 160),
  registration_number text check (registration_number is null or char_length(registration_number) <= 60),
  description text not null default '' check (char_length(description) <= 4000),
  website text check (website is null or char_length(website) <= 200),
  contact_email text not null check (char_length(contact_email) <= 160),
  contact_phone text not null check (char_length(contact_phone) <= 20),
  city text not null default 'Tiruvannamalai',
  district text not null default 'Tiruvannamalai',
  logo_url text,
  status text not null default 'pending' check (status in ('pending', 'verified', 'suspended')),
  verified_at timestamptz,
  verified_by uuid references auth.users(id),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.initiatives (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title_en text not null check (char_length(title_en) between 4 and 160),
  title_ta text not null default '',
  summary_en text not null check (char_length(summary_en) between 10 and 400),
  summary_ta text not null default '',
  description_en text not null check (char_length(description_en) between 20 and 8000),
  description_ta text not null default '',
  category_id uuid not null references public.categories(id),
  organization_id uuid references public.organizations(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete restrict,
  location_city text not null check (char_length(location_city) between 2 and 80),
  location_district text not null check (char_length(location_district) between 2 and 80),
  state text not null default 'Tamil Nadu',
  status text not null default 'pending' check (status in ('pending', 'published', 'rejected', 'archived', 'completed')),
  goal_amount numeric(12, 2) not null default 0 check (goal_amount >= 0),
  beneficiaries_target int check (beneficiaries_target is null or beneficiaries_target > 0),
  donations_enabled boolean not null default false,
  cover_image_url text,
  is_demo boolean not null default false,
  review_notes text,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists initiatives_status_idx on public.initiatives(status);
create index if not exists initiatives_category_idx on public.initiatives(category_id);
create index if not exists initiatives_district_idx on public.initiatives(location_district);
create index if not exists initiatives_created_by_idx on public.initiatives(created_by);

create table if not exists public.support_requests (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique default ('ANN-SR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  user_id uuid not null references auth.users(id) on delete cascade,
  requester_name text not null check (char_length(requester_name) between 2 and 120),
  contact_phone text not null check (char_length(contact_phone) between 6 and 20),
  contact_email text not null check (char_length(contact_email) <= 160),
  location_city text not null check (char_length(location_city) between 2 and 80),
  location_district text not null check (char_length(location_district) between 2 and 80),
  category_id uuid not null references public.categories(id),
  title text not null check (char_length(title) between 4 and 160),
  description text not null check (char_length(description) between 20 and 4000),
  amount_requested numeric(12, 2) check (amount_requested is null or amount_requested > 0),
  status text not null default 'submitted' check (status in ('submitted', 'under_review', 'info_requested', 'approved', 'rejected', 'fulfilled', 'closed')),
  consent boolean not null default false check (consent = true),
  review_notes text,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists support_requests_user_idx on public.support_requests(user_id);
create index if not exists support_requests_status_idx on public.support_requests(status);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  support_request_id uuid references public.support_requests(id) on delete cascade,
  initiative_id uuid references public.initiatives(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null check (mime_type in ('application/pdf', 'image/png', 'image/jpeg', 'image/webp')),
  file_size int not null check (file_size > 0 and file_size <= 5242880),
  kind text not null default 'supporting_document' check (kind in ('supporting_document', 'registration_certificate', 'report', 'image')),
  created_at timestamptz not null default now(),
  check (support_request_id is not null or initiative_id is not null or organization_id is not null)
);

create index if not exists documents_owner_idx on public.documents(owner_id);
create index if not exists documents_request_idx on public.documents(support_request_id);
create index if not exists documents_initiative_idx on public.documents(initiative_id);

create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique default ('ANN-DN-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  initiative_id uuid not null references public.initiatives(id) on delete restrict,
  donor_id uuid references auth.users(id) on delete set null,
  donor_name text not null check (char_length(donor_name) between 2 and 160),
  donor_email text not null check (char_length(donor_email) <= 160),
  donor_type text not null default 'individual' check (donor_type in ('individual', 'organization', 'anonymous')),
  amount numeric(12, 2) not null check (amount >= 100 and amount <= 1000000),
  currency text not null default 'INR' check (currency = 'INR'),
  status text not null default 'pending' check (status in ('pledged', 'pending', 'verified', 'failed', 'refunded')),
  payment_gateway text not null default 'none',
  gateway_order_id text,
  gateway_payment_id text,
  is_demo boolean not null default false,
  verified_at timestamptz,
  verified_by uuid references auth.users(id),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists donations_initiative_idx on public.donations(initiative_id);
create index if not exists donations_donor_idx on public.donations(donor_id);
create index if not exists donations_status_idx on public.donations(status);

create table if not exists public.donation_records (
  id uuid primary key default gen_random_uuid(),
  donation_id uuid not null references public.donations(id) on delete restrict,
  initiative_id uuid not null references public.initiatives(id) on delete restrict,
  entry_type text not null check (entry_type in ('receipt', 'verification', 'refund', 'utilization')),
  amount numeric(12, 2) not null check (amount > 0),
  direction text not null check (direction in ('in', 'out')),
  description text not null default '',
  recorded_by uuid references auth.users(id),
  metadata jsonb not null default '{}'::jsonb,
  recorded_at timestamptz not null default now()
);

create index if not exists donation_records_donation_idx on public.donation_records(donation_id);
create index if not exists donation_records_initiative_idx on public.donation_records(initiative_id);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  title_en text not null check (char_length(title_en) between 4 and 180),
  title_ta text not null default '',
  summary_en text not null check (char_length(summary_en) between 10 and 600),
  summary_ta text not null default '',
  content_en text not null default '',
  content_ta text not null default '',
  report_type text not null default 'transparency' check (report_type in ('transparency', 'utilization', 'annual')),
  initiative_id uuid references public.initiatives(id) on delete set null,
  period_start date,
  period_end date,
  total_received numeric(12, 2) not null default 0 check (total_received >= 0),
  total_utilized numeric(12, 2) not null default 0 check (total_utilized >= 0),
  document_path text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  is_demo boolean not null default false,
  published_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title_en text not null,
  title_ta text not null default '',
  body_en text not null default '',
  body_ta text not null default '',
  link text,
  type text not null default 'general',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  actor_role text,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_entity_idx on public.audit_logs(entity_type, entity_id);
create index if not exists audit_logs_created_idx on public.audit_logs(created_at desc);

create table if not exists public.saved_initiatives (
  user_id uuid not null references auth.users(id) on delete cascade,
  initiative_id uuid not null references public.initiatives(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, initiative_id)
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) <= 160),
  subject text not null check (char_length(subject) between 2 and 160),
  message text not null check (char_length(message) between 10 and 4000),
  status text not null default 'new' check (status in ('new', 'read', 'archived')),
  created_at timestamptz not null default now()
);

create table if not exists public.platform_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  count int not null default 0
);

-- ---------------------------------------------------------------------------
-- Settings seed (non-sensitive platform configuration)
-- ---------------------------------------------------------------------------

insert into public.platform_settings (key, value) values
  ('fundraising_enabled', 'false'::jsonb),
  ('pilot_district', '"Tiruvannamalai"'::jsonb),
  ('contact_email', '"hello@annai.org"'::jsonb),
  ('contact_phone', '"+91 4175 000000"'::jsonb),
  ('contact_address', '"ANNAI Pilot Office, Tiruvannamalai, Tamil Nadu 606601"'::jsonb)
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- Helper functions (security definer, pinned search_path)
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin');
$$;

create or replace function public.current_org_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select o.id from public.organizations o where o.owner_id = auth.uid() and o.status <> 'suspended' limit 1;
$$;

create or replace function public.owns_initiative(p_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.initiatives i where i.id = p_id and i.created_by = auth.uid());
$$;

create or replace function public.owns_support_request(p_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.support_requests r where r.id = p_id and r.user_id = auth.uid());
$$;

create or replace function public.owns_organization(p_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.organizations o where o.id = p_id and o.owner_id = auth.uid());
$$;

create or replace function public.can_view_donation(p_donation_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.donations d
    left join public.initiatives i on i.id = d.initiative_id
    left join public.organizations o on o.id = i.organization_id
    where d.id = p_donation_id
      and (
        d.donor_id = auth.uid()
        or public.is_admin()
        or (o.owner_id = auth.uid() and o.status = 'verified')
      )
  );
$$;

create or replace function public.check_rate_limit(p_bucket text, p_key text, p_limit int, p_window_seconds int)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_key text := left(p_bucket, 40) || ':' || left(coalesce(p_key, 'unknown'), 120);
  v_count int;
begin
  insert into public.rate_limits (key, window_start, count)
  values (v_key, now(), 1)
  on conflict (key) do update set
    count = case when public.rate_limits.window_start < now() - make_interval(secs => p_window_seconds)
                 then 1 else public.rate_limits.count + 1 end,
    window_start = case when public.rate_limits.window_start < now() - make_interval(secs => p_window_seconds)
                        then now() else public.rate_limits.window_start end
  returning count into v_count;

  return v_count <= p_limit;
end;
$$;

-- Internal helper: create a notification. Not granted to end users directly.
create or replace function public.notify_user(
  p_user_id uuid, p_title_en text, p_title_ta text, p_body_en text, p_body_ta text, p_link text, p_type text
) returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, title_en, title_ta, body_en, body_ta, link, type)
  values (p_user_id, p_title_en, p_title_ta, p_body_en, p_body_ta, p_link, p_type);
$$;

create or replace function public.log_audit(
  p_action text, p_entity_type text, p_entity_id text, p_metadata jsonb default '{}'::jsonb
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_role text;
begin
  select role into v_role from public.profiles where id = auth.uid();
  insert into public.audit_logs (actor_id, actor_role, action, entity_type, entity_id, metadata)
  values (auth.uid(), coalesce(v_role, case when auth.uid() is null then 'system' else 'unknown' end), p_action, p_entity_type, p_entity_id, coalesce(p_metadata, '{}'::jsonb));
end;
$$;

-- ---------------------------------------------------------------------------
-- Profile creation on signup + privilege guards
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, locale, role)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120),
    case when new.raw_user_meta_data ->> 'locale' = 'ta' then 'ta' else 'en' end,
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.guard_profile_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.id := old.id;
  if new.role is distinct from old.role
     and coalesce(current_setting('annai.privileged', true), '') <> 'on' then
    raise exception 'Role changes require an administrator workflow';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_update on public.profiles;
create trigger profiles_guard_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Organization workflows
-- ---------------------------------------------------------------------------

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
    'Your organization profile is awaiting verification by the ANNAI team.', 'உங்கள் அமைப்பு சுயவிவரம் ANNAI குழுவின் சரிபார்ப்புக்காக காத்திருக்கிறது.',
    '/dashboard/organization', 'organization');
  return v_id;
end;
$$;

create or replace function public.guard_organization_insert()
returns trigger language plpgsql set search_path = '' as $$
begin
  if auth.uid() is null then return new; end if;
  if public.is_admin() then return new; end if;
  raise exception 'Organizations must be registered through the application workflow';
end;
$$;

drop trigger if exists organizations_guard_insert on public.organizations;
create trigger organizations_guard_insert
  before insert on public.organizations
  for each row execute function public.guard_organization_insert();

create or replace function public.guard_organization_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if auth.uid() is null then return new; end if;
  if public.is_admin() then return new; end if;
  if new.status is distinct from old.status
     or new.owner_id is distinct from old.owner_id
     or new.verified_at is distinct from old.verified_at
     or new.verified_by is distinct from old.verified_by
     or new.is_demo is distinct from old.is_demo then
    raise exception 'Only an administrator can verify or change an organization status';
  end if;
  return new;
end;
$$;

drop trigger if exists organizations_guard_update on public.organizations;
create trigger organizations_guard_update
  before update on public.organizations
  for each row execute function public.guard_organization_update();

drop trigger if exists organizations_set_updated_at on public.organizations;
create trigger organizations_set_updated_at
  before update on public.organizations
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Initiative workflow guards
-- ---------------------------------------------------------------------------

create or replace function public.guard_initiative_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return new; end if;
  if public.is_admin() then
    new.reviewed_by := coalesce(new.reviewed_by, auth.uid());
    new.reviewed_at := coalesce(new.reviewed_at, now());
    if new.status = 'published' then new.published_at := coalesce(new.published_at, now()); end if;
    return new;
  end if;
  new.created_by := auth.uid();
  new.status := 'pending';
  new.review_notes := null;
  new.reviewed_by := null;
  new.reviewed_at := null;
  new.published_at := null;
  new.is_demo := false;
  if new.organization_id is null or new.organization_id is distinct from public.current_org_id() then
    raise exception 'Initiatives must belong to your organization profile';
  end if;
  if not exists (select 1 from public.organizations where id = new.organization_id and status = 'verified') then
    raise exception 'Your organization must be verified before submitting initiatives';
  end if;
  return new;
end;
$$;

drop trigger if exists initiatives_guard_insert on public.initiatives;
create trigger initiatives_guard_insert
  before insert on public.initiatives
  for each row execute function public.guard_initiative_insert();

create or replace function public.guard_initiative_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return new; end if;
  if public.is_admin() then
    if new.status = 'published' and old.status <> 'published' then
      new.published_at := coalesce(new.published_at, now());
    end if;
    return new;
  end if;
  if new.created_by is distinct from old.created_by
     or new.organization_id is distinct from old.organization_id
     or new.is_demo is distinct from old.is_demo
     or new.slug is distinct from old.slug
     or new.published_at is distinct from old.published_at
     or new.reviewed_by is distinct from old.reviewed_by
     or new.reviewed_at is distinct from old.reviewed_at then
    raise exception 'Protected initiative fields cannot be changed';
  end if;
  if new.status is distinct from old.status then
    if old.status = 'rejected' and new.status = 'pending' then
      new.review_notes := null;
    else
      raise exception 'Only an administrator can change initiative status';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists initiatives_guard_update on public.initiatives;
create trigger initiatives_guard_update
  before update on public.initiatives
  for each row execute function public.guard_initiative_update();

drop trigger if exists initiatives_set_updated_at on public.initiatives;
create trigger initiatives_set_updated_at
  before update on public.initiatives
  for each row execute function public.set_updated_at();

create or replace function public.notify_initiative_status()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    if new.status = 'published' then
      perform public.notify_user(new.created_by, 'Initiative approved', 'முயற்சி அங்கீகரிக்கப்பட்டது',
        format('"%s" is now live on ANNAI.', new.title_en), format('"%s" இப்போது ANNAI-ல் வெளியிடப்பட்டுள்ளது.', new.title_en),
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

drop trigger if exists initiatives_notify_status on public.initiatives;
create trigger initiatives_notify_status
  after update of status on public.initiatives
  for each row execute function public.notify_initiative_status();

-- ---------------------------------------------------------------------------
-- Support requests
-- ---------------------------------------------------------------------------

create or replace function public.guard_support_request_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return new; end if;
  new.user_id := auth.uid();
  new.status := 'submitted';
  new.review_notes := null;
  new.reviewed_by := null;
  new.reviewed_at := null;
  return new;
end;
$$;

drop trigger if exists support_requests_guard_insert on public.support_requests;
create trigger support_requests_guard_insert
  before insert on public.support_requests
  for each row execute function public.guard_support_request_insert();

create or replace function public.guard_support_request_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or public.is_admin() then
    if new.status is distinct from old.status then
      new.reviewed_by := coalesce(auth.uid(), new.reviewed_by);
      new.reviewed_at := now();
    end if;
    return new;
  end if;
  raise exception 'Only an administrator can update support requests';
end;
$$;

drop trigger if exists support_requests_guard_update on public.support_requests;
create trigger support_requests_guard_update
  before update on public.support_requests
  for each row execute function public.guard_support_request_update();

drop trigger if exists support_requests_set_updated_at on public.support_requests;
create trigger support_requests_set_updated_at
  before update on public.support_requests
  for each row execute function public.set_updated_at();

create or replace function public.notify_support_request_status()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    perform public.notify_user(new.user_id, 'Support request updated', 'உதவி கோரிக்கை புதுப்பிக்கப்பட்டது',
      format('Request %s is now: %s.', new.reference_code, replace(new.status, '_', ' ')),
      format('கோரிக்கை %s இன் நிலை: %s.', new.reference_code, new.status),
      '/dashboard/requests', 'request');
  end if;
  return new;
end;
$$;

drop trigger if exists support_requests_notify_status on public.support_requests;
create trigger support_requests_notify_status
  after update of status on public.support_requests
  for each row execute function public.notify_support_request_status();

-- ---------------------------------------------------------------------------
-- Donations: server-controlled creation and verification
-- ---------------------------------------------------------------------------

create or replace function public.create_donation_pledge(
  p_initiative_id uuid, p_amount numeric, p_donor_name text, p_donor_email text,
  p_donor_type text default 'individual', p_anonymous boolean default false
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_init public.initiatives;
  v_id uuid;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if p_amount is null or p_amount < 100 or p_amount > 1000000 then raise exception 'Amount must be between 100 and 1000000 INR'; end if;
  if p_donor_type is null or p_donor_type not in ('individual', 'organization') then raise exception 'Invalid donor type'; end if;
  if p_donor_name is null or char_length(trim(p_donor_name)) < 2 then raise exception 'Donor name is required'; end if;

  select * into v_init from public.initiatives where id = p_initiative_id and status = 'published' and donations_enabled = true;
  if not found then raise exception 'This initiative is not open for contributions'; end if;
  if v_init.organization_id is null or not exists (select 1 from public.organizations where id = v_init.organization_id and status = 'verified') then
    raise exception 'This initiative is not eligible for contributions';
  end if;
  if not public.check_rate_limit('donation_pledge', v_uid::text, 10, 3600) then
    raise exception 'Too many requests. Please try again later.';
  end if;

  insert into public.donations (initiative_id, donor_id, donor_name, donor_email, donor_type, amount, status, payment_gateway, notes)
  values (p_initiative_id, v_uid, trim(p_donor_name), p_donor_email,
          case when p_anonymous then 'anonymous' else p_donor_type end, p_amount, 'pledged', 'none',
          'Non-transactional pledge registered in demo mode. No payment has been collected.')
  returning id into v_id;

  perform public.log_audit('donation.pledge_created', 'donations', v_id::text,
    jsonb_build_object('initiative_id', p_initiative_id, 'amount', p_amount));

  return v_id;
end;
$$;

-- Verifies a donation. Callable only by the service role (webhook) and by
-- admin_verify_donation below; never granted to anon/authenticated.
create or replace function public.record_verified_donation(
  p_donation_id uuid, p_gateway text, p_gateway_payment_id text, p_paid_amount numeric, p_currency text default 'INR'
) returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_d public.donations;
  v_uid uuid := auth.uid();
begin
  if v_uid is not null and not public.is_admin() then
    raise exception 'Not authorized to verify donations';
  end if;
  select * into v_d from public.donations where id = p_donation_id for update;
  if not found then raise exception 'Donation not found'; end if;
  if v_d.status = 'verified' then return false; end if;
  if v_d.status not in ('pending', 'pledged') then raise exception 'Donation cannot be verified in its current state'; end if;
  if p_paid_amount is null or p_paid_amount <> v_d.amount then raise exception 'Amount mismatch'; end if;
  if upper(coalesce(p_currency, '')) <> v_d.currency then raise exception 'Currency mismatch'; end if;
  if p_gateway_payment_id is null or char_length(trim(p_gateway_payment_id)) < 3 then raise exception 'Payment reference required'; end if;

  update public.donations
     set status = 'verified', payment_gateway = coalesce(p_gateway, 'unknown'),
         gateway_payment_id = p_gateway_payment_id, verified_at = now(), verified_by = v_uid
   where id = p_donation_id;

  insert into public.donation_records (donation_id, initiative_id, entry_type, amount, direction, description, recorded_by, metadata)
  values (p_donation_id, v_d.initiative_id, 'receipt', v_d.amount, 'in',
          'Verified contribution recorded against initiative', v_uid,
          jsonb_build_object('gateway', coalesce(p_gateway, 'unknown'), 'payment_id', p_gateway_payment_id, 'reference', v_d.reference_code));

  if v_d.donor_id is not null then
    perform public.notify_user(v_d.donor_id, 'Contribution verified', 'நன்கொடை சரிபார்க்கப்பட்டது',
      format('Your contribution %s has been verified and recorded in the transparency ledger.', v_d.reference_code),
      format('உங்கள் நன்கொடை %s சரிபார்க்கப்பட்டு வெளிப்படைத்தன்மை பதிவேட்டில் பதிவு செய்யப்பட்டுள்ளது.', v_d.reference_code),
      '/dashboard/donations', 'donation');
  end if;
  return true;
end;
$$;

create or replace function public.admin_verify_donation(
  p_donation_id uuid, p_reference text, p_note text default null, p_gateway text default 'offline'
) returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_d public.donations;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  select * into v_d from public.donations where id = p_donation_id;
  if not found then raise exception 'Donation not found'; end if;
  perform public.record_verified_donation(p_donation_id, p_gateway, p_reference, v_d.amount, v_d.currency);
  if p_note is not null then
    update public.donations set notes = left(coalesce(notes, '') || E'\n' || p_note, 1000) where id = p_donation_id;
  end if;
  return true;
end;
$$;

create or replace function public.admin_set_user_role(p_user_id uuid, p_role text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  if p_user_id = auth.uid() then raise exception 'You cannot change your own role'; end if;
  if p_role not in ('user', 'organization', 'admin') then raise exception 'Invalid role'; end if;
  if p_role <> 'organization' and exists (select 1 from public.organizations where owner_id = p_user_id) then
    raise exception 'Organization owners must keep the organization role';
  end if;
  perform set_config('annai.privileged', 'on', true);
  update public.profiles set role = p_role where id = p_user_id;
  perform public.log_audit('user.role_changed', 'profiles', p_user_id::text, jsonb_build_object('new_role', p_role));
end;
$$;

create or replace function public.guard_donation_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if auth.uid() is null then return new; end if;
  if not public.is_admin() then raise exception 'Donations can only be updated by the payment verification workflow'; end if;
  new.amount := old.amount;
  new.initiative_id := old.initiative_id;
  new.donor_id := old.donor_id;
  new.is_demo := old.is_demo;
  return new;
end;
$$;

drop trigger if exists donations_guard_update on public.donations;
create trigger donations_guard_update
  before update on public.donations
  for each row execute function public.guard_donation_update();

drop trigger if exists donations_set_updated_at on public.donations;
create trigger donations_set_updated_at
  before update on public.donations
  for each row execute function public.set_updated_at();

drop trigger if exists reports_set_updated_at on public.reports;
create trigger reports_set_updated_at
  before update on public.reports
  for each row execute function public.set_updated_at();

drop trigger if exists platform_settings_set_updated_at on public.platform_settings;
create trigger platform_settings_set_updated_at
  before update on public.platform_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Contact form (public, rate limited, write-only for visitors)
-- ---------------------------------------------------------------------------

create or replace function public.submit_contact_message(
  p_name text, p_email text, p_subject text, p_message text, p_rate_key text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not public.check_rate_limit('contact', p_rate_key, 5, 3600) then
    raise exception 'Too many messages. Please try again later.';
  end if;
  if p_name is null or char_length(trim(p_name)) < 2 then raise exception 'Name is required'; end if;
  if p_email is null or p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'A valid email is required'; end if;
  if p_message is null or char_length(trim(p_message)) < 10 then raise exception 'Message is too short'; end if;
  insert into public.contact_messages (name, email, subject, message)
  values (trim(p_name), trim(p_email), coalesce(nullif(trim(p_subject), ''), 'General enquiry'), trim(p_message))
  returning id into v_id;
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Generic audit trigger
-- ---------------------------------------------------------------------------

create or replace function public.audit_row_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_role text;
  v_entity_id text;
  v_meta jsonb;
begin
  if v_actor is not null then
    select role into v_role from public.profiles where id = v_actor;
  end if;
  if tg_op = 'INSERT' then
    v_entity_id := coalesce(to_jsonb(new) ->> 'id', to_jsonb(new) ->> 'key');
    v_meta := jsonb_build_object('new', to_jsonb(new));
  elsif tg_op = 'UPDATE' then
    v_entity_id := coalesce(to_jsonb(new) ->> 'id', to_jsonb(new) ->> 'key');
    v_meta := jsonb_build_object('old', to_jsonb(old), 'new', to_jsonb(new));
  else
    v_entity_id := coalesce(to_jsonb(old) ->> 'id', to_jsonb(old) ->> 'key');
    v_meta := jsonb_build_object('old', to_jsonb(old));
  end if;
  insert into public.audit_logs (actor_id, actor_role, action, entity_type, entity_id, metadata)
  values (v_actor, coalesce(v_role, case when v_actor is null then 'system' else 'unknown' end),
          tg_op, tg_table_name, v_entity_id, v_meta);
  return coalesce(new, old);
end;
$$;

drop trigger if exists audit_organizations on public.organizations;
create trigger audit_organizations after insert or update or delete on public.organizations
  for each row execute function public.audit_row_change();

drop trigger if exists audit_initiatives on public.initiatives;
create trigger audit_initiatives after insert or update or delete on public.initiatives
  for each row execute function public.audit_row_change();

drop trigger if exists audit_support_requests on public.support_requests;
create trigger audit_support_requests after insert or update or delete on public.support_requests
  for each row execute function public.audit_row_change();

drop trigger if exists audit_donations on public.donations;
create trigger audit_donations after insert or update or delete on public.donations
  for each row execute function public.audit_row_change();

drop trigger if exists audit_reports on public.reports;
create trigger audit_reports after insert or update or delete on public.reports
  for each row execute function public.audit_row_change();

drop trigger if exists audit_profiles_role on public.profiles;
create trigger audit_profiles_role after update of role on public.profiles
  for each row when (old.role is distinct from new.role)
  execute function public.audit_row_change();

drop trigger if exists audit_platform_settings on public.platform_settings;
create trigger audit_platform_settings after insert or update or delete on public.platform_settings
  for each row execute function public.audit_row_change();

-- Supabase default privileges grant new tables to anon/authenticated; lock them down
-- until 0002_rls.sql applies fine-grained policies and grants.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
