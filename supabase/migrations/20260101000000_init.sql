-- ============================================================================
-- INAI — initial schema, Row Level Security, triggers, indexes, storage policies
-- Pilot: Tiruvannamalai, Tamil Nadu. Payments intentionally absent.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('user', 'volunteer', 'organization', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.request_category as enum ('education', 'community', 'emergency', 'accessibility', 'basic_needs');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.request_urgency as enum ('low', 'medium', 'high', 'critical');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.request_status as enum ('open', 'in_review', 'matched', 'fulfilled', 'closed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.privacy_level as enum ('public', 'limited', 'private');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.verification_status as enum ('pending', 'verified', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.initiative_status as enum ('draft', 'pending_review', 'approved', 'rejected', 'completed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.initiative_category as enum ('education', 'health', 'environment', 'livelihood', 'community', 'emergency', 'accessibility');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.volunteer_status as enum ('pending', 'approved', 'declined');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.availability_type as enum ('weekdays', 'weekends', 'flexible', 'emergency');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- SECURITY DEFINER avoids recursive RLS evaluation on profiles.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

create or replace function public.is_verified_organization()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.organizations o
    join public.profiles p on p.id = o.owner_id
    where p.id = (select auth.uid())
      and o.verification_status = 'verified'
  );
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null unique,
  phone text,
  district text not null default 'Tiruvannamalai',
  language text not null default 'en' check (language in ('en', 'ta')),
  role public.user_role not null default 'user',
  bio text check (char_length(bio) <= 1000),
  skills text[] not null default '{}',
  avatar_url text,
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 160),
  slug text not null unique,
  registration_number text,
  description text not null check (char_length(description) between 20 and 4000),
  focus_areas text[] not null default '{}',
  district text not null default 'Tiruvannamalai',
  address text,
  contact_email text not null,
  contact_phone text,
  website text,
  verification_status public.verification_status not null default 'pending',
  verification_notes text,
  verified_by uuid references public.profiles(id),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.support_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 5 and 160),
  description text not null check (char_length(description) between 20 and 4000),
  category public.request_category not null,
  urgency public.request_urgency not null default 'medium',
  district text not null default 'Tiruvannamalai',
  location_detail text,
  needed_by date,
  status public.request_status not null default 'open',
  privacy_level public.privacy_level not null default 'limited',
  assigned_volunteer_id uuid references public.profiles(id),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.volunteer_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text not null,
  district text not null default 'Tiruvannamalai',
  areas_of_interest text[] not null default '{}',
  availability public.availability_type not null default 'flexible',
  skills text not null default '',
  motivation text not null check (char_length(motivation) between 20 and 2000),
  status public.volunteer_status not null default 'pending',
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.initiatives (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null check (char_length(title) between 5 and 180),
  summary text not null check (char_length(summary) between 20 and 500),
  description text not null check (char_length(description) between 30 and 8000),
  category public.initiative_category not null,
  district text not null default 'Tiruvannamalai',
  location_detail text,
  target_beneficiaries integer not null default 0 check (target_beneficiaries >= 0),
  start_date date,
  end_date date,
  status public.initiative_status not null default 'draft',
  admin_notes text,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.initiative_updates (
  id uuid primary key default gen_random_uuid(),
  initiative_id uuid not null references public.initiatives(id) on delete cascade,
  title text not null check (char_length(title) between 5 and 160),
  body text not null check (char_length(body) between 20 and 4000),
  progress_percent integer not null default 0 check (progress_percent between 0 and 100),
  reported_by uuid not null references public.profiles(id) on delete cascade,
  verification_status public.verification_status not null default 'pending',
  verified_by uuid references public.profiles(id),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.impact_reports (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text not null,
  period_label text not null,
  district text not null default 'Tiruvannamalai',
  metrics jsonb not null default '{}'::jsonb,
  published boolean not null default false,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null,
  message text not null check (char_length(message) between 10 and 4000),
  status text not null default 'new' check (status in ('new', 'in_progress', 'resolved')),
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  requested_role text := new.raw_user_meta_data ->> 'role';
  assigned_role public.user_role := 'user';
begin
  if requested_role in ('volunteer', 'organization') then
    assigned_role := requested_role::public.user_role;
  end if;
  insert into public.profiles (id, full_name, email, phone, role, district, language)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
    new.email,
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    assigned_role,
    coalesce(nullif(new.raw_user_meta_data ->> 'district', ''), 'Tiruvannamalai'),
    case when new.raw_user_meta_data ->> 'language' = 'ta' then 'ta' else 'en' end
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Prevent privilege escalation through profile updates.
create or replace function public.enforce_profile_role()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  actor_role public.user_role;
begin
  if new.role is distinct from old.role then
    select role into actor_role from public.profiles where id = (select auth.uid());
    if actor_role is distinct from 'admin' then
      raise exception 'Only administrators can change roles';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists enforce_profile_role_on_update on public.profiles;
create trigger enforce_profile_role_on_update
  before update on public.profiles
  for each row execute function public.enforce_profile_role();

create or replace function public.enforce_admin_fields()
returns trigger language plpgsql as $$
begin
  if not public.is_admin() then
    new.verification_status := old.verification_status;
    new.verification_notes := old.verification_notes;
    new.verified_by := old.verified_by;
    new.verified_at := old.verified_at;
  end if;
  return new;
end $$;

drop trigger if exists organizations_admin_fields on public.organizations;
create trigger organizations_admin_fields
  before update on public.organizations
  for each row execute function public.enforce_admin_fields();

drop trigger if exists initiatives_admin_fields on public.initiatives;
create trigger initiatives_admin_fields
  before update on public.initiatives
  for each row execute function public.enforce_admin_fields();

drop trigger if exists updates_admin_fields on public.initiative_updates;
create trigger updates_admin_fields
  before update on public.initiative_updates
  for each row execute function public.enforce_admin_fields();

do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'organizations', 'support_requests', 'volunteer_applications',
    'initiatives', 'initiative_updates', 'impact_reports', 'contact_messages', 'audit_logs'
  ] loop
    execute format('drop trigger if exists set_updated_at_%s on public.%I', t, t);
    execute format('create trigger set_updated_at_%s before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_organizations_status on public.organizations(verification_status, district);
create index if not exists idx_requests_public on public.support_requests(status, privacy_level, category, district, created_at desc);
create index if not exists idx_requests_requester on public.support_requests(requester_id, created_at desc);
create index if not exists idx_initiatives_public on public.initiatives(status, category, district, created_at desc);
create index if not exists idx_initiatives_org on public.initiatives(organization_id);
create index if not exists idx_updates_initiative on public.initiative_updates(initiative_id, verification_status);
create index if not exists idx_reports_published on public.impact_reports(published, created_at desc);
create index if not exists idx_audit_created on public.audit_logs(created_at desc);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.support_requests enable row level security;
alter table public.volunteer_applications enable row level security;
alter table public.initiatives enable row level security;
alter table public.initiative_updates enable row level security;
alter table public.impact_reports enable row level security;
alter table public.contact_messages enable row level security;
alter table public.audit_logs enable row level security;

-- Profiles: own row or admin. Public directory uses organizations instead.
create policy profiles_select_own on public.profiles for select
  using (id = (select auth.uid()) or public.is_admin());
create policy profiles_update_own on public.profiles for update
  using (id = (select auth.uid()) or public.is_admin())
  with check (id = (select auth.uid()) or public.is_admin());

-- Organizations
create policy organizations_select_public on public.organizations for select
  using (verification_status = 'verified' or owner_id = (select auth.uid()) or public.is_admin());
create policy organizations_insert_owner on public.organizations for insert
  with check (owner_id = (select auth.uid()));
create policy organizations_update_owner on public.organizations for update
  using (owner_id = (select auth.uid()) or public.is_admin())
  with check (owner_id = (select auth.uid()) or public.is_admin());

-- Support requests: never expose private rows; public rows limited to non-sensitive fields by client DTO.
create policy requests_select on public.support_requests for select
  using (
    public.is_admin()
    or requester_id = (select auth.uid())
    or assigned_volunteer_id = (select auth.uid())
    or (privacy_level = 'public' and status in ('open', 'in_review', 'matched'))
  );
create policy requests_insert on public.support_requests for insert
  with check (requester_id = (select auth.uid()) and status = 'open');
create policy requests_update on public.support_requests for update
  using (public.is_admin() or assigned_volunteer_id = (select auth.uid()))
  with check (public.is_admin() or assigned_volunteer_id = (select auth.uid()));
create policy requests_delete on public.support_requests for delete
  using ((requester_id = (select auth.uid()) and status = 'open') or public.is_admin());

-- Volunteer applications
create policy volunteer_select on public.volunteer_applications for select
  using (user_id = (select auth.uid()) or public.is_admin());
create policy volunteer_insert on public.volunteer_applications for insert
  with check (user_id = (select auth.uid()) and status = 'pending');
create policy volunteer_update on public.volunteer_applications for update
  using (public.is_admin());

-- Initiatives
create policy initiatives_select on public.initiatives for select
  using (
    status in ('approved', 'completed')
    or public.is_admin()
    or exists (
      select 1 from public.organizations o
      where o.id = organization_id and o.owner_id = (select auth.uid())
    )
  );
create policy initiatives_insert on public.initiatives for insert
  with check (
    public.is_admin()
    or exists (
      select 1 from public.organizations o
      where o.id = organization_id and o.owner_id = (select auth.uid())
    )
  );
create policy initiatives_update on public.initiatives for update
  using (
    public.is_admin()
    or exists (
      select 1 from public.organizations o
      where o.id = organization_id and o.owner_id = (select auth.uid())
    )
  )
  with check (
    public.is_admin()
    or exists (
      select 1 from public.organizations o
      where o.id = organization_id and o.owner_id = (select auth.uid())
    )
  );

-- Initiative progress reports
create policy updates_select on public.initiative_updates for select
  using (
    (verification_status = 'verified' and exists (
      select 1 from public.initiatives i where i.id = initiative_id and i.status in ('approved', 'completed')
    ))
    or public.is_admin()
    or reported_by = (select auth.uid())
  );
create policy updates_insert on public.initiative_updates for insert
  with check (
    reported_by = (select auth.uid())
    and exists (
      select 1 from public.initiatives i
      join public.organizations o on o.id = i.organization_id
      where i.id = initiative_id and o.owner_id = (select auth.uid())
    )
  );

-- Impact reports
create policy reports_select on public.impact_reports for select
  using (published or public.is_admin());
create policy reports_insert on public.impact_reports for insert with check (public.is_admin());
create policy reports_update on public.impact_reports for update using (public.is_admin());
create policy reports_delete on public.impact_reports for delete using (public.is_admin());

-- Contact messages
create policy contact_insert on public.contact_messages for insert with check (true);
create policy contact_select_admin on public.contact_messages for select using (public.is_admin());
create policy contact_update_admin on public.contact_messages for update using (public.is_admin());

-- Audit logs
create policy audit_select_admin on public.audit_logs for select using (public.is_admin());
create policy audit_insert_admin on public.audit_logs for insert with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Storage policies (avatars & organization logos)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 2097152, array['image/png', 'image/jpeg', 'image/webp']),
  ('organization-logos', 'organization-logos', true, 2097152, array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'])
on conflict (id) do nothing;

create policy avatars_public_read on storage.objects for select
  using (bucket_id = 'avatars');
create policy avatars_owner_write on storage.objects for insert
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy avatars_owner_update on storage.objects for update
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy avatars_owner_delete on storage.objects for delete
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy logos_public_read on storage.objects for select
  using (bucket_id = 'organization-logos');
create policy logos_owner_write on storage.objects for insert
  with check (bucket_id = 'organization-logos' and (storage.foldername(name))[1] = (select auth.uid())::text);
