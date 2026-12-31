import { MIX_KINDS } from "@ValenceContracts/schemas/MusicMix";
import type { MixKind } from "@ValenceContracts/schemas/MusicMix";
import { FIRST_MIX_KINDS } from "@ValenceServer/music/mixes/FIRST_MIX_KINDS";

/**
 * The kinds of mix an app can show, from what it asked for: the ones it named that Valence knows,
 * or, from an app built before it named any, the kinds every app has always read.
 *
 * @param asked - The kinds it named, comma separated, if it named any.
 * @returns The kinds to send it mixes of.
 */
const mixKindsAsked = (asked: string | undefined): ReadonlySet<MixKind> =>
  new Set(
    asked === undefined
      ? FIRST_MIX_KINDS
      : asked.split(",").flatMap((named) => MIX_KINDS.filter((kind) => kind === named)),
  );

export { mixKindsAsked };
