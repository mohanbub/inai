"use client";

import { useActionForm } from "@/hooks/use-action-form";
import { createOrganizationAction, updateOrganizationAction } from "./actions";
import { Field, Input, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/submit-button";
import type { Dictionary } from "@/i18n/types";
import type { Organization } from "@/types/domain";

export function OrganizationForm({
  t,
  organization,
}: {
  t: Dictionary;
  organization?: Organization | null;
}) {
  const action = organization ? updateOrganizationAction : createOrganizationAction;
  const { formAction, feedback } = useActionForm(action);
  return (
    <form action={formAction} className="space-y-5">
      {feedback}
      {organization && <input type="hidden" name="id" value={organization.id} />}
      <Field label={t.organizations.name}>
        <Input name="name" defaultValue={organization?.name} required minLength={2} maxLength={160} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.organizations.registrationNumber} hint={t.common.optional}>
          <Input name="registration_number" defaultValue={organization?.registration_number ?? ""} maxLength={80} />
        </Field>
        <Field label={t.common.district}>
          <Input name="district" defaultValue={organization?.district ?? "Tiruvannamalai"} required />
        </Field>
      </div>
      <Field label={t.organizations.description}>
        <Textarea name="description" defaultValue={organization?.description} required minLength={20} maxLength={4000} rows={6} />
      </Field>
      <Field label={t.organizations.focusAreas} hint="education, community, health">
        <Input name="focus_areas" defaultValue={organization?.focus_areas.join(", ") ?? ""} />
      </Field>
      <Field label={t.organizations.address} hint={t.common.optional}>
        <Input name="address" defaultValue={organization?.address ?? ""} maxLength={400} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.organizations.contactEmail}>
          <Input name="contact_email" type="email" defaultValue={organization?.contact_email} required />
        </Field>
        <Field label={t.organizations.contactPhone} hint={t.common.optional}>
          <Input name="contact_phone" defaultValue={organization?.contact_phone ?? ""} maxLength={30} />
        </Field>
      </div>
      <Field label={t.organizations.website} hint={t.common.optional}>
        <Input name="website" defaultValue={organization?.website ?? ""} maxLength={300} />
      </Field>
      <SubmitButton size="lg">
        {organization ? t.common.save : t.organizations.submitVerification}
      </SubmitButton>
    </form>
  );
}
