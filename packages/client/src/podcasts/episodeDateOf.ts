import type { PodcastEpisode } from '@ValenceContracts/schemas/Podcast';

/**
 * The day an episode came out, written short — 9 Dec 2026 — or nothing where its feed does not say.
 *
 * @param episode - The episode.
 * @returns The day, or null.
 */
const episodeDateOf = (episode: Pick<PodcastEpisode, 'publishedAt'>): string | null =>
  episode.publishedAt === null
    ? null
    : new Date(episode.publishedAt).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });

export { episodeDateOf };
