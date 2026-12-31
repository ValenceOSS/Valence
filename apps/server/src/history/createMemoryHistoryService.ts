import { randomUUID } from "node:crypto";
import { decideViewing } from "@ValenceServer/history/decideViewing";
import { createSittingTally } from "@ValenceServer/history/createSittingTally";
import type { HistoryService, Viewing } from "@ValenceServer/history/HistoryService";
import { summariseViewings } from "@ValenceServer/history/summariseViewings";
import { tallyViewings } from "@ValenceServer/history/tallyViewings";
import type { ViewingTally } from "@ValenceServer/history/ViewingTally";
import type { Viewer } from "@ValenceServer/visibility/Viewer";

type MemoryViewing = Viewing & { profileId: string; deviceLabel?: string | null };

type MemoryHistoryState = {
  viewings: MemoryViewing[];

  titles?: Record<string, string>;

  seriesOf?: Record<string, string>;

  tallies?: ViewingTally[];

  visibleTo?: (viewer: Viewer, mediaItemId: string) => boolean;
};

/**
 * Viewing history held in memory, so the routes can be exercised without Postgres.
 *
 * Knows nothing of libraries and so cannot work out for itself what a viewer may see, but it does
 * narrow by whatever `visibleTo` says. Without it a test would pass while describing a server that
 * names, in somebody's history, a title their account has since been refused, which the database
 * version never does.
 *
 * @param state - Any viewings that already happened, and what this viewer may be told about.
 * @returns The history service.
 */
