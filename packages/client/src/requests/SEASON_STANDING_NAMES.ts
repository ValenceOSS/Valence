import type { SeasonStanding } from "@ValenceContracts/schemas/MediaRequest";
import { t } from "@ValenceI18n/t";

const SEASON_STANDING_NAMES: Readonly<Record<SeasonStanding, string>> = {
  askable: t("client.requests.seasonStandingNames.notRequested"),
  requested: t("common.requested"),
  partly: t("common.partlyHere"),
  library: t("common.inTheLibrary"),
};

export { SEASON_STANDING_NAMES };
