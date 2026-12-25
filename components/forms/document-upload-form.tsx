"use client";

import { useActionState } from "react";
import { Upload } from "lucide-react";
import { FormAlert } from "@/components/annai/form-alert";
import { SubmitButton } from "@/components/annai/submit-button";
import { useI18n } from "@/components/i18n-provider";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { ActionState } from "@/lib/forms";

export function DocumentUploadForm({
  action,
  hidden,
  inputId,
  buttonLabel,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  hidden: Record<string, string>;
  inputId: string;
  buttonLabel: string;
}) {
  const { t } = useI18n();
  const [state, formAction] = useActionState(action, null);
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      <FormAlert state={state} />
      {Object.entries(hidden).map(([key, value]) => (
        <input key={key} type="hidden" name={key} value={value} />
      ))}
      <Field>
        <FieldLabel htmlFor={inputId}>
          {t("org.documents.title")}{" "}
          <span className="text-muted-foreground">({t("common.optional")})</span>
        </FieldLabel>
        <Input
          id={inputId}
          name="document"
          type="file"
          required
          accept="application/pdf,image/png,image/jpeg,image/webp"
          className="h-auto py-1.5"
          aria-invalid={Boolean(errors.document)}
        />
        <FieldDescription>{t("org.documents.hint")}</FieldDescription>
        <FieldError>{errors.document}</FieldError>
      </Field>
      <SubmitButton variant="outline" className="h-9" pendingText={t("common.submitting")}>
        <Upload aria-hidden="true" />
        {buttonLabel}
      </SubmitButton>
    </form>
  );
}
