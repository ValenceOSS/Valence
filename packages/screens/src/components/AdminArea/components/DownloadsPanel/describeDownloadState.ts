import { sayAgainIfAny } from '@ValenceI18n/sayAgainIfAny';
import { sayAgain } from '@ValenceI18n/sayAgain';
import { docsFor } from '@ValenceCore/functions/docsFor';
import type { QueuedDownload } from '@ValenceContracts/schemas/DownloadQueue';
import type { StateBadge } from '@ValenceClient/status/StateBadge';
import { STATUS_LOOK } from '@ValenceClient/status/STATUS_LOOK';
import { say } from '@ValenceI18n/say';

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
    case 'queued':
      return {
        ...STATUS_LOOK.queued,
        label: say('screens.downloadsPanel.describeDownloadState.downloadQueued'),
        detail:
          sayAgainIfAny(download.problem) ??
          (download.phase === 'local'
            ? say('screens.downloadsPanel.describeDownloadState.waitingToBeCopiedFromClient', {
                client: download.clientName,
              })
            : (download.sharerQueue ?? null) === null
              ? null
              : download.sharerQueue?.place === null || download.sharerQueue?.place === undefined
                ? say('screens.downloadsPanel.describeDownloadState.thePersonSharingItIsSending')
                : say('screens.downloadsPanel.describeDownloadState.itIsNumberPlaceInTheir', {
                    place: download.sharerQueue.place,
                  })),
      };
    case 'metadata':
      return download.seeds === 0
        ? {
            ...STATUS_LOOK.attention,
            label: say('screens.downloadsPanel.describeDownloadState.fetchingMetadata'),
            detail:
              sayAgainIfAny(download.problem) ??
              say('screens.downloadsPanel.describeDownloadState.nobodyIsSharingItYet'),
          }
        : {
            ...STATUS_LOOK.working,
            label: say('screens.downloadsPanel.describeDownloadState.fetchingMetadata'),
            detail:
              sayAgainIfAny(download.problem) ??
              say('screens.downloadsPanel.describeDownloadState.learningWhatFilesItHolds'),
          };
    case 'downloading':
      if (download.phase === 'local') {
        return {
          ...STATUS_LOOK.working,
          label: say('screens.downloadsPanel.describeDownloadState.copying'),
          detail:
            sayAgainIfAny(download.problem) ??
            say('screens.downloadsPanel.describeDownloadState.fromClientIntoTheDownloadFolder', {
              client: download.clientName,
            }),
        };
      }

      return {
        ...STATUS_LOOK.working,
        label: say('common.downloading'),
        detail:
          sayAgainIfAny(download.problem) ??
          (download.phase === 'remote'
            ? say('screens.downloadsPanel.describeDownloadState.onClient', {
                client: download.clientName,
              })
            : null),
      };
    case 'stalled':
      return {
        ...STATUS_LOOK.attention,
        label: say('common.stalled'),
        detail:
          sayAgainIfAny(download.problem) ??
          (download.protocol === 'torrent'
            ? say('screens.downloadsPanel.describeDownloadState.nobodyIsSendingIt')
            : say('screens.downloadsPanel.describeDownloadState.nothingIsArriving')),
      };
    case 'paused':
      return {
        label: say('common.paused'),
        tone: 'quiet',
        detail: download.problem === null ? null : sayAgain(download.problem),
      };
    case 'processing':
      return {
        ...STATUS_LOOK.working,
        label: say('screens.downloadsPanel.describeDownloadState.finishing'),
        detail:
          download.protocol === 'usenet'
            ? say('screens.downloadsPanel.describeDownloadState.checkingAndUnpacking')
            : say('screens.downloadsPanel.describeDownloadState.checking'),
      };
    case 'done':
      if (download.filedInto !== null) {
        return {
          ...STATUS_LOOK.done,
          detail: say('screens.downloadsPanel.describeDownloadState.filedIntoFiledInto', {
            filedInto: download.filedInto,
          }),
        };
      }

      if (download.filing === 'importing') {
        const placing = download.filingProgress;

        return {
          ...STATUS_LOOK.working,
          label: say('common.filing'),
          detail:
            placing === null
              ? say('screens.downloadsPanel.describeDownloadState.checkingItsFilesBeforeImporting')
              : say(
                  placing.how === 'copying'
                    ? 'screens.downloadsPanel.describeDownloadState.copyingNameIntoFolder'
                    : placing.how === 'moving'
                      ? 'screens.downloadsPanel.describeDownloadState.movingNameIntoFolder'
                      : 'screens.downloadsPanel.describeDownloadState.linkingNameIntoFolder',
                  { name: placing.name, folder: placing.into },
                ),
        };
      }

      if (download.filing === 'waiting') {
        return {
          ...STATUS_LOOK.queued,
          label: say('screens.downloadsPanel.describeDownloadState.importQueued'),
          detail: say('screens.downloadsPanel.describeDownloadState.waitingItsTurnToImport'),
        };
      }

      return download.filingProblem === null
        ? {
            ...STATUS_LOOK.done,
            detail: download.problem === null ? null : sayAgain(download.problem),
          }
        : {
            ...STATUS_LOOK.attention,
            label: say('screens.importWizard.arrImportStep.notBroughtAcross'),
            detail: sayAgain(download.filingProblem),
            help: docsFor(download.filingProblemCode),
          };
    case 'failed':
      return {
        ...STATUS_LOOK.failed,
        detail: sayAgainIfAny(download.problem) ?? say('common.itFailed'),
        help: docsFor(download.problemCode),
      };
  }
};

export { describeDownloadState };
