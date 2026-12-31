import { defaultPreRollRule } from "@ValenceCore/functions/defaultPreRollRule";
import type { PreRollMoment } from "@ValenceContracts/schemas/PreRoll";
import type { PreRollPoint, PreRollRule } from "@ValenceContracts/schemas/PreRollRule";
import type { PreRollSettings } from "@ValenceContracts/schemas/PreRollSettings";

type PreRollTitle = {
  mediaId: string;
  isEpisode: boolean;
  libraryId: string;
  seriesId: string | null;
  genres: readonly string[];
  collectionIds: readonly string[];
};

type PreRollWatcher = {
  accountId: string | null;
  profileId: string | null;
  isKids: boolean;
};

type PreRollAsked = {
  clips: readonly { id: string }[];
  settings: PreRollSettings;
  moment: PreRollMoment;
  title: PreRollTitle;
  watcher: PreRollWatcher;
  month: number;
  random: () => number;
};

/**
 * Names the point in watching that a moment is for a film or an episode.
 *
 * @param moment - When the player is asking.
 * @param isEpisode - Whether the title is an episode.
 * @returns The point, or nothing where a clip never plays then.
 */
const pointOf = (moment: PreRollMoment, isEpisode: boolean): PreRollPoint | null => {
  if (moment === "after") {
    return "afterCredits";
  }

  if (moment === "between") {
    return isEpisode ? "betweenEpisodes" : null;
  }

  return isEpisode ? "beforeFirstEpisode" : "beforeFilms";
};

/**
 * Whether a rule's chosen titles take in this one. A rule that names no libraries, genres,
 * collections or titles takes in every title, and one that names several takes in any of them.
 *
 * @param rule - The clip's rule.
 * @param title - The title being watched.
 * @returns Whether it does.
 */
const takesInTitle = (rule: PreRollRule, title: PreRollTitle): boolean => {
  const chosen = [
    rule.libraryIds,
    rule.genres,
    rule.collectionIds,
    rule.mediaItemIds,
    rule.seriesIds,
  ];

  return (
    chosen.every((list) => list.length === 0) ||
    rule.libraryIds.includes(title.libraryId) ||
    rule.genres.some((genre) => title.genres.includes(genre)) ||
    rule.collectionIds.some((id) => title.collectionIds.includes(id)) ||
    rule.mediaItemIds.includes(title.mediaId) ||
    (title.seriesId !== null && rule.seriesIds.includes(title.seriesId))
  );
};

/**
 * Whether an account or the profile on it is among those named.
 *
 * @param accountIds - The accounts named.
 * @param profileIds - The profiles named.
 * @param watcher - Who is watching.
 * @returns Whether either is.
 */
const names = (
  accountIds: readonly string[],
  profileIds: readonly string[],
  watcher: PreRollWatcher,
): boolean =>
  (watcher.accountId !== null && accountIds.includes(watcher.accountId)) ||
  (watcher.profileId !== null && profileIds.includes(watcher.profileId));

/**
 * Chooses the clips to play at one point in watching a title, for one person: those switched on
 * whose rule covers the point, the title, the month and the person, in order or shuffled, and no
 * more than the server plays at once.
 *
 * @param asked - The clips, the settings, the moment, the title, the watcher, the month and a
 *   source of randomness.
 * @returns The clips in the order they play, each with whether this person may skip it.
 */
const choosePreRollClips = ({
  clips,
  settings,
  moment,
  title,
  watcher,
  month,
  random,
}: PreRollAsked): { id: string; isSkippable: boolean }[] => {
  const point = pointOf(moment, title.isEpisode);

  if (!settings.isOn || point === null) {
    return [];
  }

  const fallback = defaultPreRollRule(settings.playsBefore);

  return clips
    .map((clip) => ({ id: clip.id, rule: settings.rules[clip.id] ?? fallback }))
    .filter(
      ({ rule }) =>
        rule.isOn &&
        rule.points.includes(point) &&
        takesInTitle(rule, title) &&
        (rule.months.length === 0 || rule.months.includes(month)) &&
        (rule.accountIds.length + rule.profileIds.length === 0 ||
          names(rule.accountIds, rule.profileIds, watcher)) &&
        (rule.kids === "any" || (rule.kids === "only") === watcher.isKids),
    )
    .map((clip) => ({
      ...clip,
      place: settings.order === "shuffle" ? random() : clip.rule.position,
    }))
    .sort((one, other) => one.place - other.place)
    .slice(0, settings.most)
    .map(({ id, rule }) => ({
      id,
      isSkippable: !names(rule.unskippableAccountIds, rule.unskippableProfileIds, watcher),
    }));
};

export type { PreRollTitle, PreRollWatcher };

export { choosePreRollClips };
