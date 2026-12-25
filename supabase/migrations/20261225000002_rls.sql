-- ANNAI MVP — Row Level Security, grants, aggregate views

-- ---------------------------------------------------------------------------
-- Enable RLS on every table
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.organizations enable row level security;
alter table public.initiatives enable row level security;
alter table public.support_requests enable row level security;
alter table public.documents enable row level security;
alter table public.donations enable row level security;
alter table public.donation_records enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;
alter table public.saved_initiatives enable row level security;
alter table public.contact_messages enable row level security;
alter table public.platform_settings enable row level security;
alter table public.rate_limits enable row level security;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------

drop policy if exists profiles_select_own_or_admin on public.profiles;
create policy profiles_select_own_or_admin on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- categories
-- ---------------------------------------------------------------------------

drop policy if exists categories_select_all on public.categories;
create policy categories_select_all on public.categories
  for select to anon, authenticated using (true);

drop policy if exists categories_admin_write on public.categories;
create policy categories_admin_write on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- organizations
-- ---------------------------------------------------------------------------

drop policy if exists organizations_select on public.organizations;
create policy organizations_select on public.organizations
  for select to anon, authenticated
  using (status = 'verified' or owner_id = auth.uid() or public.is_admin());

drop policy if exists organizations_insert_admin on public.organizations;
create policy organizations_insert_admin on public.organizations
  for insert to authenticated with check (public.is_admin());

drop policy if exists organizations_update_owner_or_admin on public.organizations;
create policy organizations_update_owner_or_admin on public.organizations
  for update to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

drop policy if exists organizations_delete_admin on public.organizations;
create policy organizations_delete_admin on public.organizations
  for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- initiatives
-- ---------------------------------------------------------------------------

drop policy if exists initiatives_select on public.initiatives;
create policy initiatives_select on public.initiatives
  for select to anon, authenticated
  using (status in ('published', 'completed') or created_by = auth.uid() or public.is_admin());

drop policy if exists initiatives_insert on public.initiatives;
create policy initiatives_insert on public.initiatives
  for insert to authenticated
  with check (
    public.is_admin()
    or (created_by = auth.uid() and organization_id = public.current_org_id() and status = 'pending')
  );

drop policy if exists initiatives_update on public.initiatives;
create policy initiatives_update on public.initiatives
  for update to authenticated
  using (public.is_admin() or created_by = auth.uid())
  with check (public.is_admin() or created_by = auth.uid());

drop policy if exists initiatives_delete on public.initiatives;
create policy initiatives_delete on public.initiatives
  for delete to authenticated
  using (public.is_admin() or (created_by = auth.uid() and status in ('pending', 'rejected')));

-- ---------------------------------------------------------------------------
-- support_requests
-- ---------------------------------------------------------------------------

drop policy if exists support_requests_select on public.support_requests;
create policy support_requests_select on public.support_requests
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists support_requests_insert_own on public.support_requests;
create policy support_requests_insert_own on public.support_requests
  for insert to authenticated
  with check (user_id = auth.uid() and consent = true);

drop policy if exists support_requests_update_admin on public.support_requests;
create policy support_requests_update_admin on public.support_requests
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists support_requests_delete_admin on public.support_requests;
create policy support_requests_delete_admin on public.support_requests
  for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- documents
-- ---------------------------------------------------------------------------

drop policy if exists documents_select on public.documents;
create policy documents_select on public.documents
  for select to authenticated
  using (
    owner_id = auth.uid()
    or public.is_admin()
    or (support_request_id is not null and public.owns_support_request(support_request_id))
    or (initiative_id is not null and public.owns_initiative(initiative_id))
    or (organization_id is not null and public.owns_organization(organization_id))
  );

drop policy if exists documents_insert_own on public.documents;
create policy documents_insert_own on public.documents
  for insert to authenticated
  with check (
    owner_id = auth.uid()
    and storage_path like (auth.uid()::text || '/%')
    and (
      (support_request_id is not null and public.owns_support_request(support_request_id))
      or (initiative_id is not null and public.owns_initiative(initiative_id))
      or (organization_id is not null and public.owns_organization(organization_id))
    )
  );

drop policy if exists documents_delete on public.documents;
create policy documents_delete on public.documents
  for delete to authenticated
  using (owner_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- donations and donation_records (read-only for clients; writes are RPC-only)
-- ---------------------------------------------------------------------------

drop policy if exists donations_select on public.donations;
create policy donations_select on public.donations
  for select to authenticated
  using (
    donor_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1
      from public.initiatives i
      join public.organizations o on o.id = i.organization_id
      where i.id = donations.initiative_id
        and o.owner_id = auth.uid()
        and o.status = 'verified'
    )
  );

drop policy if exists donation_records_select on public.donation_records;
create policy donation_records_select on public.donation_records
  for select to authenticated
  using (public.is_admin() or public.can_view_donation(donation_id));

-- ---------------------------------------------------------------------------
-- reports
-- ---------------------------------------------------------------------------

drop policy if exists reports_select on public.reports;
create policy reports_select on public.reports
  for select to anon, authenticated
  using (status = 'published' or public.is_admin());

drop policy if exists reports_admin_write on public.reports;
create policy reports_admin_write on public.reports
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- notifications
-- ---------------------------------------------------------------------------

drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own on public.notifications
  for select to authenticated using (user_id = auth.uid());

drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own on public.notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists notifications_delete_own on public.notifications;
create policy notifications_delete_own on public.notifications
  for delete to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- audit_logs (admin read only, writes happen through security definer triggers)
-- ---------------------------------------------------------------------------

drop policy if exists audit_logs_select_admin on public.audit_logs;
create policy audit_logs_select_admin on public.audit_logs
  for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- saved_initiatives
