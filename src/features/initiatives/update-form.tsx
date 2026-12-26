"use client";

import { useActionForm } from "@/hooks/use-action-form";
import { createUpdateAction } from "./actions";
import { Field, Input, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/submit-button";
import type { Dictionary } from "@/i18n/types";

export function UpdateForm({
  t,
  initiativeId,
}: {
  t: Dictionary;
  initiativeId: string;
}) {
  const { formAction, feedback } = useActionForm(createUpdateAction);
  return (
    <form action={formAction} className="space-y-4">
      {feedback}
      <input type="hidden" name="initiative_id" value={initiativeId} />
      <Field label={t.initiatives.titleField}>
        <Input name="title" required minLength={5} maxLength={160} />
      </Field>
      <Field label={t.initiatives.description}>
        <Textarea name="body" required minLength={20} maxLength={4000} rows={4} />
      </Field>
      <Field label="Progress %">
        <Input name="progress_percent" type="number" min={0} max={100} defaultValue={0} required />
      </Field>
      <SubmitButton variant="primary">{t.initiatives.addUpdate}</SubmitButton>
    </form>
  );
}
