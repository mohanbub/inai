"use client";

import { useActionState } from "react";
import { createReportAction } from "@/app/actions/admin";
import { FormAlert } from "@/components/annai/form-alert";
import { SubmitButton } from "@/components/annai/submit-button";
import { useI18n } from "@/components/i18n-provider";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const selectClass =
  "flex h-9 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive";

export function ReportForm({
  initiatives,
}: {
  initiatives: { id: string; label: string }[];
}) {
  const { t } = useI18n();
  const [state, action] = useActionState(createReportAction, null);
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormAlert state={state} />

      <div className="grid gap-5 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="report-title-en">{t("admin.reports.titleEn")}</FieldLabel>
          <Input id="report-title-en" name="title_en" required aria-invalid={Boolean(errors.title_en)} />
          <FieldError>{errors.title_en}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="report-title-ta">{t("admin.reports.titleTa")}</FieldLabel>
          <Input id="report-title-ta" name="title_ta" lang="ta" aria-invalid={Boolean(errors.title_ta)} />
          <FieldError>{errors.title_ta}</FieldError>
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="report-summary-en">{t("admin.reports.summaryEn")}</FieldLabel>
          <Textarea
            id="report-summary-en"
            name="summary_en"
            rows={3}
            required
            aria-invalid={Boolean(errors.summary_en)}
          />
          <FieldError>{errors.summary_en}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="report-summary-ta">{t("admin.reports.summaryTa")}</FieldLabel>
          <Textarea
            id="report-summary-ta"
            name="summary_ta"
            rows={3}
            lang="ta"
            aria-invalid={Boolean(errors.summary_ta)}
          />
          <FieldError>{errors.summary_ta}</FieldError>
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="report-content-en">{t("admin.reports.contentEn")}</FieldLabel>
          <Textarea
            id="report-content-en"
            name="content_en"
            rows={5}
            aria-invalid={Boolean(errors.content_en)}
          />
          <FieldError>{errors.content_en}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="report-content-ta">{t("admin.reports.contentTa")}</FieldLabel>
          <Textarea
            id="report-content-ta"
            name="content_ta"
            rows={5}
            lang="ta"
            aria-invalid={Boolean(errors.content_ta)}
          />
          <FieldError>{errors.content_ta}</FieldError>
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <Field>
          <FieldLabel htmlFor="report-type">{t("admin.reports.type")}</FieldLabel>
          <select id="report-type" name="report_type" defaultValue="transparency" className={selectClass}>
            <option value="transparency">{t("transparency.reports.type.transparency")}</option>
            <option value="utilization">{t("transparency.reports.type.utilization")}</option>
            <option value="annual">{t("transparency.reports.type.annual")}</option>
          </select>
          <FieldError>{errors.report_type}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="report-initiative">{t("admin.reports.initiative")}</FieldLabel>
          <select id="report-initiative" name="initiative_id" defaultValue="" className={selectClass}>
            <option value="">{t("admin.reports.none")}</option>
            {initiatives.map((initiative) => (
              <option key={initiative.id} value={initiative.id}>
                {initiative.label}
              </option>
            ))}
          </select>
          <FieldError>{errors.initiative_id}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="report-period-start">{t("admin.reports.periodStart")}</FieldLabel>
          <Input id="report-period-start" name="period_start" type="date" className="h-9" />
          <FieldError>{errors.period_start}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="report-period-end">{t("admin.reports.periodEnd")}</FieldLabel>
          <Input id="report-period-end" name="period_end" type="date" className="h-9" />
          <FieldError>{errors.period_end}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="report-received">{t("admin.reports.received")}</FieldLabel>
          <Input
            id="report-received"
            name="total_received"
            type="number"
            min={0}
            step="0.01"
            defaultValue={0}
            aria-invalid={Boolean(errors.total_received)}
          />
          <FieldError>{errors.total_received}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="report-utilized">{t("admin.reports.utilized")}</FieldLabel>
          <Input
            id="report-utilized"
            name="total_utilized"
            type="number"
            min={0}
            step="0.01"
            defaultValue={0}
            aria-invalid={Boolean(errors.total_utilized)}
          />
          <FieldError>{errors.total_utilized}</FieldError>
        </Field>
      </div>

      <Field orientation="horizontal" className="items-center gap-2.5">
        <Checkbox id="report-publish" name="publish" value="on" />
        <FieldLabel htmlFor="report-publish" className="font-normal">
          {t("admin.reports.publish")}
        </FieldLabel>
      </Field>

      <SubmitButton className="h-10 px-5" pendingText={t("common.submitting")}>
        {t("admin.reports.create")}
      </SubmitButton>
    </form>
  );
}
