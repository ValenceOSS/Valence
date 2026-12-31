import { createMiddleware } from "hono/factory";
import { getCookie, setCookie } from "hono/cookie";
import { randomUUID } from "node:crypto";
import { howShareEnded, isShareLive, whyShareEnded } from "@ValenceContracts/schemas/Share";
import { covers, reachOf } from "@ValenceServer/sharing/shareReach";
import type { ShareService } from "@ValenceServer/sharing/ShareService";
import type { ShareSessions } from "@ValenceServer/sharing/createShareSessions";
import { refuse } from "@ValenceI18n/refuse";
import { t } from "@ValenceI18n/t";
import { rememberGuestFor } from "@ValenceServer/sharing/rememberGuestFor";

const SHARE_COOKIE = "valence_share";

const SHARE_JOINER = "valence_share_joiner";

const DEFAULT_GUEST_KEPT_FOR_SECONDS = 30 * 86_400;

type ShareGateOptions = {
  shares: ShareService;
  sessions: ShareSessions;
  itemOf: (mediaId: string) => Promise<{ id: string; seriesId: string | null } | null>;
  shareHoldingTab?: (clientId: string) => string | null;
  guestKeptForSeconds?: number;
  isCookieSecure?: () => Promise<boolean>;
  creator?: {
    stillShares: (accountId: string) => Promise<boolean>;
    reaches: (accountId: string, mediaId: string) => Promise<boolean>;
    reachesBook: (accountId: string, bookId: string) => Promise<boolean>;
  };
};

/**
 * Lets somebody holding a share link reach what was shared with them, and refuses everything else.
 * Runs only for a request with no signed-in session, so nothing here can widen what an account
 * already has — a share is a way in for somebody with no account, not a second set of permissions
 * for somebody who has one.
 *
 * Three things are checked on every request rather than once at the start, which is what makes
 * revocation and expiry immediate for a stream already playing:
 *
 * * the link still exists, has not been withdrawn, has not expired, and either has room left or is
 *   being asked for by somebody already let in — a cap counts people rather than requests, so the
 *   person it admitted is not refused by it a moment later;
 * * the route is one a guest may ask for at all, which is decided by naming what is open rather
 *   than what is closed, so a route added later is shut to a share until somebody opens it;
 * * the thing being asked for is inside what the link covers.
 *
 * A request naming a tab rather than an item — the presence heartbeat, and the note that a tab has
 * stopped watching — is checked against the link the tab itself came in on. Those routes are
 * addressed by a client identifier and nothing else, and the signed-in path checks one against the
 * account that owns it; a guest owns no account, so `null === null` would have let any guest drive
 * any other guest's card.
 *
 * @param shares - Where links are resolved.
 * @param sessions - Which share started which playback session.
 * @param itemOf - How to look up the item a request names, to check it against the link's scope.
 * @param isCookieSecure - Whether the server's cookies are sent only over https, as its settings say.
 * @returns The middleware.
 */
const createShareGate = ({
  shares,
  sessions,
  itemOf,
  shareHoldingTab,
  guestKeptForSeconds = DEFAULT_GUEST_KEPT_FOR_SECONDS,
  isCookieSecure,
  creator,
}: ShareGateOptions) =>
  createMiddleware(async (context, next) => {
    const token = getCookie(context, SHARE_COOKIE);

    if (token === undefined || token === "") {
      return context.json(refuse("error.common.nobodyIsSignedIn"), 401);
    }

    const found = await shares.resolve(token);

    if (found === null) {
      return context.json(refuse("error.common.thisLinkDoesNotWork"), 404);
    }

    const joiner = getCookie(context, SHARE_JOINER);

    const standing = {
      expiresAt: found.expiresAt,
      viewCap: found.viewCap,
      views: found.views,
      revokedAt: found.revokedAt,
      isReturning: joiner !== undefined && (await shares.hasJoined(found.id, joiner)),
    };

    if (!isShareLive(standing, new Date())) {
      return context.json(
        {
          error: whyShareEnded(standing, new Date()) ?? t("common.thisLinkNoLongerWorks"),
          ended: howShareEnded(standing, new Date()) ?? "withdrawn",
        },
        410,
      );
    }

    if (creator !== undefined && !(await creator.stillShares(found.createdBy))) {
      return context.json(
        { error: t("common.thisLinkNoLongerWorks"), ended: "withdrawn" as const },
        410,
      );
    }

    if (found.viewCap !== null && !standing.isReturning) {
      const arriving = joiner ?? randomUUID();

      if (!(await shares.join(found.id, arriving, found.viewCap))) {
        const spent = { ...standing, views: found.viewCap, isReturning: false };

        return context.json(
          {
            error: whyShareEnded(spent, new Date()) ?? t("common.thisLinkNoLongerWorks"),
            ended: howShareEnded(spent, new Date()) ?? "withdrawn",
          },
          410,
        );
      }

      setCookie(context, SHARE_JOINER, arriving, {
        path: "/",
        httpOnly: true,
        sameSite: "Lax",
        secure: (await isCookieSecure?.()) ?? false,
        maxAge: rememberGuestFor(found.expiresAt, new Date(), guestKeptForSeconds),
      });
    }

    const reach = reachOf({ method: context.req.method, path: context.req.path });

    if (reach.kind === "refused") {
      return context.json(refuse("error.share.thatIsNotPartOfWhat"), 403);
    }

    if (reach.kind === "needsSession") {
      if (!sessions.isClaimedBy(reach.sessionId, found.id)) {
        return context.json(refuse("error.share.thatIsNotPartOfWhat"), 403);
      }

      await next();

      return;
    }

    if (reach.kind === "needsTab") {
      if (shareHoldingTab?.(reach.clientId) !== found.id) {
        return context.json(refuse("error.share.thatIsNotPartOfWhat"), 403);
      }

      await next();

      return;
    }

    if (
      reach.kind === "needsBook" &&
      (found.kind !== "book" ||
        found.bookId !== reach.bookId ||
        (creator !== undefined && !(await creator.reachesBook(found.createdBy, reach.bookId))))
    ) {
      return context.json(refuse("error.share.thatIsNotPartOfWhat"), 403);
    }

    if (reach.kind === "needsItem") {
      const item = await itemOf(reach.mediaId);

      if (
        item === null ||
        !covers(found, item) ||
        (creator !== undefined && !(await creator.reaches(found.createdBy, item.id)))
      ) {
        return context.json(refuse("error.share.thatIsNotPartOfWhat"), 403);
      }
    }

    await next();

    return;
  });

export { createShareGate, SHARE_COOKIE };
