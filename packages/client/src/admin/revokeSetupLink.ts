import { t } from "@ValenceI18n/t";
import { readRefusal } from "@ValenceClient/admin/readRefusal";
import type { Refusal } from "@ValenceClient/admin/readRefusal";

/**
 * Stops an account's setup link working.
 *
 * @param userId - The account.
 * @returns Any refusal from the server.
 */
const revokeSetupLink = async (userId: string): Promise<Refusal> => {
  const response = await fetch(`/api/admin/accounts/${encodeURIComponent(userId)}/setup-link`, {
    method: "DELETE",
    credentials: "same-origin",
  }).catch(() => null);

  return response === null
    ? { message: t("common.theServerCouldNotBeReached") }
    : readRefusal(response);
};

export { revokeSetupLink };
