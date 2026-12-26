"use client";

import { useActionForm } from "@/hooks/use-action-form";
import { changeRoleAction, createReportAction, setReportPublishedAction } from "./actions";
import { setOrganizationVerificationAction } from "@/features/organizations/actions";
import { setInitiativeStatusAction, setUpdateVerificationAction } from "@/features/initiatives/actions";
import { updateRequestStatusAction } from "@/features/requests/actions";
import { setVolunteerStatusAction } from "@/features/volunteer/actions";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/submit-button";
import { Alert } from "@/components/ui/alert";
import { REQUEST_STATUSES, ROLES, VERIFICATION_STATUSES } from "@/types/domain";
import type { Dictionary } from "@/i18n/types";

function Feedback({ children }: { children: React.ReactNode }) {
  return <div className="mb-2">{children}</div>;
}

export function RequestReviewForm({
  t,
  id,
  status,
  notes,
  assignedVolunteerId,
}: {
  t: Dictionary;
  id: string;
  status: string;
  notes: string | null;
  assignedVolunteerId: string | null;
}) {
  const { formAction, feedback } = useActionForm(updateRequestStatusAction);
  return (
    <form action={formAction} className="space-y-3 rounded-xl bg-slate-50 p-4">
      <Feedback>{feedback}</Feedback>
      <input type="hidden" name="id" value={id} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t.common.status}>
          <Select name="status" defaultValue={status}>
            {REQUEST_STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
          </Select>
        </Field>
        <Field label={t.requests.assignVolunteer} hint={t.common.optional}>
          <Input name="assigned_volunteer_id" defaultValue={assignedVolunteerId ?? ""} placeholder="UUID" />
        </Field>
      </div>
      <Field label={t.requests.adminNotes} hint={t.common.optional}>
        <Textarea name="admin_notes" defaultValue={notes ?? ""} rows={2} />
      </Field>
      <SubmitButton size="sm">{t.requests.updateStatus}</SubmitButton>
    </form>
  );
}

export function OrganizationVerificationForm({
  t,
  id,
  status,
  notes,
}: {
  t: Dictionary;
  id: string;
  status: string;
  notes: string | null;
}) {
  const { formAction, feedback } = useActionForm(setOrganizationVerificationAction);
  return (
    <form action={formAction} className="space-y-3 rounded-xl bg-slate-50 p-4">
      <Feedback>{feedback}</Feedback>
      <input type="hidden" name="id" value={id} />
      <Field label={t.common.status}>
        <Select name="status" defaultValue={status}>
          {VERIFICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
      </Field>
      <Field label={t.requests.adminNotes} hint={t.common.optional}>
        <Textarea name="notes" defaultValue={notes ?? ""} rows={2} />
      </Field>
      <SubmitButton size="sm">{t.common.save}</SubmitButton>
    </form>
  );
}

export function InitiativeReviewForm({
  t,
  id,
  status,
  notes,
}: {
  t: Dictionary;
  id: string;
  status: string;
  notes: string | null;
}) {
  const { formAction, feedback } = useActionForm(setInitiativeStatusAction);
  return (
    <form action={formAction} className="space-y-3 rounded-xl bg-slate-50 p-4">
      <Feedback>{feedback}</Feedback>
      <input type="hidden" name="id" value={id} />
      <Field label={t.common.status}>
        <Select name="status" defaultValue={status}>
          <option value="pending_review">{t.initiatives.statusPending}</option>
          <option value="approved">{t.initiatives.statusApproved}</option>
          <option value="rejected">{t.initiatives.statusRejected}</option>
          <option value="completed">{t.initiatives.statusCompleted}</option>
        </Select>
      </Field>
      <Field label={t.requests.adminNotes} hint={t.common.optional}>
        <Textarea name="admin_notes" defaultValue={notes ?? ""} rows={2} />
      </Field>
      <SubmitButton size="sm">{t.initiatives.review}</SubmitButton>
    </form>
  );
}

export function VolunteerReviewForm({
  t,
  id,
  status,
}: {
  t: Dictionary;
  id: string;
  status: string;
}) {
  const { formAction, feedback } = useActionForm(setVolunteerStatusAction);
  return (
    <form action={formAction} className="flex flex-wrap items-end gap-2">
      <Feedback>{feedback}</Feedback>
      <input type="hidden" name="id" value={id} />
      <div className="w-40">
        <Field label={t.common.status}>
          <Select name="status" defaultValue={status}>
            <option value="pending">{t.volunteer.statusPending}</option>
            <option value="approved">{t.volunteer.statusApproved}</option>
            <option value="declined">{t.volunteer.statusDeclined}</option>
          </Select>
        </Field>
      </div>
      <SubmitButton size="sm">{t.common.save}</SubmitButton>
    </form>
  );
}

export function RoleChangeForm({
  t,
  userId,
  role,
}: {
  t: Dictionary;
  userId: string;
  role: string;
}) {
  const { formAction, feedback } = useActionForm(changeRoleAction);
  return (
    <form action={formAction} className="flex flex-wrap items-end gap-2">
      <Feedback>{feedback}</Feedback>
      <input type="hidden" name="user_id" value={userId} />
      <div className="w-40">
        <Field label={t.admin.roleChange}>
          <Select name="role" defaultValue={role}>
            {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </Select>
        </Field>
      </div>
      <SubmitButton size="sm">{t.common.save}</SubmitButton>
    </form>
  );
}

export function ReportForm({ t, district }: { t: Dictionary; district: string }) {
  const { formAction, feedback } = useActionForm(createReportAction);
  return (
    <form action={formAction} className="space-y-4">
      {feedback}
      <Field label={t.initiatives.titleField}>
        <Input name="title" required minLength={5} maxLength={180} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.admin.period}>
          <Input name="period_label" required placeholder="2026 Q2" />
        </Field>
        <Field label={t.common.district}>
          <Input name="district" defaultValue={district} required />
        </Field>
      </div>
      <Field label={t.admin.summary}>
        <Textarea name="summary" required minLength={20} maxLength={2000} rows={4} />
      </Field>
      <Field label={t.admin.metricsJson} hint='Example: {"Beneficiaries": 1200, "Volunteer hours": 240}'>
        <Textarea name="metrics" defaultValue='{}' rows={3} className="font-mono text-xs" />
      </Field>
      <label className="flex items-center gap-2 text-sm font-medium text-navy-900">
        <input type="checkbox" name="published" defaultChecked className="accent-teal-600" />
        {t.admin.publish}
      </label>
      <SubmitButton variant="primary">{t.admin.newReport}</SubmitButton>
    </form>
  );
}

export function PublishToggleForm({
  t,
  id,
  published,
}: {
  t: Dictionary;
  id: string;
  published: boolean;
}) {
  const { formAction, feedback } = useActionForm(setReportPublishedAction);
  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="published" value={published ? "false" : "true"} />
      <SubmitButton size="sm" variant={published ? "outline" : "primary"}>
        {published ? t.admin.unpublish : t.admin.publish}
      </SubmitButton>
      {feedback}
    </form>
  );
}

export function UpdateVerificationForm({
  t,
  id,
}: {
  t: Dictionary;
  id: string;
}) {
  const { formAction, feedback } = useActionForm(setUpdateVerificationAction);
  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value="verified" />
      <SubmitButton size="sm" variant="emerald">{t.initiatives.verifyUpdate}</SubmitButton>
      {feedback}
    </form>
  );
}

export function AdminAlert({ children }: { children: React.ReactNode }) {
  return <Alert variant="info">{children}</Alert>;
}
