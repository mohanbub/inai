"use client";

import { useActionState } from "react";
import {
  registerOrganizationAction,
  updateOrganizationAction,
} from "@/app/actions/organization";
import { FormAlert } from "@/components/annai/form-alert";
import { SubmitButton } from "@/components/annai/submit-button";
import { useI18n } from "@/components/i18n-provider";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export type OrganizationDefaults = {
  name: string;
  registration_number: string;
  description: string;
  website: string;
  contact_email: string;
  contact_phone: string;
  city: string;
  district: string;
};

export function OrganizationForm({
  mode,
  defaults,
}: {
  mode: "register" | "edit";
  defaults: OrganizationDefaults;
}) {
  const { t } = useI18n();
  const [state, action] = useActionState(
    mode === "register" ? registerOrganizationAction : updateOrganizationAction,
    null,
  );
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormAlert state={state} />

      <div className="grid gap-5 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="org-name">{t("org.name")}</FieldLabel>
          <Input
            id="org-name"
            name="name"
            defaultValue={defaults.name}
            required
            aria-invalid={Boolean(errors.name)}
          />
          <FieldError>{errors.name}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="org-reg">
            {t("org.registration")} <span className="text-muted-foreground">({t("common.optional")})</span>
          </FieldLabel>
          <Input
            id="org-reg"
            name="registration_number"
            defaultValue={defaults.registration_number}
            aria-invalid={Boolean(errors.registration_number)}
          />
          <FieldError>{errors.registration_number}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="org-email">{t("org.email")}</FieldLabel>
          <Input
            id="org-email"
            name="contact_email"
            type="email"
            defaultValue={defaults.contact_email}
            required
            aria-invalid={Boolean(errors.contact_email)}
          />
          <FieldError>{errors.contact_email}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="org-phone">{t("org.phone")}</FieldLabel>
          <Input
            id="org-phone"
            name="contact_phone"
            type="tel"
            defaultValue={defaults.contact_phone}
            required
            aria-invalid={Boolean(errors.contact_phone)}
          />
          <FieldError>{errors.contact_phone}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="org-city">{t("org.city")}</FieldLabel>
          <Input
            id="org-city"
            name="city"
            defaultValue={defaults.city}
            required
            aria-invalid={Boolean(errors.city)}
          />
          <FieldError>{errors.city}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="org-district">{t("org.district")}</FieldLabel>
          <Input
            id="org-district"
            name="district"
            defaultValue={defaults.district}
            required
            aria-invalid={Boolean(errors.district)}
          />
          <FieldError>{errors.district}</FieldError>
        </Field>
      </div>

      <Field>
        <FieldLabel htmlFor="org-website">
          {t("org.website")} <span className="text-muted-foreground">({t("common.optional")})</span>
        </FieldLabel>
        <Input
          id="org-website"
          name="website"
          type="url"
          placeholder="https://"
          defaultValue={defaults.website}
          aria-invalid={Boolean(errors.website)}
        />
        <FieldError>{errors.website}</FieldError>
      </Field>

      <Field>
        <FieldLabel htmlFor="org-description">{t("org.description")}</FieldLabel>
        <Textarea
          id="org-description"
          name="description"
          rows={5}
          defaultValue={defaults.description}
          aria-invalid={Boolean(errors.description)}
        />
        <FieldError>{errors.description}</FieldError>
      </Field>

      <SubmitButton className="h-10 px-5" pendingText={t("common.submitting")}>
        {mode === "register" ? t("org.register.submit") : t("org.save")}
      </SubmitButton>
    </form>
  );
}
