import type { MediaRequestState } from "@ValenceContracts/schemas/MediaRequest";
import { t } from "@ValenceI18n/t";

const REQUEST_STATE_NAMES: Readonly<Record<MediaRequestState, string>> = {
  awaitingApproval: t("client.requests.nameTheStanding.waitingForApproval"),
  refused: t("common.refused"),
  waiting: t("common.requested"),
  wanted: t("client.requests.titleStatusNames.missing"),
  searching: t("common.searching"),
  chosen: t("common.downloading"),
  downloading: t("common.downloading"),
  filing: t("common.filing"),
  filed: t("common.filing"),
  available: t("common.inTheLibrary"),
  failed: t("common.failed"),
};

export { REQUEST_STATE_NAMES };
