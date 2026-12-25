"use client";

import { useActionState } from "react";
import { submitContactMessage } from "@/app/actions/contact";
import { FormAlert } from "@/components/annai/form-alert";
import { SubmitButton } from "@/components/annai/submit-button";
import { useI18n } from "@/components/i18n-provider";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function ContactForm() {
  const { t } = useI18n();
  const [state, action] = useActionState(submitContactMessage, null);
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormAlert state={state} />

      <div className="grid gap-5 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="contact-name">{t("contact.form.name")}</FieldLabel>
          <Input
            id="contact-name"
            name="name"
            required
            autoComplete="name"
            aria-invalid={Boolean(errors.name)}
          />
          <FieldError>{errors.name}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="contact-email">{t("contact.form.email")}</FieldLabel>
          <Input
            id="contact-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
          />
          <FieldError>{errors.email}</FieldError>
        </Field>
      </div>

      <Field>
        <FieldLabel htmlFor="contact-subject">{t("contact.form.subject")}</FieldLabel>
        <Input
          id="contact-subject"
          name="subject"
          required
          aria-invalid={Boolean(errors.subject)}
        />
        <FieldError>{errors.subject}</FieldError>
      </Field>

      <Field>
        <FieldLabel htmlFor="contact-message">{t("contact.form.message")}</FieldLabel>
        <Textarea
          id="contact-message"
          name="message"
          required
          rows={6}
          aria-invalid={Boolean(errors.message)}
        />
        <FieldError>{errors.message}</FieldError>
      </Field>

      <SubmitButton className="h-10 px-5" pendingText={t("common.submitting")}>
        {t("contact.form.submit")}
      </SubmitButton>
    </form>
  );
}
