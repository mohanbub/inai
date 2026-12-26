"use client";

import { useActionForm } from "@/hooks/use-action-form";
import { updateProfileAction } from "./actions";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/submit-button";
import type { Dictionary } from "@/i18n/types";
import type { Profile } from "@/types/domain";

export function ProfileForm({ t, profile }: { t: Dictionary; profile: Profile }) {
  const { formAction, feedback } = useActionForm(updateProfileAction);
  return (
    <form action={formAction} className="space-y-5">
      {feedback}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.auth.fullName}>
          <Input name="full_name" defaultValue={profile.full_name} required minLength={2} />
        </Field>
        <Field label={t.dashboard.phone} hint={t.common.optional}>
          <Input name="phone" defaultValue={profile.phone ?? ""} maxLength={30} />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.common.district}>
          <Input name="district" defaultValue={profile.district} required />
        </Field>
        <Field label={t.common.language}>
          <Select name="language" defaultValue={profile.language}>
            <option value="en">English</option>
            <option value="ta">தமிழ்</option>
          </Select>
        </Field>
      </div>
      <Field label={t.dashboard.skills} hint={t.common.optional}>
        <Input name="skills" defaultValue={profile.skills.join(", ")} />
      </Field>
      <Field label={t.dashboard.bio} hint={t.common.optional}>
        <Textarea name="bio" defaultValue={profile.bio ?? ""} maxLength={1000} rows={4} />
      </Field>
      <SubmitButton>{t.common.save}</SubmitButton>
    </form>
  );
}
