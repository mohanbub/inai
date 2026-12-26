"use client";

import { useState } from "react";
import { useActionForm } from "@/hooks/use-action-form";
import { submitVolunteerAction } from "./actions";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/submit-button";
import { AVAILABILITY_TYPES } from "@/types/domain";
import type { Dictionary } from "@/i18n/types";

const AREAS = ["education", "community", "emergency", "accessibility", "basic_needs"] as const;

export function VolunteerForm({ t, user }: { t: Dictionary; user: { full_name: string; email: string; district: string } }) {
  const { formAction, feedback } = useActionForm(submitVolunteerAction);
  const [selectedAreas, setSelectedAreas] = useState<string[]>(["education"]);
  const toggle = (area: string) =>
    setSelectedAreas((prev) => (prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]));
  return (
    <form action={formAction} className="space-y-5">
      {feedback}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.auth.fullName}>
          <Input name="full_name" defaultValue={user.full_name} required />
        </Field>
        <Field label={t.auth.email}>
          <Input name="email" type="email" defaultValue={user.email} required />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.auth.phone}>
          <Input name="phone" type="tel" required minLength={6} maxLength={30} />
        </Field>
        <Field label={t.common.district}>
          <Input name="district" defaultValue={user.district} required />
        </Field>
      </div>
      <Field label={t.volunteer.areas}>
        <div className="grid gap-2 sm:grid-cols-2">
          {AREAS.map((area) => (
            <label key={area} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm">
              <input
                type="checkbox"
                checked={selectedAreas.includes(area)}
                onChange={() => toggle(area)}
                className="accent-teal-600"
              />
              {t.categories[area]}
            </label>
          ))}
        </div>
        <input type="hidden" name="areas_of_interest" value={selectedAreas.join(",")} />
      </Field>
      <Field label={t.volunteer.availability}>
        <Select name="availability" defaultValue="flexible">
          {AVAILABILITY_TYPES.map((a) => <option key={a} value={a}>{a}</option>)}
        </Select>
      </Field>
      <Field label={t.volunteer.skills} hint={t.common.optional}>
        <Input name="skills" maxLength={1000} />
      </Field>
      <Field label={t.volunteer.motivation}>
        <Textarea name="motivation" required minLength={20} maxLength={2000} rows={5} />
      </Field>
      <SubmitButton size="lg">{t.volunteer.submit}</SubmitButton>
    </form>
  );
}
