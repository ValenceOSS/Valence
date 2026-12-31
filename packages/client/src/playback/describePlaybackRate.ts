import { t } from "@ValenceI18n/t";

/**
 * How fast something plays, as a player's settings name it.
 *
 * @param rate - How fast, one being as it was made.
 * @returns "Normal", or the rate with an x after it.
 */
const describePlaybackRate = (rate: number): string =>
  rate === 1 ? t("common.normal") : `${rate.toString()}x`;

export { describePlaybackRate };
