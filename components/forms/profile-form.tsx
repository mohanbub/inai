"use client";

import { useActionState } from "react";
import { updateProfileAction } from "@/app/actions/profile";
import { FormAlert } from "@/components/annai/form-alert";
import { SubmitButton } from "@/components/annai/submit-button";
import { useI18n } from "@/components/i18n-provider";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function ProfileForm({
  defaults,
}: {
  defaults: { full_name: string; phone: string; city: string };
}) {
  const { t } = useI18n();
  const [state, action] = useActionState(updateProfileAction, null);
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormAlert state={state} />

      <Field>
        <FieldLabel htmlFor="profile-name">{t("profile.name")}</FieldLabel>
        <Input
          id="profile-name"
          name="full_name"
          defaultValue={defaults.full_name}
          required
          autoComplete="name"
          aria-invalid={Boolean(errors.full_name)}
        />
        <FieldError>{errors.full_name}</FieldError>
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="profile-phone">{t("profile.phone")}</FieldLabel>
          <Input
            id="profile-phone"
            name="phone"
            type="tel"
            defaultValue={defaults.phone}
            autoComplete="tel"
            aria-invalid={Boolean(errors.phone)}
          />
          <FieldError>{errors.phone}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="profile-city">{t("profile.city")}</FieldLabel>
          <Input
            id="profile-city"
            name="city"
            defaultValue={defaults.city}
            aria-invalid={Boolean(errors.city)}
          />
          <FieldError>{errors.city}</FieldError>
        </Field>
      </div>

      <SubmitButton className="h-10 px-5" pendingText={t("common.saving")}>
        {t("common.save")}
      </SubmitButton>
    </form>
  );
}