-- ---------------------------------------------------------------------------

drop policy if exists saved_initiatives_select_own on public.saved_initiatives;
create policy saved_initiatives_select_own on public.saved_initiatives
  for select to authenticated using (user_id = auth.uid());

drop policy if exists saved_initiatives_insert_own on public.saved_initiatives;
create policy saved_initiatives_insert_own on public.saved_initiatives
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.initiatives i
      where i.id = initiative_id and i.status in ('published', 'completed')
    )
  );

drop policy if exists saved_initiatives_delete_own on public.saved_initiatives;
create policy saved_initiatives_delete_own on public.saved_initiatives
  for delete to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- contact_messages (visitors submit through RPC; only admins can read)
-- ---------------------------------------------------------------------------

drop policy if exists contact_messages_select_admin on public.contact_messages;
create policy contact_messages_select_admin on public.contact_messages
  for select to authenticated using (public.is_admin());

drop policy if exists contact_messages_update_admin on public.contact_messages;
create policy contact_messages_update_admin on public.contact_messages
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- platform_settings
-- ---------------------------------------------------------------------------

drop policy if exists platform_settings_select_all on public.platform_settings;
create policy platform_settings_select_all on public.platform_settings
  for select to anon, authenticated using (true);

drop policy if exists platform_settings_admin_write on public.platform_settings;
create policy platform_settings_admin_write on public.platform_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Aggregate views (no PII)
-- ---------------------------------------------------------------------------

create or replace view public.initiative_funding
with (security_invoker = false) as
select
  i.id as initiative_id,
  coalesce(sum(case when d.status = 'verified' and d.is_demo = i.is_demo then d.amount else 0 end), 0)::numeric(12, 2) as verified_amount,
  count(distinct d.id) filter (where d.status = 'verified' and d.is_demo = i.is_demo) as verified_donations,
  count(d.id) filter (where d.status = 'pledged') as open_pledges
from public.initiatives i
left join public.donations d on d.initiative_id = i.id
group by i.id;

-- ---------------------------------------------------------------------------
-- Table grants
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select on public.categories, public.initiatives, public.reports, public.platform_settings, public.initiative_funding to anon, authenticated;
grant select on public.organizations to anon, authenticated;

grant select on public.profiles to authenticated;
grant update (full_name, phone, city, locale) on public.profiles to authenticated;

grant update (name, registration_number, description, website, contact_email, contact_phone, city, district, logo_url) on public.organizations to authenticated;

grant insert, update, delete on public.categories to authenticated;
grant insert, update, delete on public.initiatives to authenticated;

grant select, delete on public.support_requests to authenticated;
grant insert (user_id, requester_name, contact_phone, contact_email, location_city, location_district, category_id, title, description, amount_requested, consent) on public.support_requests to authenticated;
grant update (status, review_notes, reviewed_by, reviewed_at) on public.support_requests to authenticated;

grant select, delete on public.documents to authenticated;
grant insert (owner_id, support_request_id, initiative_id, organization_id, storage_path, file_name, mime_type, file_size, kind) on public.documents to authenticated;

grant select on public.donations, public.donation_records to authenticated;

grant insert, update, delete on public.reports to authenticated;

grant select, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

grant select on public.audit_logs to authenticated;

grant select, insert, delete on public.saved_initiatives to authenticated;

grant select on public.contact_messages to authenticated;
grant update (status) on public.contact_messages to authenticated;

grant select on public.platform_settings to authenticated;
grant insert, update, delete on public.platform_settings to authenticated;

-- no direct privileges on rate_limits for anon/authenticated: the security
-- definer function check_rate_limit is the only access path.

grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

-- ---------------------------------------------------------------------------
-- Function grants
-- ---------------------------------------------------------------------------

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

revoke all on function public.current_org_id() from public;
grant execute on function public.current_org_id() to authenticated;

revoke all on function public.owns_initiative(uuid) from public;
grant execute on function public.owns_initiative(uuid) to authenticated;

revoke all on function public.owns_support_request(uuid) from public;
grant execute on function public.owns_support_request(uuid) to authenticated;

revoke all on function public.owns_organization(uuid) from public;
grant execute on function public.owns_organization(uuid) to authenticated;

revoke all on function public.can_view_donation(uuid) from public;
grant execute on function public.can_view_donation(uuid) to authenticated;

revoke all on function public.check_rate_limit(text, text, int, int) from public;
grant execute on function public.check_rate_limit(text, text, int, int) to anon, authenticated;

revoke all on function public.notify_user(uuid, text, text, text, text, text, text) from public;
revoke all on function public.log_audit(text, text, text, jsonb) from public;

revoke all on function public.register_organization(text, text, text, text, text, text, text, text) from public;
grant execute on function public.register_organization(text, text, text, text, text, text, text, text) to authenticated;

revoke all on function public.create_donation_pledge(uuid, numeric, text, text, text, boolean) from public;
grant execute on function public.create_donation_pledge(uuid, numeric, text, text, text, boolean) to authenticated;

revoke all on function public.record_verified_donation(uuid, text, text, numeric, text) from public, anon, authenticated;
grant execute on function public.record_verified_donation(uuid, text, text, numeric, text) to service_role;

revoke all on function public.admin_verify_donation(uuid, text, text, text) from public;
grant execute on function public.admin_verify_donation(uuid, text, text, text) to authenticated;

revoke all on function public.admin_set_user_role(uuid, text) from public;
grant execute on function public.admin_set_user_role(uuid, text) to authenticated;

revoke all on function public.submit_contact_message(text, text, text, text, text) from public;
grant execute on function public.submit_contact_message(text, text, text, text, text) to anon, authenticated;