const createMemoryHistoryService = (
  state: MemoryHistoryState = { viewings: [] },
): HistoryService & { state: MemoryHistoryState } => {
  /**
   * Strips the profile off a viewing before it is answered with, since a caller asking for one
   * profile's history already knows whose it is.
   *
   * @param one - The viewing as stored.
   * @param named - Whether to fill in the item's title, which only the listing needs.
   * @returns The viewing as a caller reads it.
   */
  const shown = (one: MemoryViewing, named = false): Viewing => ({
    id: one.id,
    mediaItemId: one.mediaItemId,
    title: named ? (state.titles?.[one.mediaItemId] ?? null) : null,
    seriesTitle: null,
    seriesId: null,
    seasonNumber: null,
    episodeNumber: null,
    startedAt: one.startedAt,
    lastWatchedAt: one.lastWatchedAt,
    secondsWatched: one.secondsWatched,
    isFinished: one.isFinished,
  });

  const tally = createSittingTally();

  return {
    state,

    record: (profileId, mediaItemId, seen) => {
      const open = state.viewings
        .filter((one) => one.profileId === profileId && one.mediaItemId === mediaItemId)
        .sort((left, right) => Date.parse(right.lastWatchedAt) - Date.parse(left.lastWatchedAt))[0];

      const sitting = `${profileId}:${mediaItemId}`;
      const decided = decideViewing(
        open === undefined
          ? null
          : {
              id: open.id,
              lastWatchedAt: new Date(open.lastWatchedAt),
              secondsWatched: open.secondsWatched,
              isFinished: open.isFinished,
            },
        { ...seen, secondsBefore: tally.read(sitting, seen.at) },
      );

      if (decided.kind === "ignore") {
        tally.keep(sitting, seen.at, tally.read(sitting, seen.at) + seen.secondsWatched);

        return Promise.resolve(null);
      }

      tally.forget(sitting);

      if (decided.kind === "extend") {
        const found = state.viewings.find((one) => one.id === decided.id);

        if (found === undefined) {
          return Promise.resolve(null);
        }

        found.secondsWatched = decided.secondsWatched;
        found.isFinished = decided.isFinished;
        found.lastWatchedAt = seen.at.toISOString();

        if (seen.deviceLabel !== undefined) {
          found.deviceLabel = seen.deviceLabel;
        }

        return Promise.resolve(shown(found));
      }

      const made: MemoryViewing = {
        profileId,
        id: randomUUID(),
        mediaItemId,
        title: null,
        seriesTitle: null,
        seriesId: null,
        seasonNumber: null,
        episodeNumber: null,
        startedAt: seen.at.toISOString(),
        lastWatchedAt: seen.at.toISOString(),
        secondsWatched: decided.secondsWatched,
        isFinished: decided.isFinished,
        deviceLabel: seen.deviceLabel ?? null,
      };

      state.viewings.push(made);

      return Promise.resolve(shown(made));
    },

    list: (viewer, profileId, options = {}) =>
      Promise.resolve(
        state.viewings
          .filter((one) => one.profileId === profileId)
          .filter((one) => state.visibleTo?.(viewer, one.mediaItemId) ?? true)
          .sort((left, right) => Date.parse(right.lastWatchedAt) - Date.parse(left.lastWatchedAt))
          .slice(options.offset ?? 0, (options.offset ?? 0) + (options.limit ?? 50))
          .map((one) => shown(one, true)),
      ),

    summarise: (viewer, profileId, since) => {
      const theirs = (one: { profileId: string; mediaItemId: string }) =>
        one.profileId === profileId && (state.visibleTo?.(viewer, one.mediaItemId) ?? true);
      const described = (mediaItemId: string) => ({
        seriesId: state.seriesOf?.[mediaItemId] ?? null,
      });

      return Promise.resolve(
        summariseViewings([
          ...state.viewings
            .filter(theirs)
            .filter((one) => since === null || Date.parse(one.lastWatchedAt) >= since.getTime())
            .map((one) => ({
              secondsWatched: one.secondsWatched,
              timesFinished: one.isFinished ? 1 : 0,
              ...described(one.mediaItemId),
            })),
          ...(since === null ? (state.tallies ?? []) : []).filter(theirs).map((one) => ({
            secondsWatched: one.secondsWatched,
            timesFinished: one.timesFinished,
            ...described(one.mediaItemId),
          })),
        ]),
      );
    },

    recent: (options = {}) =>
      Promise.resolve(
        [...state.viewings]
          .sort((left, right) => Date.parse(right.lastWatchedAt) - Date.parse(left.lastWatchedAt))
          .slice(0, options.limit ?? 100)
          .map((one) => ({
            ...shown(one, true),
            profileId: one.profileId,
            profileName: null,
            accountId: null,
            deviceLabel: one.deviceLabel ?? null,
          })),
      ),

    forget: (profileId, viewingId) => {
      const at = state.viewings.findIndex(
        (one) => one.id === viewingId && one.profileId === profileId,
      );

      if (at === -1) {
        return Promise.resolve(false);
      }

      state.viewings.splice(at, 1);

      return Promise.resolve(true);
    },

    prune: (before) => {
      const was = state.viewings.length;
      const isOld = (one: MemoryViewing) => Date.parse(one.lastWatchedAt) < before.getTime();

      state.tallies = tallyViewings([
        ...(state.tallies ?? []),
        ...state.viewings.filter(isOld).map((one) => ({
          profileId: one.profileId,
          mediaItemId: one.mediaItemId,
          secondsWatched: one.secondsWatched,
          timesFinished: one.isFinished ? 1 : 0,
        })),
      ]);
      state.viewings = state.viewings.filter((one) => !isOld(one));

      return Promise.resolve(was - state.viewings.length);
    },

    forgetTitle: (profileId, mediaItemId) => {
      const before = state.viewings.length;
      const series = state.seriesOf?.[mediaItemId];
      const isOfIt = (one: { mediaItemId: string }) =>
        one.mediaItemId === mediaItemId ||
        (series !== undefined && state.seriesOf?.[one.mediaItemId] === series);

      state.viewings = state.viewings.filter((one) => one.profileId !== profileId || !isOfIt(one));
      state.tallies = (state.tallies ?? []).filter(
        (one) => one.profileId !== profileId || !isOfIt(one),
      );

      return Promise.resolve(before - state.viewings.length);
    },

    forgetAll: (profileId) => {
      const before = state.viewings.length;

      state.viewings = state.viewings.filter((one) => one.profileId !== profileId);
      state.tallies = (state.tallies ?? []).filter((one) => one.profileId !== profileId);

      return Promise.resolve(before - state.viewings.length);
    },
  };
};

export { createMemoryHistoryService };
