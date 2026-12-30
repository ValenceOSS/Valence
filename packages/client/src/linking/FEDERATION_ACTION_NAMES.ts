import type { FederationAction } from "@ValenceContracts/schemas/LinkSharing";
import { t } from "@ValenceI18n/t";

const FEDERATION_ACTION_NAMES: Readonly<Record<FederationAction, string>> = {
  libraries: t("common.federationAction.libraries"),
  activity: t("common.federationAction.activity"),
  catalogue: t("common.federationAction.catalogue"),
  media: t("common.federationAction.media"),
  parties: t("common.federationAction.parties"),
  requests: t("common.federationAction.requests"),
  subtitles: t("common.federationAction.subtitles"),
};

export { FEDERATION_ACTION_NAMES };
