"use client";

import { useActionState } from "react";
import {
  submitInitiativeAction,
  updateInitiativeAction,
} from "@/app/actions/organization";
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
import { Textarea } from "@/components/ui/textarea";

const selectClass =
  "flex h-9 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm aria-invalid:border-destructive";

export type InitiativeDefaults = {
  title_en: string;
  title_ta: string;
  summary_en: string;
  summary_ta: string;
  description_en: string;
  description_ta: string;
  category_id: string;
  location_city: string;
  location_district: string;
  goal_amount: string;
  beneficiaries_target: string;
};

export function InitiativeForm({
  mode,
  categories,
  defaults,
  initiativeId,
}: {
  mode: "create" | "edit";
  categories: { id: string; label: string }[];
  defaults: InitiativeDefaults;
  initiativeId?: string;
}) {
  const { t } = useI18n();
  const [state, action] = useActionState(
    mode === "create" ? submitInitiativeAction : updateInitiativeAction,
    null,
  );
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-6" noValidate>
      <FormAlert state={state} />
      {initiativeId ? <input type="hidden" name="id" value={initiativeId} /> : null}

      {mode === "edit" ? (
        <p className="rounded-lg bg-muted px-4 py-3 text-sm leading-relaxed text-muted-foreground">
          {t("org.initiative.editNote")}
        </p>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="init-title-en">{t("org.initiative.name")}</FieldLabel>
          <Input
            id="init-title-en"
            name="title_en"
            defaultValue={defaults.title_en}
            required
            aria-invalid={Boolean(errors.title_en)}
          />
          <FieldError>{errors.title_en}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="init-title-ta">
            {t("org.initiative.nameTa")}{" "}
            <span className="text-muted-foreground">({t("common.optional")})</span>
          </FieldLabel>
          <Input
            id="init-title-ta"
            name="title_ta"
            lang="ta"
            defaultValue={defaults.title_ta}
            aria-invalid={Boolean(errors.title_ta)}
          />
          <FieldError>{errors.title_ta}</FieldError>
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="init-summary-en">{t("org.initiative.summary")}</FieldLabel>
          <Textarea
            id="init-summary-en"
            name="summary_en"
            rows={3}
            defaultValue={defaults.summary_en}
            required
            aria-invalid={Boolean(errors.summary_en)}
          />
          <FieldError>{errors.summary_en}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="init-summary-ta">
            {t("org.initiative.summaryTa")}{" "}
            <span className="text-muted-foreground">({t("common.optional")})</span>
          </FieldLabel>
          <Textarea
            id="init-summary-ta"
            name="summary_ta"
            rows={3}
            lang="ta"
            defaultValue={defaults.summary_ta}
            aria-invalid={Boolean(errors.summary_ta)}
          />
          <FieldError>{errors.summary_ta}</FieldError>
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="init-description-en">
            {t("org.initiative.description")}
          </FieldLabel>
          <Textarea
            id="init-description-en"
            name="description_en"
            rows={6}
            defaultValue={defaults.description_en}
            required
            aria-invalid={Boolean(errors.description_en)}
          />
          <FieldError>{errors.description_en}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="init-description-ta">
            {t("org.initiative.descriptionTa")}{" "}
            <span className="text-muted-foreground">({t("common.optional")})</span>
          </FieldLabel>
          <Textarea
            id="init-description-ta"
            name="description_ta"
            rows={6}
            lang="ta"
            defaultValue={defaults.description_ta}
            aria-invalid={Boolean(errors.description_ta)}
          />
          <FieldError>{errors.description_ta}</FieldError>
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="init-category">{t("org.initiative.category")}</FieldLabel>
          <select
            id="init-category"
            name="category_id"
            required
            defaultValue={defaults.category_id}
            className={selectClass}
            aria-invalid={Boolean(errors.category_id)}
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
          <FieldLabel htmlFor="init-city">{t("org.initiative.city")}</FieldLabel>
          <Input
            id="init-city"
            name="location_city"
            defaultValue={defaults.location_city}
            required
            aria-invalid={Boolean(errors.location_city)}
          />
          <FieldError>{errors.location_city}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="init-district">{t("org.initiative.district")}</FieldLabel>
          <Input
            id="init-district"
            name="location_district"
            defaultValue={defaults.location_district}
            required
            aria-invalid={Boolean(errors.location_district)}
          />
          <FieldError>{errors.location_district}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="init-goal">{t("org.initiative.goal")}</FieldLabel>
          <Input
            id="init-goal"
            name="goal_amount"
            type="number"
            min={0}
            step={100}
            inputMode="numeric"
            defaultValue={defaults.goal_amount}
            aria-invalid={Boolean(errors.goal_amount)}
          />
          <FieldDescription>{t("donate.min")}</FieldDescription>
          <FieldError>{errors.goal_amount}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="init-beneficiaries">
            {t("org.initiative.beneficiaries")}{" "}
            <span className="text-muted-foreground">({t("common.optional")})</span>
          </FieldLabel>
          <Input
            id="init-beneficiaries"
            name="beneficiaries_target"
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            defaultValue={defaults.beneficiaries_target}
            aria-invalid={Boolean(errors.beneficiaries_target)}
          />
          <FieldError>{errors.beneficiaries_target}</FieldError>
        </Field>
      </div>

      <SubmitButton className="h-10 px-5" pendingText={t("common.submitting")}>
        {mode === "create" ? t("org.initiative.submit") : t("common.save")}
      </SubmitButton>
    </form>
  );
}
