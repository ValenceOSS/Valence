import type { AdminAlert } from '@ValenceContracts/schemas/AdminAlert';
import { ALERT_THRESHOLDS } from '@ValenceScreens/components/AdminArea/ALERT_THRESHOLDS';
import { t } from '@ValenceI18n/t';

type AlertChoice = {
  id: AdminAlert;
  title: string;
  description: string;
};

type AlertGroup = {
  title: string;
  alerts: readonly AlertChoice[];
};

const ALERT_GROUPS: readonly AlertGroup[] = [
  {
    title: t('common.requests'),
    alerts: [
      {
        id: 'requests',
        title: t('screens.adminArea.alertsPanel.requestsServiceUnreachable'),
        description: t(
          'screens.adminArea.alertsPanel.showsWhenTheServerCantReachTheRequestsService',
        ),
      },
      {
        id: 'requests-vpn',
        title: t('contracts.schemas.webhook.vPNDown'),
        description: t('screens.adminArea.alertsPanel.showsWhenTheVPNConnectionDrops'),
      },
      {
        id: 'requests-solver',
        title: t('screens.adminArea.alertsPanel.cloudflareSolverWontStart'),
        description: t('screens.adminArea.alertsPanel.showsWhenTheCloudflareSolverFailsToStart'),
      },
      {
        id: 'requests-indexers',
        title: t('screens.adminArea.alertsPanel.failingIndexers'),
        description: t('screens.adminArea.alertsPanel.showsWhenAnIndexerKeepsFailing'),
      },
    ],
  },
  {
    title: t('screens.adminArea.alertsPanel.mediaService'),
    alerts: [
      {
        id: 'transcoder',
        title: t('screens.adminArea.alertsPanel.mediaServiceUnreachable'),
        description: t('screens.adminArea.alertsPanel.showsWhenTheServerCantReachTheMediaService'),
      },
      {
        id: 'ffmpeg-version',
        title: t('screens.adminArea.alertsPanel.unsupportedFFmpeg'),
        description: t(
          'screens.adminArea.alertsPanel.showsWhenTheMediaServiceRunsAnUnsupportedFFmpeg',
        ),
      },
    ],
  },
  {
    title: t('common.playback'),
    alerts: [
      {
        id: 'playback-problems',
        title: t('screens.adminArea.alertsPanel.playbackErrors'),
        description: t('screens.adminArea.alertsPanel.showsWhenPlaybackStoppedWithAnError'),
      },
      {
        id: 'starved-sessions',
        title: t('screens.adminArea.alertsPanel.lowBuffer'),
        description: t('screens.adminArea.alertsPanel.showsWhenAStreamIsSecondsFromStalling'),
      },
    ],
  },
  {
    title: t('common.jobs'),
    alerts: [
      {
        id: 'failed-jobs',
        title: t('screens.adminArea.alertsPanel.failedJobs'),
        description: t('screens.adminArea.alertsPanel.showsWhenAJobFailedInTheLast24Hours'),
      },
      {
        id: 'stalled-jobs',
        title: t('screens.adminArea.alertsPanel.jobsThatAlwaysFail'),
        description: t('screens.adminArea.alertsPanel.showsWhenAKindOfJobFailsEveryTime'),
      },
    ],
  },
  {
    title: t('screens.adminArea.alertsPanel.serverResources'),
    alerts: [
      {
        id: 'memory',
        title: t('screens.adminArea.alertsPanel.lowMemory'),
        description: t('screens.adminArea.alertsPanel.showsWhenMemoryIsOverPercentFull', {
          percent: Math.round(ALERT_THRESHOLDS.memoryShare * 100).toString(),
        }),
      },
      {
        id: 'disk',
        title: t('screens.adminArea.alertsPanel.libraryDiskNearlyFull'),
        description: t('screens.adminArea.alertsPanel.showsWhenTheLibraryDiskIsOverPercentFull', {
          percent: Math.round(ALERT_THRESHOLDS.diskShare * 100).toString(),
        }),
      },
      {
        id: 'cpu',
        title: t('screens.adminArea.alertsPanel.highCPU'),
        description: t('screens.adminArea.alertsPanel.showsWhenTheCPUStaysAbovePercent', {
          percent: ALERT_THRESHOLDS.cpuPercent.toString(),
        }),
      },
      {
        id: 'encoder',
        title: t('screens.adminArea.alertsPanel.busyGPUEncoder'),
        description: t('screens.adminArea.alertsPanel.showsWhenTheGPUEncoderStaysAbovePercent', {
          percent: ALERT_THRESHOLDS.encoderPercent.toString(),
        }),
      },
      {
        id: 'artefacts',
        title: t('screens.adminArea.alertsPanel.previewsNotKept'),
        description: t('screens.adminArea.alertsPanel.showsWhenPreviewsAreLostOnRestart'),
      },
    ],
  },
  {
    title: t('common.libraries'),
    alerts: [
      {
        id: 'unreadable-libraries',
        title: t('screens.adminArea.alertsPanel.unreadableLibraries'),
        description: t('screens.adminArea.alertsPanel.showsWhenTheMediaServiceCantReadALibrary'),
      },
      {
        id: 'unscanned',
        title: t('screens.adminArea.alertsPanel.unscannedLibraries'),
        description: t('screens.adminArea.alertsPanel.showsWhenALibraryHasNeverBeenScanned'),
      },
      {
        id: 'no-libraries',
        title: t('screens.adminArea.alertsPanel.noLibraries'),
        description: t('screens.adminArea.alertsPanel.showsWhenTheServerHasNoLibraries'),
      },
      {
        id: 'no-catalogue-key',
        title: t('screens.adminArea.alertsPanel.noCatalogueKey'),
        description: t('screens.adminArea.alertsPanel.showsWhenNoCatalogueKeyIsSet'),
      },
      {
        id: 'musicbrainz',
        title: t('screens.adminArea.alertsPanel.musicBrainzServerUnreachable'),
        description: t('screens.adminArea.alertsPanel.showsWhenYourMusicBrainzServerCantBeReached'),
      },
    ],
  },
];

export type { AlertChoice, AlertGroup };

export { ALERT_GROUPS };
