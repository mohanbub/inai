"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export function SaveInitiativeButton({
  initiativeId,
  initialSaved,
}: {
  initiativeId: string;
  initialSaved: boolean;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [saved, setSaved] = useState(initialSaved);
  const [pending, startTransition] = useTransition();

  function toggle() {
    startTransition(async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/auth/login");
        return;
      }

      const result = saved
        ? await supabase
            .from("saved_initiatives")
            .delete()
            .eq("user_id", user.id)
            .eq("initiative_id", initiativeId)
        : await supabase
            .from("saved_initiatives")
            .insert({ user_id: user.id, initiative_id: initiativeId });

      if (result.error) {
        toast.error(t("common.error"));
        return;
      }

      setSaved(!saved);
      toast.success(saved ? t("saved.removed") : t("initiative.savedConfirm"));
      router.refresh();
    });
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={toggle}
      disabled={pending}
      aria-pressed={saved}
      className="h-10 w-full justify-center"
    >
      {saved ? (
        <BookmarkCheck className="text-secondary" aria-hidden="true" />
      ) : (
        <Bookmark aria-hidden="true" />
      )}
      {saved ? t("initiative.saved") : t("initiative.save")}
    </Button>
  );
}
