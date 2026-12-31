import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { describePicture } from "@ValenceClient/library/describePicture";
import { t } from "@ValenceI18n/t";
import type { MediaTitle } from "@ValenceScreens/components/AdminArea/components/MediaPanel/MediaTitle.types";

/**
 * Says what a row is at a glance, beneath its name: how long and how sharp a film or an episode
 * is, how many seasons and episodes of a series are on the disk, or how many episodes a season has.
 *
 * @param title - The title.
 * @returns The line to show.
 */
const describeTitle = (title: MediaTitle): string => {
  const editions = title.row === undefined ? title.parts.length : title.row.versions + 1;
  const episodes = title.row?.episodes ?? title.episodes.length;

  if (title.kind === "film" && editions > 1) {
    return t("common.count.editions", { count: editions });
  }

  if (title.kind === "episode" && title.parts.length > 0) {
    return `${formatDuration(title.lead.durationSeconds)} · ${t("common.count.editions", { count: title.parts.length })}`;
  }

  if (title.kind === "season") {
    return t("common.count.episodes", { count: title.episodes.length });
  }

  if (title.kind === "series") {
    const total = title.row?.episodeTotal ?? null;

    return `${t("common.count.seasons", { count: title.seasons })} · ${
      total === null || total < episodes
        ? t("common.count.episodes", { count: episodes })
        : t("screens.adminArea.describeTitle.count.haveOfEpisodes", {
            have: episodes.toLocaleString(),
            count: total,
          })
    }`;
  }

  return [
    formatDuration(title.lead.durationSeconds),
    describePicture(title.lead),
    title.lead.videoCodec.toUpperCase(),
  ]
    .filter((part) => part !== null && part !== "")
    .join(" · ");
};

export { describeTitle };
