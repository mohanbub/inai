"use client";

import { useActionState, useState } from "react";
import { HandCoins } from "lucide-react";
import { createPledgeAction } from "@/app/actions/donations";
import { FormAlert } from "@/components/annai/form-alert";
import { SubmitButton } from "@/components/annai/submit-button";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const selectClass =
  "flex h-9 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm aria-invalid:border-destructive";

export function PledgeDialog({
  initiativeId,
  initiativeTitle,
  defaults,
}: {
  initiativeId: string;
  initiativeTitle: string;
  defaults: { name: string; email: string };
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(createPledgeAction, null);
  const errors = state?.fieldErrors ?? {};

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" className="h-9 px-3.5">
          <HandCoins aria-hidden="true" />
          {t("donate.pledge.open")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("donate.pledge.title")}</DialogTitle>
          <DialogDescription>
            {initiativeTitle} — {t("donate.pledge.body")}
          </DialogDescription>
        </DialogHeader>

        <form action={action} className="space-y-5" noValidate>
          <FormAlert state={state} />
          <input type="hidden" name="initiative_id" value={initiativeId} />

          <Field>
            <FieldLabel htmlFor={`pledge-amount-${initiativeId}`}>
              {t("donate.pledge.amount")}
            </FieldLabel>
            <Input
              id={`pledge-amount-${initiativeId}`}
              name="amount"
              type="number"
              min={100}
              max={1000000}
              step={1}
              inputMode="numeric"
              defaultValue={500}
              required
              aria-invalid={Boolean(errors.amount)}
            />
            <FieldDescription>{t("donate.min")}</FieldDescription>
            <FieldError>{errors.amount}</FieldError>
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor={`pledge-name-${initiativeId}`}>
                {t("donate.pledge.name")}
              </FieldLabel>
              <Input
                id={`pledge-name-${initiativeId}`}
                name="donor_name"
                defaultValue={defaults.name}
                required
                aria-invalid={Boolean(errors.donor_name)}
              />
              <FieldError>{errors.donor_name}</FieldError>
            </Field>
            <Field>
              <FieldLabel htmlFor={`pledge-email-${initiativeId}`}>
                {t("donate.pledge.email")}
              </FieldLabel>
              <Input
                id={`pledge-email-${initiativeId}`}
                name="donor_email"
                type="email"
                defaultValue={defaults.email}
                required
                aria-invalid={Boolean(errors.donor_email)}
              />
              <FieldError>{errors.donor_email}</FieldError>
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor={`pledge-type-${initiativeId}`}>
              {t("donate.pledge.type")}
            </FieldLabel>
            <select
              id={`pledge-type-${initiativeId}`}
              name="donor_type"
              defaultValue="individual"
              className={selectClass}
            >
              <option value="individual">{t("donate.pledge.type.individual")}</option>
              <option value="organization">{t("donate.pledge.type.organization")}</option>
            </select>
            <FieldError>{errors.donor_type}</FieldError>
          </Field>

          <Field orientation="horizontal" className="items-center gap-2.5">
            <Checkbox id={`pledge-anon-${initiativeId}`} name="anonymous" value="on" />
            <FieldLabel htmlFor={`pledge-anon-${initiativeId}`} className="font-normal">
              {t("donate.pledge.anonymous")}
            </FieldLabel>
          </Field>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              {t("donate.pledge.cancel")}
            </Button>
            <SubmitButton pendingText={t("common.submitting")}>
              {t("donate.pledge.submit")}
            </SubmitButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
