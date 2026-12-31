import { translateMessageIfAny } from "@ValenceI18n/translateMessageIfAny";
import { translateMessage } from "@ValenceI18n/translateMessage";
import { t } from "@ValenceI18n/t";
import { docsFor } from "@ValenceCore/functions/docsFor";
import type { QueuedDownload } from "@ValenceContracts/schemas/DownloadQueue";
import type { StateBadge } from "@ValenceClient/status/StateBadge";
import { STATUS_LOOK } from "@ValenceClient/status/STATUS_LOOK";

/**
 * Says how a download is, as a badge and the line beneath it, with the client's own reason
 * wherever it gave one — and once it has finished, whether it is being imported or waiting in line
 * to be, where it was filed, or why it could not be. A
 * download a plugin's client fetches is said to be on that client's service until it is ready,
 * and then to be copying here.
 *
 * @param download - The download.
 * @returns The badge's words and tone, and the reason where there is one.
 */
const describeDownloadState = (download: QueuedDownload): StateBadge => {
  switch (download.state) {
    case "queued":
      return {
        ...STATUS_LOOK.queued,
        label: t("screens.downloadsPanel.describeDownloadState.downloadQueued"),
        detail:
          translateMessageIfAny(download.problem) ??
          (download.phase === "local"
            ? t("screens.downloadsPanel.describeDownloadState.waitingToBeCopiedFromClient", {
                client: download.clientName,
              })
            : (download.sharerQueue ?? null) === null
              ? null
              : download.sharerQueue?.place === null || download.sharerQueue?.place === undefined
                ? t("screens.downloadsPanel.describeDownloadState.thePersonSharingItIsSending")
                : t("screens.downloadsPanel.describeDownloadState.itIsNumberPlaceInTheir", {
                    place: download.sharerQueue.place,
                  })),
      };
    case "metadata":
      return download.seeds === 0
        ? {
            ...STATUS_LOOK.attention,
            label: t("screens.downloadsPanel.describeDownloadState.fetchingMetadata"),
            detail:
              translateMessageIfAny(download.problem) ??
              t("screens.downloadsPanel.describeDownloadState.nobodyIsSharingItYet"),
          }
        : {
            ...STATUS_LOOK.working,
            label: t("screens.downloadsPanel.describeDownloadState.fetchingMetadata"),
            detail:
              translateMessageIfAny(download.problem) ??
              t("screens.downloadsPanel.describeDownloadState.learningWhatFilesItHolds"),
          };
    case "downloading":
      if (download.phase === "local") {
        return {
          ...STATUS_LOOK.working,
          label: t("screens.downloadsPanel.describeDownloadState.copying"),
          detail:
            translateMessageIfAny(download.problem) ??
            t("screens.downloadsPanel.describeDownloadState.fromClientIntoTheDownloadFolder", {
              client: download.clientName,
            }),
        };
      }

      return {
        ...STATUS_LOOK.working,
        label: t("common.downloading"),
        detail:
          translateMessageIfAny(download.problem) ??
          (download.phase === "remote"
            ? t("screens.downloadsPanel.describeDownloadState.onClient", {
                client: download.clientName,
              })
            : null),
      };
    case "stalled":
      return {
        ...STATUS_LOOK.attention,
        label: t("common.stalled"),
        detail:
          translateMessageIfAny(download.problem) ??
          (download.protocol === "torrent"
            ? t("screens.downloadsPanel.describeDownloadState.nobodyIsSendingIt")
            : t("screens.downloadsPanel.describeDownloadState.nothingIsArriving")),
      };
    case "paused":
      return {
        label: t("common.paused"),
        tone: "quiet",
        detail: download.problem === null ? null : translateMessage(download.problem),
      };
    case "processing":
      return {
        ...STATUS_LOOK.working,
        label: t("screens.downloadsPanel.describeDownloadState.finishing"),
        detail:
          download.protocol === "usenet"
            ? t("screens.downloadsPanel.describeDownloadState.checkingAndUnpacking")
            : t("screens.downloadsPanel.describeDownloadState.checking"),
      };
    case "done":
      if (download.filedInto !== null) {
        return {
          ...STATUS_LOOK.done,
          detail: t("screens.downloadsPanel.describeDownloadState.filedIntoFiledInto", {
            filedInto: download.filedInto,
          }),
        };
      }

      if (download.filing === "importing") {
        const placing = download.filingProgress;

        return {
          ...STATUS_LOOK.working,
          label: t("common.filing"),
          detail:
            placing === null
              ? t("screens.downloadsPanel.describeDownloadState.checkingItsFilesBeforeImporting")
              : t(
                  placing.how === "copying"
                    ? "screens.downloadsPanel.describeDownloadState.copyingNameIntoFolder"
                    : placing.how === "moving"
                      ? "screens.downloadsPanel.describeDownloadState.movingNameIntoFolder"
                      : "screens.downloadsPanel.describeDownloadState.linkingNameIntoFolder",
                  { name: placing.name, folder: placing.into },
                ),
        };
      }

      if (download.filing === "waiting") {
        return {
          ...STATUS_LOOK.queued,
          label: t("screens.downloadsPanel.describeDownloadState.importQueued"),
          detail: t("screens.downloadsPanel.describeDownloadState.waitingItsTurnToImport"),
        };
      }

      return download.filingProblem === null
        ? {
            ...STATUS_LOOK.done,
            detail: download.problem === null ? null : translateMessage(download.problem),
          }
        : {
            ...STATUS_LOOK.attention,
            label: t("screens.importWizard.arrImportStep.notBroughtAcross"),
            detail: translateMessage(download.filingProblem),
            help: docsFor(download.filingProblemCode),
          };
    case "failed":
      return {
        ...STATUS_LOOK.failed,
        detail: translateMessageIfAny(download.problem) ?? t("common.itFailed"),
        help: docsFor(download.problemCode),
      };
  }
};

export { describeDownloadState };
