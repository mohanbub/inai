"use client";

import { useActionForm } from "@/hooks/use-action-form";
import { contactAction } from "./actions";
import { Field, Input, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/submit-button";
import type { Dictionary } from "@/i18n/types";

export function ContactForm({ t }: { t: Dictionary }) {
  const { formAction, feedback } = useActionForm(contactAction);
  return (
    <form action={formAction} className="space-y-5">
      {feedback}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.contact.name}>
          <Input name="name" required minLength={2} maxLength={120} autoComplete="name" />
        </Field>
        <Field label={t.contact.email}>
          <Input name="email" type="email" required autoComplete="email" />
        </Field>
      </div>
      <Field label={t.contact.subject}>
        <Input name="subject" required minLength={3} maxLength={160} />
      </Field>
      <Field label={t.contact.message}>
        <Textarea name="message" required minLength={10} maxLength={4000} rows={6} />
      </Field>
      <SubmitButton size="lg">{t.contact.send}</SubmitButton>
    </form>
  );
}
