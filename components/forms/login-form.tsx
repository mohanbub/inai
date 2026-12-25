"use client";

import { useActionState } from "react";
import { signInAction } from "@/app/actions/auth";
import { FormAlert } from "@/components/annai/form-alert";
import { SubmitButton } from "@/components/annai/submit-button";
import { useI18n } from "@/components/i18n-provider";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function LoginForm({ next }: { next?: string }) {
  const { t } = useI18n();
  const [state, action] = useActionState(signInAction, null);
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormAlert state={state} />
      {next ? <input type="hidden" name="next" value={next} /> : null}

      <Field>
        <FieldLabel htmlFor="login-email">{t("auth.email")}</FieldLabel>
        <Input
          id="login-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
        />
        <FieldError>{errors.email}</FieldError>
      </Field>

      <Field>
        <FieldLabel htmlFor="login-password">{t("auth.password")}</FieldLabel>
        <Input
          id="login-password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          aria-invalid={Boolean(errors.password)}
        />
        <FieldError>{errors.password}</FieldError>
      </Field>

      <SubmitButton className="h-10 w-full justify-center" pendingText={t("common.submitting")}>
        {t("auth.login.submit")}
      </SubmitButton>
    </form>
  );
}
