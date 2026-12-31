import { z } from "zod";
import { SESSION_MESSAGE_MAX_LENGTH } from "@ValenceContracts/schemas/SessionMessage";
import { t } from "@ValenceI18n/t";

const SessionMessageFormSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, { error: t("screens.adminArea.sessionMessageDialog.writeWhatToTellThem") })
    .max(SESSION_MESSAGE_MAX_LENGTH, {
      error: t("screens.adminArea.sessionMessageDialog.thatIsTooLongToFit"),
    }),
});

export { SessionMessageFormSchema };
