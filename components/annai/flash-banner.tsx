import { getI18n, type TranslationKey } from "@/lib/i18n";
import { FormAlert } from "@/components/annai/form-alert";

const errorKeys: Record<string, TranslationKey> = {
  invalid: "common.invalid",
  denied: "common.notAuthorized",
  notauthorized: "common.notAuthorized",
  failed: "common.error",
  ratelimited: "common.rateLimited",
};

export async function FlashBanner({
  status,
  error,
  successMessages,
}: {
  status?: string;
  error?: string;
  successMessages?: Record<string, string>;
}) {
  const { t } = await getI18n();

  if (status && successMessages && successMessages[status]) {
    return <FormAlert state={{ ok: true, success: successMessages[status] }} />;
  }
  if (error) {
    return (
      <FormAlert
        state={{ ok: false, error: t(errorKeys[error] ?? "common.error") }}
      />
    );
  }
  return null;
}
