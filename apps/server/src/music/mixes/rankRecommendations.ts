import { nameKey } from '@ValenceServer/music/nameKey';

type RecommendationMode = 'safer' | 'balanced' | 'deeper';

type RecommendationSeed = {
  name: string;
  weight: number;
  similar: readonly { name: string; match: number }[];
};

type Recommendation = {
  name: string;
  score: number;
  because: string;
  seeds: string[];
};

type RankingOptions = {
  mode?: RecommendationMode;
  tagsOf?: (name: string) => readonly string[];
  tasteTags?: ReadonlyMap<string, number>;
  isLeftOut?: (name: string) => boolean;
  limit?: number;
};

const MODES = {
  safer: {
    similarity: 1.2,
    tagAffinity: 0.9,
    seedCoverage: 1.1,
    novelty: 0.6,
    popularity: 0.7,
    diversity: 0.8,
  },
  balanced: {
    similarity: 1,
    tagAffinity: 1,
    seedCoverage: 1,
    novelty: 1,
    popularity: 1,
    diversity: 1,
  },
  deeper: {
    similarity: 0.7,
    tagAffinity: 1.15,
    seedCoverage: 0.95,
    novelty: 2,
    popularity: 1.4,
    diversity: 1.2,
  },
} as const;

const clamp = (value: number, lowest: number, highest: number): number =>
  Math.min(highest, Math.max(lowest, value));

/**
 * Ranks the artists similar to the ones somebody listens to, as artists to try: each scored by how
 * similar it is to how many of their seeds, how well its genres match their taste, and how new a
 * find it would be, then chosen in turn so no one seed or genre fills the list.
 *
 * @param seeds - The artists listened to, each with its weight and the artists similar to it, each
 *   with how similar it is, from 0 to 1.
 * @param options - How adventurous to be, each artist's genres and the listener's, what to leave
 *   out (the library's own artists, those blocked), and how many to give back.
 * @returns The artists to try, best first, each with the seed it is most like.
 */
const rankRecommendations = (
  seeds: readonly RecommendationSeed[],
  options: RankingOptions = {},
): Recommendation[] => {
  const mode = MODES[options.mode ?? 'balanced'];
  const tasteTags = options.tasteTags ?? new Map<string, number>();
  const found = new Map<
    string,
    { name: string; links: { seed: RecommendationSeed; match: number }[] }
  >();

  for (const seed of seeds) {
    for (const one of seed.similar) {
      const key = nameKey(one.name);

      if (options.isLeftOut?.(one.name) === true) {
        continue;
      }

      const held = found.get(key) ?? { name: one.name, links: [] };

      if (!held.links.some((link) => link.seed === seed)) {
        held.links.push({ seed, match: clamp(one.match, 0, 1) });
      }

      found.set(key, held);
    }
  }

  const scored = [...found.values()].map(({ name, links }) => {
    const tags = (options.tagsOf?.(name) ?? []).map((tag) => tag.toLowerCase());
    const matchedTags = tags.filter((tag) => tasteTags.has(tag));
    const tagWeightSum = matchedTags.reduce((sum, tag) => sum + (tasteTags.get(tag) ?? 0), 0);
    const tagAffinity = Math.min(45, tagWeightSum * 6 + matchedTags.length * 3);
    const support = links.length;
    const bestMatch = Math.max(...links.map((link) => link.match));
    const averageWeight = links.reduce((sum, link) => sum + link.seed.weight, 0) / support;
    const similarity = links.reduce(
      (sum, link) => sum + link.match * 100 * link.seed.weight + link.seed.weight * 4,
      0,
    );
    const seedCoverage = Math.min(28, (support - 1) * 8 + averageWeight * 4);
    const novelty = clamp(28 - support * 3 - bestMatch * 10 + matchedTags.length * 2, 0, 30);
    const popularity = clamp(support * 2 + bestMatch * 8 - novelty * 0.15, 0, 18);
    const strongest = [...links].sort(
      (one, other) => other.match * other.seed.weight - one.match * one.seed.weight,
    );

    return {
      name,
      tags,
      seeds: strongest.map((link) => link.seed.name),
      score:
        similarity * mode.similarity +
        tagAffinity * mode.tagAffinity +
        seedCoverage * mode.seedCoverage +
        novelty * mode.novelty -
        popularity * mode.popularity,
    };
  });

  const chosen: Recommendation[] = [];
  const seedUses = new Map<string, number>();
  const tagUses = new Map<string, number>();
  const left = [...scored];
  const limit = options.limit ?? left.length;

  while (chosen.length < limit && left.length > 0) {
    const adjusted = left.map((one) => {
      const penalty =
        one.tags.reduce((sum, tag) => sum + (tagUses.get(tag) ?? 0), 0) * 1.8 +
        one.seeds.reduce((sum, seed) => sum + (seedUses.get(seed) ?? 0), 0) * 2.6;

      return one.score - penalty * mode.diversity;
    });
    const best = adjusted.indexOf(Math.max(...adjusted));
    const [pick] = left.splice(best, 1);

    if (pick === undefined) {
      break;
    }

    for (const seed of pick.seeds) {
      seedUses.set(seed, (seedUses.get(seed) ?? 0) + 1);
    }

    for (const tag of pick.tags) {
      tagUses.set(tag, (tagUses.get(tag) ?? 0) + 1);
    }

    chosen.push({
      name: pick.name,
      score: pick.score,
      because: pick.seeds[0] ?? '',
      seeds: pick.seeds,
    });
  }

  return chosen;
};

export type { Recommendation, RecommendationMode, RecommendationSeed };

export { rankRecommendations };
