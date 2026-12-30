import type { TitleStatus } from "@ValenceContracts/schemas/AdminCatalogue";
import { t } from "@ValenceI18n/t";

const TITLE_STATUS_NAMES: Readonly<Record<TitleStatus, string>> = {
  library: t("common.available"),
  downloading: t("common.downloading"),
  queued: t("common.waiting"),
  missing: t("common.notFound"),
  toApprove: t("client.requests.titleStatusNames.toApprove"),
  failed: t("common.failed"),
  gone: t("client.requests.titleStatusNames.filesMissing"),
  notFollowed: t("client.requests.titleStatusNames.notFollowed"),
};

export { TITLE_STATUS_NAMES };
