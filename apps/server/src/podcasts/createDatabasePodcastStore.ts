import { and, desc, eq } from "drizzle-orm";
import { upsert } from "@ValenceDatabase/upsert";
import { podcastFollow, podcastProgress } from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { PodcastStore } from "@ValenceServer/podcasts/PodcastStore";

const MOST_PROGRESS = 500;

/**
 * The podcasts each profile follows, and how far it is through each episode it started, kept in the
 * database. The episodes themselves are read from each show's feed rather than kept.
 *
 * @param db - The database to read and write.
 * @returns The store.
 */
const createDatabasePodcastStore = (db: AnyValenceDatabase): PodcastStore => ({
  follows: async (profileId) =>
    (
      await db
        .select()
        .from(podcastFollow)
        .where(eq(podcastFollow.profileId, profileId))
        .orderBy(desc(podcastFollow.followedAt))
    ).map((row) => ({
      key: row.showKey,
      title: row.title,
      author: row.author,
      artworkUrl: row.artworkUrl,
      feedUrl: row.feedUrl,
      genre: null,
      isFollowed: true,
    })),

  follow: async (profileId, show) => {
    await upsert(db, podcastFollow, {
      values: [
        {
          profileId,
          showKey: show.key,
          feedUrl: show.feedUrl,
          title: show.title,
          author: show.author,
          artworkUrl: show.artworkUrl,
          followedAt: new Date(),
        },
      ],
      target: [podcastFollow.profileId, podcastFollow.showKey],
      set: {
        feedUrl: show.feedUrl,
        title: show.title,
        author: show.author,
        artworkUrl: show.artworkUrl,
      },
    });
  },

  unfollow: async (profileId, showKey) => {
    await db
      .delete(podcastFollow)
      .where(and(eq(podcastFollow.profileId, profileId), eq(podcastFollow.showKey, showKey)));
  },

  progress: async (profileId) =>
    (
      await db
        .select()
        .from(podcastProgress)
        .where(eq(podcastProgress.profileId, profileId))
        .orderBy(desc(podcastProgress.updatedAt))
        .limit(MOST_PROGRESS)
    ).map((row) => ({
      episodeKey: row.episodeKey,
      showKey: row.showKey,
      positionSeconds: row.positionSeconds,
      durationSeconds: row.durationSeconds,
      isFinished: row.isFinished,
      updatedAt: row.updatedAt.toISOString(),
    })),

  keepProgress: async (profileId, progress) => {
    const updatedAt = new Date();

    await upsert(db, podcastProgress, {
      values: [{ profileId, ...progress, updatedAt }],
      target: [podcastProgress.profileId, podcastProgress.episodeKey],
      set: {
        positionSeconds: progress.positionSeconds,
        durationSeconds: progress.durationSeconds,
        isFinished: progress.isFinished,
        updatedAt,
      },
    });
  },
});

export { createDatabasePodcastStore };
