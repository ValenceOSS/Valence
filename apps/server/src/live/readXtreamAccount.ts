import { z } from "zod";
import { toMessage } from "@ValenceI18n/toMessage";
import type { Message } from "@ValenceI18n/MessageSchema";
import { readXtreamJson } from "@ValenceServer/live/readXtreamJson";
import { xtreamApiAddressOf } from "@ValenceServer/live/xtreamApiAddressOf";
import { XtreamNumberSchema } from "@ValenceServer/live/XtreamNumberSchema";
import type { XtreamAccount, XtreamLogin } from "@ValenceContracts/schemas/LiveTv";

const MOST_BYTES = 1024 * 1024;

const WAITS_MS = 15_000;

const AccountSchema = z.object({
  user_info: z.object({
    auth: XtreamNumberSchema,
    status: z.string().nullish(),
    exp_date: XtreamNumberSchema,
    max_connections: XtreamNumberSchema,
    active_cons: XtreamNumberSchema,
  }),
  server_info: z.object({ timezone: z.string().nullish() }).nullish(),
});

/**
 * What a provider's own word for an account's state means.
 *
 * @param status - The provider's word, such as `Active` or `Banned`.
 * @returns The state.
 */
const statusOf = (status: string | null | undefined): XtreamAccount["status"] => {
  const said = (status ?? "").trim().toLowerCase();

  if (said === "active") {
    return "active";
  }

  if (said === "expired") {
    return "expired";
  }

  return said === "disabled" || said === "banned" ? "disabled" : "unknown";
};

/**
 * Whether a provider answers an address by refusing it outright, as some panels answer a wrong
 * username or password, rather than with an account that says so.
 *
 * @param address - The address.
 * @param fetcher - How a request is sent.
 * @returns Whether it refused.
 */
const isRefusedAt = async (address: string, fetcher: typeof fetch): Promise<boolean> => {
  try {
    const response = await fetcher(address, { signal: AbortSignal.timeout(WAITS_MS) });

    await response.body?.cancel();

    return response.status === 401 || response.status === 403;
  } catch {
    return false;
  }
};

/**
 * Asks an Xtream provider about an account: whether it is active, when it runs out, how many
 * streams it may have open at once and how many it has open now, and the time zone the provider
 * keeps its clock in, which a recording is asked for by. An account whose end has passed is
 * expired whatever the provider calls it, and a limit of no streams is no limit, since that is what
 * a provider that sets none sends.
 *
 * @param login - The server and the account.
 * @param now - When it is.
 * @param fetcher - How a request is sent.
 * @returns The account and the provider's time zone, or why they could not be read: no answer, or a
 *   login the provider refused.
 */
const readXtreamAccount = async (
  login: XtreamLogin,
  now: Date,
  fetcher: typeof fetch,
): Promise<{ account: XtreamAccount; timezone: string | null } | Message> => {
  const address = xtreamApiAddressOf(login, "player_api.php");
  const read = await readXtreamJson(address, MOST_BYTES, AccountSchema, fetcher);

  if (read === null) {
    return (await isRefusedAt(address, fetcher))
      ? toMessage("server.live.theProviderRefusedTheLogin")
      : toMessage("server.live.theProviderCouldNotBeReached");
  }

  if (read.user_info.auth !== 1) {
    return toMessage("server.live.theProviderRefusedTheLogin");
  }

  const info = read.user_info;
  const endsAt =
    info.exp_date === null || info.exp_date <= 0 ? null : new Date(info.exp_date * 1000);
  const status =
    endsAt !== null && endsAt.getTime() <= now.getTime() ? "expired" : statusOf(info.status);

  return {
    account: {
      status,
      expiresAt: endsAt?.toISOString() ?? null,
      maxConnections:
        info.max_connections === null || info.max_connections < 1
          ? null
          : Math.floor(info.max_connections),
      activeConnections:
        info.active_cons === null || info.active_cons < 0 ? null : Math.floor(info.active_cons),
    },
    timezone: read.server_info?.timezone?.trim() || null,
  };
};

export { readXtreamAccount };
