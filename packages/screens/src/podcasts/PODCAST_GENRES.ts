import { t } from "@ValenceI18n/t";
import type { PodcastGenre } from "@ValenceContracts/schemas/PodcastGenre";

const PODCAST_GENRES: readonly { id: PodcastGenre; label: string }[] = [
  { id: "1303", label: t("screens.radio.genres.comedy") },
  { id: "1489", label: t("screens.adminArea.announcementCard.news") },
  { id: "1488", label: t("screens.podcasts.genres.trueCrime") },
  { id: "1324", label: t("screens.podcasts.genres.societyAndCulture") },
  { id: "1487", label: t("common.history") },
  { id: "1545", label: t("screens.radio.genres.sport") },
  { id: "1321", label: t("screens.podcasts.genres.business") },
  { id: "1512", label: t("screens.podcasts.genres.healthAndFitness") },
  { id: "1309", label: t("screens.podcasts.genres.tvAndFilm") },
  { id: "1533", label: t("screens.podcasts.genres.science") },
  { id: "1301", label: t("screens.podcasts.genres.arts") },
  { id: "1304", label: t("screens.podcasts.genres.education") },
  { id: "1310", label: t("common.music") },
  { id: "1318", label: t("screens.podcasts.genres.technology") },
  { id: "1502", label: t("screens.podcasts.genres.leisure") },
  { id: "1483", label: t("screens.podcasts.genres.fiction") },
  { id: "1314", label: t("screens.podcasts.genres.religionAndSpirituality") },
  { id: "1305", label: t("screens.podcasts.genres.kidsAndFamily") },
  { id: "1511", label: t("screens.podcasts.genres.government") },
];

export { PODCAST_GENRES };
