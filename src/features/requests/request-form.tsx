"use client";

import Link from "next/link";
import { useActionForm } from "@/hooks/use-action-form";
import { createRequestAction } from "./actions";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/submit-button";
import { REQUEST_CATEGORIES, REQUEST_URGENCIES, PRIVACY_LEVELS } from "@/types/domain";
import type { Dictionary } from "@/i18n/types";

export function RequestForm({ t, district }: { t: Dictionary; district: string }) {
  const { formAction, feedback } = useActionForm(createRequestAction);
  return (
    <form action={formAction} className="space-y-5">
      {feedback}
      <Field label={t.requests.titleField}>
        <Input name="title" required minLength={5} maxLength={160} />
      </Field>
      <Field label={t.requests.descriptionField}>
        <Textarea name="description" required minLength={20} maxLength={4000} rows={6} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.requests.categoryField}>
          <Select name="category" defaultValue="basic_needs">
            {REQUEST_CATEGORIES.map((c) => <option key={c} value={c}>{t.categories[c]}</option>)}
          </Select>
        </Field>
        <Field label={t.requests.urgencyField}>
          <Select name="urgency" defaultValue="medium">
            {REQUEST_URGENCIES.map((u) => <option key={u} value={u}>{t.urgencies[u]}</option>)}
          </Select>
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.common.district}>
          <Input name="district" defaultValue={district} required />
        </Field>
        <Field label={t.requests.neededBy} hint={t.common.optional}>
          <Input name="needed_by" type="date" />
        </Field>
      </div>
      <Field label={t.requests.locationField} hint={t.common.optional}>
        <Input name="location_detail" maxLength={300} />
      </Field>
      <Field label={t.requests.privacyField}>
        <Select name="privacy_level" defaultValue="limited">
          {PRIVACY_LEVELS.map((p) => (
            <option key={p} value={p}>
              {p === "public" ? t.requests.privacyPublic : p === "limited" ? t.requests.privacyLimited : t.requests.privacyPrivate}
            </option>
          ))}
        </Select>
      </Field>
      <div className="flex items-center justify-end gap-3 pt-2">
        <SubmitButton size="lg">{t.requests.submit}</SubmitButton>
        <Link href="/requests" className="text-sm font-medium text-slate-600 hover:underline">{t.common.cancel}</Link>
      </div>
    </form>
  );
}
