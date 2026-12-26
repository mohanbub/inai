import { CircleCheck, TriangleAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { ActionState } from "@/lib/forms";

export function FormAlert({
  state,
  successTitle,
  errorTitle,
}: {
  state: ActionState;
  successTitle?: string;
  errorTitle?: string;
}) {
  if (!state) return null;

  if (state.error) {
    return (
      <Alert variant="destructive" className="border-destructive/30">
        <TriangleAlert aria-hidden="true" />
        <AlertTitle>{errorTitle ?? "Something needs attention"}</AlertTitle>
        <AlertDescription>{state.error}</AlertDescription>
      </Alert>
    );
  }

  if (state.success) {
    return (
      <Alert className="border-secondary/50 bg-secondary/10">
        <CircleCheck className="text-secondary" aria-hidden="true" />
        {successTitle ? <AlertTitle>{successTitle}</AlertTitle> : null}
        <AlertDescription className="text-foreground">{state.success}</AlertDescription>
      </Alert>
    );
  }

  return null;
}
