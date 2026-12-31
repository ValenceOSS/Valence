import { randomUUID } from "node:crypto";
import { isShareLive } from "@ValenceContracts/schemas/Share";
import { hashShareToken, makeShareToken } from "@ValenceServer/sharing/shareToken";
import type { ShareKind } from "@ValenceContracts/schemas/Share";
import type { ResolvedShare, ShareService } from "@ValenceServer/sharing/ShareService";
import { t } from "@ValenceI18n/t";

type MemoryShare = {
  id: string;
  tokenHash: string;
  kind: ShareKind;
  mediaId: string | null;
  seriesId: string | null;
  bookId: string | null;
  title: string;
  createdBy: string;
  createdByProfileId?: string | null;
  createdAt: Date;
  expiresAt: Date | null;
  viewCap: number | null;
  revokedAt: Date | null;
  joiners: Set<string>;
};

type MemoryState = {
  shares: MemoryShare[];
  titles?: Record<string, string>;
  names?: Record<string, string>;
};

/**
 * Links held in memory, so the routes can be exercised without Postgres. Hashes tokens exactly as
 * the database version does, since a twin that stored them plainly would let a test pass while
 * describing a server that keeps working keys in the clear.
 *
 * @param state - Any links already handed out, the titles of what they name, and who made them.
 * @returns The share service, and the state behind it.
 */
const createMemoryShareService = (
  state: MemoryState = { shares: [] },
): ShareService & { state: MemoryState } => {
  const describe = (held: MemoryShare, now: Date) => ({
    id: held.id,
    kind: held.kind,
    mediaId: held.mediaId,
    seriesId: held.seriesId,
    bookId: held.bookId,
    artworkMediaId: held.mediaId,
    title: held.title,
    createdAt: held.createdAt.toISOString(),
    expiresAt: held.expiresAt === null ? null : held.expiresAt.toISOString(),
    viewCap: held.viewCap,
    views: held.joiners.size,
    episode: null,
    isRevoked: held.revokedAt !== null,
    isSpent: !isShareLive(
      {
        expiresAt: held.expiresAt,
        viewCap: held.viewCap,
        views: held.joiners.size,
        revokedAt: held.revokedAt,
      },
      now,
    ),
  });

  return {
    state,

    create: (createdBy, asked, profileId) => {
      const subjectId =
        asked.kind === "item"
          ? asked.mediaId
          : asked.kind === "series"
            ? asked.seriesId
            : asked.bookId;

      if (subjectId === undefined) {
        return Promise.resolve(null);
      }

      const title = state.titles?.[subjectId];

      if (title === undefined) {
        return Promise.resolve(null);
      }

      const token = makeShareToken();

      const held: MemoryShare = {
        id: randomUUID(),
        tokenHash: hashShareToken(token),
        kind: asked.kind,
        mediaId: asked.kind === "item" ? subjectId : null,
        seriesId: asked.kind === "series" ? subjectId : null,
        bookId: asked.kind === "book" ? subjectId : null,
        title,
        createdBy,
        createdByProfileId: profileId,
        createdAt: new Date(0),
        expiresAt:
          asked.expiresAt === null || asked.expiresAt === undefined
            ? null
            : new Date(asked.expiresAt),
        viewCap: asked.viewCap ?? null,
        revokedAt: null,
        joiners: new Set(),
      };

      state.shares.push(held);

      return Promise.resolve({ ...describe(held, new Date()), token });
    },

    list: (createdBy, onlyProfileId) =>
      Promise.resolve(
        state.shares
          .filter(
            (held) =>
              held.createdBy === createdBy &&
              (onlyProfileId === null || held.createdByProfileId === onlyProfileId),
          )
          .map((held) => describe(held, new Date())),
      ),

    listEverybody: () =>
      Promise.resolve(
        state.shares.map((held) => ({
          ...describe(held, new Date()),
          createdBy: held.createdBy,
          createdByName: state.names?.[held.createdBy] ?? t("common.somebody"),
          createdByProfileName: null,
        })),
      ),

    revoke: (createdBy, shareId, onlyProfileId) => {
      const held = state.shares.find(
        (one) =>
          one.id === shareId &&
          one.createdBy === createdBy &&
          (onlyProfileId === null || one.createdByProfileId === onlyProfileId),
      );

      if (held === undefined) {
        return Promise.resolve(false);
      }

      held.revokedAt = new Date();

      return Promise.resolve(true);
    },

    revokeAnybody: (shareId) => {
      const held = state.shares.find((one) => one.id === shareId && one.revokedAt === null);

      if (held === undefined) {
        return Promise.resolve(null);
      }

      held.revokedAt = new Date();

      return Promise.resolve({
        createdBy: held.createdBy,
        createdByProfileId: held.createdByProfileId ?? null,
        title: held.title,
      });
    },

    resolve: (token) => {
      const hash = hashShareToken(token);
      const held = state.shares.find((one) => one.tokenHash === hash);

      if (held === undefined) {
        return Promise.resolve(null);
      }

      return Promise.resolve({
        id: held.id,
        createdBy: held.createdBy,
        createdByName: held.createdBy,
        kind: held.kind,
        mediaId: held.mediaId,
        seriesId: held.seriesId,
        bookId: held.bookId,
        title: held.title,
        expiresAt: held.expiresAt,
        viewCap: held.viewCap,
        views: held.joiners.size,
        revokedAt: held.revokedAt,
      } satisfies ResolvedShare);
    },

    hasJoined: (shareId, joiner) =>
      Promise.resolve(state.shares.find((one) => one.id === shareId)?.joiners.has(joiner) === true),

    join: (shareId, joiner, viewCap = null) => {
      const joiners = state.shares.find((one) => one.id === shareId)?.joiners;

      if (joiners === undefined) {
        return Promise.resolve(false);
      }

      if (viewCap !== null && !joiners.has(joiner) && joiners.size >= viewCap) {
        return Promise.resolve(false);
      }

      joiners.add(joiner);

      return Promise.resolve(true);
    },
  };
};

export type { MemoryState, MemoryShare };

export { createMemoryShareService };
