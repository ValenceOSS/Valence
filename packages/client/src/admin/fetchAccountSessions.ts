import { ReadDeviceSchema } from "@ValenceContracts/schemas/SignedInDevice";
import type { ReadDevice } from "@ValenceContracts/schemas/SignedInDevice";
import { readFromServer } from "@ValenceClient/query/readFromServer";
import { readRefusal } from "@ValenceClient/admin/readRefusal";
import type { Refusal } from "@ValenceClient/admin/readRefusal";
import { z } from "zod";
import { t } from "@ValenceI18n/t";

const AccountSessionListSchema = z.object({ sessions: z.array(ReadDeviceSchema) });

type AccountSession = ReadDevice;

/**
 * Everywhere an account is signed in, for an administrator reviewing it rather than the account
 * itself — there is no session here that is "this one," since the administrator is not signed in as
 * them.
 *
 * @param userId - The account to read sessions for.
 */
const fetchAccountSessions = async (userId: string): Promise<AccountSession[]> => {
  return (await readFromServer(`/api/admin/accounts/${userId}/sessions`, AccountSessionListSchema))
    .sessions;
};

/**
 * Ends one of an account's sessions, for an administrator signing out a device that account does not
 * recognise.
 *
 * @param userId - The account the session belongs to.
 * @param sessionId - The session to end.
 * @returns Any refusal from the server.
 */
const endAccountSession = async (userId: string, sessionId: string): Promise<Refusal> => {
  const response = await fetch(`/api/admin/accounts/${userId}/sessions/${sessionId}`, {
    method: "DELETE",
    credentials: "same-origin",
  }).catch(() => null);

  return response === null
    ? { message: t("common.theServerCouldNotBeReached") }
    : readRefusal(response);
};

/**
 * Signs out the device somebody's open session is on, ending every sign-in it holds, for an
 * administrator who does not recognise it.
 *
 * @param clientId - The open session.
 * @returns Any refusal from the server.
 */
const signOutSession = async (clientId: string): Promise<Refusal> => {
  const response = await fetch(`/api/admin/sessions/${clientId}/sign-out`, {
    method: "POST",
    credentials: "same-origin",
  }).catch(() => null);

  return response === null
    ? { message: t("common.theServerCouldNotBeReached") }
    : readRefusal(response);
};

/**
 * Ends every session an account holds, signing it out everywhere at once.
 *
 * @param userId - The account to sign out.
 * @returns Any refusal from the server.
 */
const endAccountSessions = async (userId: string): Promise<Refusal> => {
  const response = await fetch(`/api/admin/accounts/${userId}/sessions`, {
    method: "DELETE",
    credentials: "same-origin",
  }).catch(() => null);

  return response === null
    ? { message: t("common.theServerCouldNotBeReached") }
    : readRefusal(response);
};

export type { AccountSession };
export { fetchAccountSessions, endAccountSession, endAccountSessions, signOutSession };
