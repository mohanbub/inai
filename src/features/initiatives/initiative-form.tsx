"use client";

import { useActionForm } from "@/hooks/use-action-form";
import { createInitiativeAction } from "./actions";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/submit-button";
import { INITIATIVE_CATEGORIES } from "@/types/domain";
import type { Dictionary } from "@/i18n/types";

export function InitiativeForm({ t, district }: { t: Dictionary; district: string }) {
  const { formAction, feedback } = useActionForm(createInitiativeAction);
  return (
    <form action={formAction} className="space-y-5">
      {feedback}
      <Field label={t.initiatives.titleField}>
        <Input name="title" required minLength={5} maxLength={180} />
      </Field>
      <Field label={t.initiatives.summary}>
        <Textarea name="summary" required minLength={20} maxLength={500} rows={3} />
      </Field>
      <Field label={t.initiatives.description}>
        <Textarea name="description" required minLength={30} maxLength={8000} rows={7} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.common.category}>
          <Select name="category" defaultValue="community">
            {INITIATIVE_CATEGORIES.map((c) => <option key={c} value={c}>{t.categories[c]}</option>)}
          </Select>
        </Field>
        <Field label={t.common.district}>
          <Input name="district" defaultValue={district} required />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.initiatives.targetBeneficiaries}>
          <Input name="target_beneficiaries" type="number" min={0} defaultValue={0} required />
        </Field>
        <Field label={t.initiatives.locationDetail} hint={t.common.optional}>
          <Input name="location_detail" maxLength={300} />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.initiatives.startDate} hint={t.common.optional}>
          <Input name="start_date" type="date" />
        </Field>
        <Field label={t.initiatives.endDate} hint={t.common.optional}>
          <Input name="end_date" type="date" />
        </Field>
      </div>
      <input type="hidden" name="submit" value="true" />
      <SubmitButton size="lg">{t.initiatives.submitForReview}</SubmitButton>
    </form>
  );
}
