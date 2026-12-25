"use client";

import { useActionState } from "react";
import { submitSupportRequest } from "@/app/actions/support";
import { FormAlert } from "@/components/annai/form-alert";
import { SubmitButton } from "@/components/annai/submit-button";
import { useI18n } from "@/components/i18n-provider";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export type CategoryOption = { id: string; label: string };

const selectClass =
  "flex h-9 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-base shadow-xs transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm aria-invalid:border-destructive";

export function SupportRequestForm({
  categories,
  defaults,
}: {
  categories: CategoryOption[];
  defaults: { name: string; email: string; city: string };
}) {
  const { t } = useI18n();
  const [state, action] = useActionState(submitSupportRequest, null);
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-8" noValidate>
      <FormAlert state={state} />

      <FieldSet className="gap-5">
        <FieldLegend>{t("request.section.person")}</FieldLegend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="req-name">{t("request.name")}</FieldLabel>
            <Input
              id="req-name"
              name="requester_name"
              defaultValue={defaults.name}
              required
              autoComplete="name"
              aria-invalid={Boolean(errors.requester_name)}
            />
            <FieldError>{errors.requester_name}</FieldError>
          </Field>
          <Field>
            <FieldLabel htmlFor="req-phone">{t("request.phone")}</FieldLabel>
            <Input
              id="req-phone"
              name="contact_phone"
              type="tel"
              required
              autoComplete="tel"
              aria-invalid={Boolean(errors.contact_phone)}
            />
            <FieldError>{errors.contact_phone}</FieldError>
          </Field>
          <Field>
            <FieldLabel htmlFor="req-email">{t("request.email")}</FieldLabel>
            <Input
              id="req-email"
              name="contact_email"
              type="email"
              defaultValue={defaults.email}
              required
              autoComplete="email"
              aria-invalid={Boolean(errors.contact_email)}
            />
            <FieldError>{errors.contact_email}</FieldError>
          </Field>
          <Field>
            <FieldLabel htmlFor="req-city">{t("request.city")}</FieldLabel>
            <Input
              id="req-city"
              name="location_city"
              defaultValue={defaults.city}
              required
              aria-invalid={Boolean(errors.location_city)}
            />
            <FieldError>{errors.location_city}</FieldError>
          </Field>
          <Field>
            <FieldLabel htmlFor="req-district">{t("request.district")}</FieldLabel>
            <Input
              id="req-district"
              name="location_district"
              defaultValue="Tiruvannamalai"
              required
              aria-invalid={Boolean(errors.location_district)}
            />
            <FieldError>{errors.location_district}</FieldError>
          </Field>
        </div>
      </FieldSet>

      <FieldSet className="gap-5">
        <FieldLegend>{t("request.section.need")}</FieldLegend>
        <Field>
          <FieldLabel htmlFor="req-category">{t("request.category")}</FieldLabel>
          <select
            id="req-category"
            name="category_id"
            required
            defaultValue=""
            aria-invalid={Boolean(errors.category_id)}
            className={selectClass}
          >
            <option value="" disabled>
              {t("request.selectCategory")}
            </option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
          <FieldError>{errors.category_id}</FieldError>
        </Field>

        <Field>
          <FieldLabel htmlFor="req-title">{t("request.title.field")}</FieldLabel>
          <Input id="req-title" name="title" required aria-invalid={Boolean(errors.title)} />
          <FieldError>{errors.title}</FieldError>
        </Field>

        <Field>
          <FieldLabel htmlFor="req-description">{t("request.description")}</FieldLabel>
          <Textarea
            id="req-description"
            name="description"
            required
            rows={6}
            aria-invalid={Boolean(errors.description)}
          />
          <FieldDescription>{t("request.descriptionHint")}</FieldDescription>
          <FieldError>{errors.description}</FieldError>
        </Field>

        <Field>
          <FieldLabel htmlFor="req-amount">{t("request.amount")}</FieldLabel>
          <Input
            id="req-amount"
            name="amount_requested"
            type="number"
            min="1"
            step="1"
            inputMode="numeric"
            aria-invalid={Boolean(errors.amount_requested)}
          />
          <FieldDescription>{t("request.amountHint")}</FieldDescription>
          <FieldError>{errors.amount_requested}</FieldError>
        </Field>
      </FieldSet>

      <FieldSet className="gap-5">
        <FieldLegend>{t("request.section.documents")}</FieldLegend>
        <Field>
          <FieldLabel htmlFor="req-document">{t("request.document")}</FieldLabel>
          <Input
            id="req-document"
            name="document"
            type="file"
            accept="application/pdf,image/png,image/jpeg,image/webp"
            aria-invalid={Boolean(errors.document)}
            className="h-auto py-1.5"
          />
          <FieldDescription>{t("request.documentHint")}</FieldDescription>
          <FieldError>{errors.document}</FieldError>
        </Field>
      </FieldSet>

      <FieldSet className="gap-3">
        <FieldLegend>{t("request.section.consent")}</FieldLegend>
        <Field orientation="horizontal" className="items-start gap-3">
          <Checkbox id="req-consent" name="consent" value="on" required aria-invalid={Boolean(errors.consent)} />
          <div className="space-y-1">
            <FieldLabel htmlFor="req-consent" className="font-normal leading-relaxed">
              {t("request.consentLabel")}
            </FieldLabel>
            <FieldError>{errors.consent}</FieldError>
          </div>
        </Field>
      </FieldSet>

      <SubmitButton className="h-10 px-5" pendingText={t("common.submitting")}>
        {t("request.submit")}
      </SubmitButton>
    </form>
  );
}
