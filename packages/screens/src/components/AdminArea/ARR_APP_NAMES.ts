import type { ArrAppKind } from "@ValenceContracts/schemas/ArrApp";
import { t } from "@ValenceI18n/t";

const ARR_APP_NAMES: Readonly<Record<ArrAppKind, string>> = {
  radarr: t("common.radarr"),
  sonarr: t("common.sonarr"),
  lidarr: t("common.lidarr"),
  prowlarr: t("common.prowlarr"),
};

export { ARR_APP_NAMES };
