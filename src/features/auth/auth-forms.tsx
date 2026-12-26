"use client";

import Link from "next/link";
import { useActionForm } from "@/hooks/use-action-form";
import { useI18n } from "@/i18n/provider";
import { loginAction, registerAction, requestResetAction } from "./actions";
import { Field, Input, Select } from "@/components/ui/field";
import { SubmitButton } from "@/components/submit-button";
import { Alert } from "@/components/ui/alert";
import type { Dictionary } from "@/i18n/types";

export function LoginForm({ t, next }: { t: Dictionary; next?: string }) {
  const { formAction, feedback } = useActionForm(loginAction);
  return (
    <form action={formAction} className="space-y-5">
      {feedback}
      {next && <input type="hidden" name="next" value={next} />}
      <Field label={t.auth.email}>
        <Input name="email" type="email" required autoComplete="email" />
      </Field>
      <Field label={t.auth.password}>
        <Input name="password" type="password" required autoComplete="current-password" />
      </Field>
      <div className="text-right">
        <Link href="/forgot-password" className="text-xs font-semibold text-teal-700 hover:underline">
          {t.auth.forgotPassword}
        </Link>
      </div>
      <SubmitButton className="w-full" size="lg">{t.auth.loginButton}</SubmitButton>
    </form>
  );
}

export function RegisterForm({
  t,
  defaultRole = "user",
  demoMode,
}: {
  t: Dictionary;
  defaultRole?: "user" | "volunteer" | "organization";
  demoMode: boolean;
}) {
  const { formAction, feedback } = useActionForm(registerAction);
  const { locale } = useI18n();
  return (
    <form action={formAction} className="space-y-5">
      {feedback}
      {demoMode && <Alert variant="info">{t.auth.demoNote}</Alert>}
      <Field label={t.auth.fullName}>
        <Input name="full_name" required minLength={2} maxLength={120} autoComplete="name" />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.auth.email}>
          <Input name="email" type="email" required autoComplete="email" />
        </Field>
        <Field label={t.auth.phone} hint={t.common.optional}>
          <Input name="phone" type="tel" maxLength={30} autoComplete="tel" />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.auth.role}>
          <Select name="role" defaultValue={defaultRole}>
            <option value="user">{t.auth.roleUser}</option>
            <option value="volunteer">{t.auth.roleVolunteer}</option>
            <option value="organization">{t.auth.roleOrganization}</option>
          </Select>
        </Field>
        <Field label={t.common.district}>
          <Input name="district" defaultValue="Tiruvannamalai" required />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.auth.password} hint={t.auth.passwordHint}>
          <Input name="password" type="password" required minLength={8} autoComplete="new-password" />
        </Field>
        <Field label={t.auth.confirmPassword}>
          <Input name="confirm_password" type="password" required minLength={8} autoComplete="new-password" />
        </Field>
      </div>
      <input type="hidden" name="language" value={locale} />
      <SubmitButton className="w-full" size="lg">{t.auth.registerButton}</SubmitButton>
    </form>
  );
}

export function ResetForm({ t }: { t: Dictionary }) {
  const { formAction, feedback } = useActionForm(requestResetAction);
  return (
    <form action={formAction} className="space-y-5">
      {feedback}
      <Field label={t.auth.email}>
        <Input name="email" type="email" required autoComplete="email" />
      </Field>
      <SubmitButton className="w-full" size="lg">{t.auth.sendReset}</SubmitButton>
    </form>
  );
}
