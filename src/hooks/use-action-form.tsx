"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import type { ActionResult } from "@/lib/actions";

export function useActionForm(
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>,
) {
  const [state, formAction, pending] = useActionState<ActionResult, FormData>(action, {});
  const feedback = state.error ? (
    <Alert variant="error">{state.error}</Alert>
  ) : state.success ? (
    <Alert variant="success">{state.success}</Alert>
  ) : null;
  return { state, formAction, pending, feedback };
}
