import { PreRollRuleSchema } from "@ValenceContracts/schemas/PreRollRule";
import type { PreRollRule } from "@ValenceContracts/schemas/PreRollRule";
import type { PreRollPlaysBefore } from "@ValenceContracts/schemas/PreRollSettings";

/**
 * The rule a clip follows until an administrator gives it one of its own: every title, for
 * everyone, before whatever the server plays pre-roll before.
 *
 * @param playsBefore - What the server plays pre-roll before.
 * @returns The rule.
 */
const defaultPreRollRule = (playsBefore: PreRollPlaysBefore): PreRollRule =>
  PreRollRuleSchema.parse({
    points: [
      ...(playsBefore === "episodes" ? [] : ["beforeFilms"]),
      ...(playsBefore === "films" ? [] : ["beforeFirstEpisode"]),
    ],
  });

export { defaultPreRollRule };
