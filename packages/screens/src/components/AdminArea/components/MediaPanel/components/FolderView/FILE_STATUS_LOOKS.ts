import type { BadgeTone } from "@ValenceLabs/core/components/Badge/Badge.types";
import type { FileStatus } from "@ValenceContracts/schemas/LibraryFiles";
import { t } from "@ValenceI18n/t";

const FILE_STATUS_LOOKS: Readonly<Record<FileStatus, { label: string; tone: BadgeTone }>> = {
  inLibrary: { label: t("common.inTheLibrary"), tone: "success" },
  unmatched: { label: t("screens.adminArea.mediaPanel.unmatched"), tone: "warning" },
  extra: { label: t("contracts.schemas.library.extra"), tone: "quiet" },
  leftOut: { label: t("screens.adminArea.folderView.excluded"), tone: "quiet" },
  sample: { label: t("contracts.schemas.library.sample"), tone: "quiet" },
  skipped: { label: t("screens.adminArea.preTranscodingCard.passedOver"), tone: "quiet" },
  unreadable: { label: t("screens.adminArea.mediaPanel.unreadable"), tone: "error" },
  notReadYet: { label: t("screens.adminArea.folderView.notReadYet"), tone: "quiet" },
  sidecar: { label: t("screens.adminArea.folderView.withItsVideo"), tone: "quiet" },
  orphaned: { label: t("screens.adminArea.folderView.itsVideoIsGone"), tone: "warning" },
  notAVideo: { label: t("screens.adminArea.folderView.notAVideo"), tone: "quiet" },
};

export { FILE_STATUS_LOOKS };
