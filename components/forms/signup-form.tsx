"use client";

import { useActionState } from "react";
import { signUpAction } from "@/app/actions/auth";
import { FormAlert } from "@/components/annai/form-alert";
import { SubmitButton } from "@/components/annai/submit-button";
import { useI18n } from "@/components/i18n-provider";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function SignupForm() {
  const { t } = useI18n();
  const [state, action] = useActionState(signUpAction, null);
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormAlert state={state} />

      <Field>
        <FieldLabel htmlFor="signup-name">{t("auth.signup.name")}</FieldLabel>
        <Input
          id="signup-name"
          name="full_name"
          required
          autoComplete="name"
          aria-invalid={Boolean(errors.full_name)}
        />
        <FieldError>{errors.full_name}</FieldError>
      </Field>

      <Field>
        <FieldLabel htmlFor="signup-email">{t("auth.email")}</FieldLabel>
        <Input
          id="signup-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
        />
        <FieldError>{errors.email}</FieldError>
      </Field>

      <Field>
        <FieldLabel htmlFor="signup-password">{t("auth.password")}</FieldLabel>
        <Input
          id="signup-password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          aria-invalid={Boolean(errors.password)}
        />
        <FieldDescription>{t("auth.signup.passwordHint")}</FieldDescription>
        <FieldError>{errors.password}</FieldError>
      </Field>

      <SubmitButton className="h-10 w-full justify-center" pendingText={t("common.submitting")}>
        {t("auth.signup.submit")}
      </SubmitButton>
    </form>
  );
}
