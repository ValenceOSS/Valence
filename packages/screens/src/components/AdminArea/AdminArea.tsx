import { isBookKind } from '@ValenceContracts/functions/isBookKind';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import { WhatsNewInValence } from '@ValenceScreens/components/AdminArea/components/WhatsNewInValence/WhatsNewInValence';
import { WorkUnderWay } from '@ValenceScreens/components/AdminArea/components/WorkUnderWay/WorkUnderWay';
import { sayAgainIfAny } from '@ValenceI18n/sayAgainIfAny';
import { Icon } from '@ValenceUI/Icon';
import { TriangleAlert as TriangleAlertIcon } from '@keyline-icons/react/fill';
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { motion } from 'motion/react';
import { Button } from '@ValenceUI/Button';
import { TabPanel } from '@ValenceUI/TabPanel';
import { EncodingSettings } from './components/EncodingSettings/EncodingSettings';
import { SettingsPanel } from './components/SettingsPanel/SettingsPanel';
import { ArtistRequestsCard } from './components/ArtistRequestsCard/ArtistRequestsCard';
import { RequestPageCard } from './components/RequestPageCard/RequestPageCard';
import { AlertsPanel } from './components/AlertsPanel/AlertsPanel';
import { AnnouncementCard } from './components/AnnouncementCard/AnnouncementCard';
import { EmailCard } from './components/EmailCard/EmailCard';
import { LiveTvPanel } from '@ValenceScreens/components/AdminArea/components/LiveTvPanel/LiveTvPanel';
import { StoragePanel } from '@ValenceScreens/components/AdminArea/components/StoragePanel/StoragePanel';
import { SubtitlesCard } from '@ValenceScreens/components/AdminArea/components/SubtitlesCard/SubtitlesCard';
import { WatchHistoryCard } from '@ValenceScreens/components/AdminArea/components/WatchHistoryCard/WatchHistoryCard';
import { ActivityPanel } from './components/ActivityPanel/ActivityPanel';
import { ObservabilityPage } from '@ValenceScreens/components/ObservabilityPage/ObservabilityPage';
import { LibrariesPanel } from './components/LibrariesPanel/LibrariesPanel';
import { EncodingPanel } from './components/EncodingPanel/EncodingPanel';
import { KeptCopiesDialog } from './components/KeptCopiesDialog/KeptCopiesDialog';
import { PreTranscodingCard } from './components/PreTranscodingCard/PreTranscodingCard';
import { AudiobookMatchDialog } from '@ValenceScreens/components/AdminArea/components/AudiobookMatchDialog/AudiobookMatchDialog';
import type { CatalogueAddress } from '@ValenceScreens/components/AdminArea/components/CataloguePanel/CatalogueAddress.types';
import type { KeptCopiesSubject } from './components/KeptCopiesDialog/KeptCopiesDialog.types';
import { MediaTab } from './components/MediaTab/MediaTab';
import { ReencodeDialog } from '@ValenceScreens/components/ReencodeDialog/ReencodeDialog';
import { ReencodeReview } from '@ValenceScreens/components/ReencodeReview/ReencodeReview';
import {
  cancelReencode,
  confirmReencode,
  fetchReencodeEstimate,
  rejectReencode,
  startReencodes,
} from '@ValenceClient/admin/fetchReencodes';
import { FixMatchDialog } from '@ValenceScreens/components/AdminArea/components/FixMatchDialog/FixMatchDialog';
import { ArtworkPicker } from './components/ArtworkPicker/ArtworkPicker';
import type { ArtworkSubject } from './components/ArtworkPicker/ArtworkPicker.types';
import { CorrectionPicker } from '@ValenceScreens/components/AdminArea/components/CorrectionPicker/CorrectionPicker';
import { PosterMatchList } from '@ValenceScreens/components/AdminArea/components/PosterMatchList/PosterMatchList';
import { MusicMatchList } from '@ValenceScreens/components/AdminArea/components/MusicMatchList/MusicMatchList';
import {
  correctAlbum,
  correctBook,
  forgetAlbumCorrection,
  forgetBookCorrection,
  searchAlbumMatches,
  searchBookMatches,
} from '@ValenceClient/admin/fetchCorrections';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import type { Book } from '@ValenceContracts/schemas/Book';
import type { BookMatch } from '@ValenceContracts/schemas/BookMatch';
import type { MusicAlbum } from '@ValenceContracts/schemas/Music';
import type { MusicCatalogueHit } from '@ValenceContracts/schemas/MediaRequest';
import { PreviewMomentPicker } from '@ValenceScreens/components/PreviewMomentPicker/PreviewMomentPicker';
import { ChapterTitlesDialog } from './components/ChapterTitlesDialog/ChapterTitlesDialog';
import { OverviewPanel } from './components/OverviewPanel/OverviewPanel';
import { RolesPanel } from './components/RolesPanel/RolesPanel';
import { WebhooksPanel } from './components/WebhooksPanel/WebhooksPanel';
import { LinkedServersPanel } from './components/LinkedServersPanel/LinkedServersPanel';
import { PluginsPanel } from './components/PluginsPanel/PluginsPanel';
import { ImportWizard } from '@ValenceScreens/components/ImportWizard/ImportWizard';
import { SharesPanel } from './components/SharesPanel/SharesPanel';
import { StatisticsPanel } from './components/StatisticsPanel/StatisticsPanel';
import { AuditPanel } from './components/AuditPanel/AuditPanel';
import { BackupsPanel } from './components/BackupsPanel/BackupsPanel';
import { UpdatesPanel } from './components/UpdatesPanel/UpdatesPanel';
import {
  changeWebhook,
  createWebhook,
  deleteWebhook,
  redeliverWebhook,
  setWebhookEnabled,
  testWebhook,
} from '@ValenceClient/admin/fetchWebhooks';
import { AccountsPanel } from './components/AccountsPanel/AccountsPanel';
import { fadeVariants, groupVariants, stillTransition } from '@ValenceUI/animations/reveal';
import {
  watchMonitor,
  watchActiveSessions,
  stopSession,
  pauseSession,
  messageSession,
  resumeSession,
  addJobTrigger,
  removeJobTrigger,
} from '@ValenceClient/admin/fetchAdmin';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FormattedNumber } from '@ValenceUI/FormattedNumber';
import { TrendChart } from '@ValenceUI/TrendChart';
import { FormattedBytes } from '@ValenceScreens/components/FormattedBytes/FormattedBytes';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { adminQueries } from '@ValenceClient/query/adminQueries';
import { sessionQueries } from '@ValenceClient/query/sessionQueries';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { useKeptAnswers } from '@ValenceClient/query/useKeptAnswers';
import { useLookAgainWhenShown } from '@ValenceClient/query/useLookAgainWhenShown';
import { freshnessOf } from '@ValenceClient/query/freshnessOf';
import { StatStrip } from './components/StatStrip/StatStrip';
import { ProcessorInfo } from './components/ProcessorInfo/ProcessorInfo';
import { NetworkInfo } from './components/NetworkInfo/NetworkInfo';
import { speedsOf } from './components/DownloadsPanel/speedsOf';
import { Sentence } from '@ValenceScreens/components/Sentence/Sentence';
import { MemoryInfo } from './components/MemoryInfo/MemoryInfo';
import { EngineGraphs } from '@ValenceScreens/components/AdminArea/components/EngineGraphs/EngineGraphs';
import type { EngineReading } from '@ValenceScreens/components/AdminArea/components/EngineGraphs/EngineGraphs.types';
import { DriveList } from './components/DriveList/DriveList';
import { DeviceLoadList } from './components/DeviceLoadList/DeviceLoadList';
import { isSpreadingStreams } from './isSpreadingStreams';
import { InfoRow } from '@ValenceUI/InfoRow';
import { InfoNote } from '@ValenceUI/InfoNote';
import type { LoadReading } from './components/OverviewPanel/components/LoadChart/LoadChart.types';
import { LOAD_COLOURS } from './components/OverviewPanel/components/LoadChart/LOAD_COLOURS';
import { bucketReadings } from './components/OverviewPanel/components/LoadChart/bucketReadings';
import { ConcernsBell } from './components/ConcernsBell/ConcernsBell';
import { AdminSetupGuide } from './components/AdminSetupGuide/AdminSetupGuide';
import {
  hasBeenTakenToSetup,
  hideSetupGuide,
  isSetupGuideHidden,
  markTakenToSetup,
} from './setupGuidePreference';
import { collectConcerns } from './collectConcerns';
import { concernKey } from './concernKey';
import { readDismissedConcerns, saveDismissedConcerns } from './dismissedConcerns';
import { standingDismissals } from './standingDismissals';
import { memoryEnvelope } from './memoryEnvelope';
import { libraryDisk } from './libraryDisk';
import { describeGraphics } from './describeGraphics';
import { describeFfmpeg } from './describeFfmpeg';
import { describeAcceleration } from './describeAcceleration';
import { describeChains } from './describeChains';
import { describeToneMapping } from './describeToneMapping';
import {
  watchJob,
  subscribe as subscribeToScans,
  getSnapshot as getScanSnapshot,
  startScan,
  startScanAll,
  startResetAll,
  startRegeneratePreviews,
  runDefinedJob,
  runDefinedJobAll,
  clearPartsOfAll,
  stopJobs,
} from './scanCoordinator';
import { followRunningJobs } from './followRunningJobs';
import { usePageIsShown } from '@ValenceScreens/visibility/usePageIsShown';
import {
  failureOfAnswer,
  failureOfMissing,
  failureOfRefusal,
} from '@ValenceScreens/admin/failureOf';
import { tellOutcome } from '@ValenceScreens/admin/tellOutcome';
import { signOutSession } from '@ValenceClient/admin/fetchAccountSessions';
import type { Library, MediaSummary } from '@ValenceContracts/schemas/Library';
import type {
  Reencode,
  ReencodeEstimate,
  ReencodeSettings,
} from '@ValenceContracts/schemas/Reencode';
import type { JobSchedules, ScheduleTrigger } from '@ValenceClient/admin/fetchAdmin';
import type { CreatedWebhook } from '@ValenceClient/admin/fetchWebhooks';
import { ADMIN_PANELS } from '@ValenceScreens/components/AdminArea/adminSections';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { RequestsPanel } from './components/RequestsPanel/RequestsPanel';
import { ArrAppsPanel } from './components/ArrAppsPanel/ArrAppsPanel';
import { SeerrCard } from './components/SeerrCard/SeerrCard';
import { IndexersPanel } from './components/IndexersPanel/IndexersPanel';
import { CataloguePanel } from '@ValenceScreens/components/AdminArea/components/CataloguePanel/CataloguePanel';
import { ProfilesPanel } from '@ValenceScreens/components/AdminArea/components/ProfilesPanel/ProfilesPanel';
import { DownloadsPanel } from '@ValenceScreens/components/AdminArea/components/DownloadsPanel/DownloadsPanel';
import type { AdminAreaProps } from './AdminArea.types';
import type { ObservabilitySearch } from '@ValenceClient/admin/ObservabilitySearchSchema';
import type { LibraryPart } from '@ValenceContracts/schemas/LibraryPart';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const HISTORY_LENGTH = 60;

const CATALOGUE_AT_FIRST: CatalogueAddress = { tab: 'films', title: null };

const RECENT_READINGS = 48;

const RECENT_SPAN_MS = 24 * 60 * 60 * 1000;

/**
 * Listens for nothing, for while the page is hidden: what is running is read again once it is shown.
 *
 * @returns How to stop, which does nothing.
 */
const stayStill = (): (() => void) => () => {};

/**
 * The server as the person running it sees it: the dashboard, what is being watched, the libraries
 * and what they hold, the jobs, the settings and the webhooks. Owns the polling that keeps all of it
 * current and the state that outlives any one panel, so that moving between panels neither restarts
 * a scan's tracking nor refetches everything.
 *
 * Which panel is open, and which job's schedule within it, are held above this component rather than
 * inside it, so that both are places the browser's address can name and return to.
 *
 * @param historyLength - How many readings to keep for the graphs.
 * @param panel - Which panel is open, which the dialog around this holds.
 * @param onPanel - Told which panel to open, and what to narrow it to where that was said.
 * @param mediaTitle - The title the address says to open in Media.
 * @param onMediaTitle - Called with the title opened in Media, or null on going back.
 * @param mediaPlace - Which tab, season and episode of the title open in Media the address says.
 * @param onMediaPlace - Called with where the title open in Media has moved to.
 * @param webhook - The webhook the address says to open.
 * @param onWebhook - Called with the webhook opened, or null on going back.
 * @param linkedServer - The linked server the address says to open.
 * @param onLinkedServer - Called with the linked server opened, or null on going back.
 * @param initialJob - The job whose schedule to open, where the address named one.
 * @param observability - What the address says the jobs and logs page is showing and narrowed to.
 * @param onObservabilityChange - Called with each change to it, to write into the address.
 * @param onJobChange - Called with the job whose schedule was opened, or null on going back.
 * @param folder - The folder the address says to open in Media's folder view.
 * @param onOpenFolder - Called with a folder to open in Media's folder view.
 * @param mediaView - Whether Media shows its titles or its folders, as the address says.
 * @param onMediaView - Called with which Media is to show.
 * @param mediaList - Which library Media lists, and how it is searched, filtered and sorted, as
 *   the address says.
 * @param onMediaList - Called with how Media's list has changed.
 * @param onMediaFolder - Called with the folder Media's folder view has open.
 * @param catalogue - The Catalogue's tab and the title open in it, as the address says them.
 * @param onCatalogue - Called with a change to either, to write into the address.
 */
const AdminArea = ({
  historyLength = HISTORY_LENGTH,
  panel,
  onPanel,
  mediaTitle = null,
  onMediaTitle,
  mediaPlace,
  onMediaPlace,
  webhook = null,
  onWebhook,
  linkedServer = null,
  onLinkedServer,
  initialJob,
  observability,
  onObservabilityChange,
  onJobChange,
  folder = null,
  mediaView,
  onMediaView,
  mediaList,
  onMediaList,
  onMediaFolder,
  onOpenFolder,
  catalogue = CATALOGUE_AT_FIRST,
  onCatalogue,
}: AdminAreaProps) => {
  const cache = useQueryClient();
  const isShown = usePageIsShown();

  const readTheLibraryAgain = (): void => {
    void cache.invalidateQueries({ queryKey: libraryQueries.key });
    void cache.invalidateQueries({ queryKey: adminQueries.key });
    void cache.invalidateQueries({ queryKey: requestsQueries.key });
  };

  useKeptAnswers();

  const [readings, setReadings] = useState<LoadReading[]>([]);
  const history = useMemo(() => readings.map((reading) => reading.systemCpuPercent), [readings]);
  const storedHistory = useQuery({ ...adminQueries.resourceHistory('24h'), enabled: isShown });
  const recent = useMemo(() => {
    const since = Date.now() - RECENT_SPAN_MS;
    const stored = (storedHistory.data ?? []).filter((sample) => sample.atMs >= since);
    const firstLive = readings[0]?.atMs ?? Number.POSITIVE_INFINITY;
    const kept = bucketReadings(
      [...stored.filter((sample) => sample.atMs < firstLive), ...readings],
      RECENT_READINGS,
    );
    const received = kept.map((reading) => reading.networkReceivedBytesPerSecond ?? null);
    const sent = kept.map((reading) => reading.networkSentBytesPerSecond ?? null);

    return {
      processor: kept.map((reading) => reading.systemCpuPercent),
      memory: kept.map((reading) =>
        reading.systemMemoryTotalBytes <= 0
          ? null
          : (reading.systemMemoryUsedBytes / reading.systemMemoryTotalBytes) * 100,
      ),
      graphics: kept.map((reading) => reading.gpuPercent ?? null),
      storage: kept.map((reading) => reading.mediaUsedBytes ?? null),
      storageCeiling: Math.max(1, ...kept.map((reading) => reading.mediaTotalBytes ?? 0)),
      received,
      sent,
      networkCeiling:
        Math.max(1, ...received.map((value) => value ?? 0), ...sent.map((value) => value ?? 0)) *
        1.2,
    };
  }, [readings, storedHistory.data]);
  const [encoderHistory, setEncoderHistory] = useState<number[]>([]);
  const [engineHistory, setEngineHistory] = useState<readonly EngineReading[]>([]);
  const [viewingJobKind, setViewingJobKind] = useState<string | null>(initialJob ?? null);
  const [correcting, setCorrecting] = useState<MediaSummary | null>(null);
  const [dressing, setDressing] = useState<ArtworkSubject | null>(null);
  const [correctingAlbum, setCorrectingAlbum] = useState<MusicAlbum | null>(null);
  const [correctingBook, setCorrectingBook] = useState<Book | null>(null);
  const hasChapterTitles = useServerHas('chapters.titles') === true;
  const [editingChapters, setEditingChapters] = useState<Book | null>(null);
  const [choosingMoment, setChoosingMoment] = useState<MediaSummary | null>(null);
  const chosenDetail = useQuery(libraryQueries.detail(choosingMoment?.id ?? null));
  const {
    progress: scanProgress,
    isScanningAll,
    isResettingAll,
  } = useSyncExternalStore(isShown ? subscribeToScans : stayStill, getScanSnapshot);
  const [createdWebhook, setCreatedWebhook] = useState<CreatedWebhook | null>(null);
  const [openHistoryId, setOpenHistoryId] = useState<string | null>(null);

  const [busyClientId, setBusyClientId] = useState<string | null>(null);
  const [isChoosingReencode, setIsChoosingReencode] = useState(false);
  const [reencodeStartsWith, setReencodeStartsWith] = useState<readonly MediaSummary[]>([]);
  const [showingCopies, setShowingCopies] = useState<KeptCopiesSubject | null>(null);
  const chooseToReencode = useCallback((items: readonly MediaSummary[]) => {
    setReencodeStartsWith(items);
    setIsChoosingReencode(true);
  }, []);
  const showCopies = useCallback((item: MediaSummary, name: string) => {
    setShowingCopies({ mediaId: item.id, name });
  }, []);
  const [reviewing, setReviewing] = useState<Reencode | null>(null);
  const [reencodeEstimate, setReencodeEstimate] = useState<ReencodeEstimate | null>(null);
  const [isWeighingReencode, setIsWeighingReencode] = useState(false);

  const askedOverview = useQuery(adminQueries.overview());
  const askedLibraries = useQuery(libraryQueries.all());
  const askedProfiles = useQuery(requestsQueries.profiles());
  const askedSessions = useQuery(adminQueries.sessions());
  const askedJobs = useQuery(adminQueries.jobs());
  const askedSchedules = useQuery(adminQueries.schedules());
  const askedMonitor = useQuery(adminQueries.monitor());
  const askedDevices = useQuery({ ...adminQueries.transcodeDevices(), enabled: isShown });
  const askedRequests = useQuery(requestsQueries.availability());
  const hasRequests = askedRequests.data?.isEnabled ?? false;
  const askedRequestsOverview = useQuery(requestsQueries.overview(hasRequests));
  const askedArrApps = useQuery(requestsQueries.arrApps(hasRequests));
  const askedRecentFailures = useQuery(adminQueries.recentFailures());

  const overview = askedOverview.data ?? null;
  const monitor = askedMonitor.data ?? null;
  const [dismissedConcerns, setDismissedConcerns] = useState(readDismissedConcerns);
  const [isSetupHidden, setIsSetupHidden] = useState(isSetupGuideHidden);

  const libraries = useMemo(() => askedLibraries.data ?? [], [askedLibraries.data]);

  const libraryIds = useMemo(() => libraries.map((library) => library.id), [libraries]);
  const isMediaShowing = panel === 'media' || isChoosingReencode;

  const askedEveryFile = useQuery({
    ...adminQueries.everyFile(libraryIds),
    enabled: isMediaShowing && libraryIds.length > 0,
  });

  const askedReencodes = useQuery(adminQueries.reencodes());
  const isLookingAtReencodes = useLookAgainWhenShown(panel === 'encoding', [
    adminQueries.reencodes().queryKey,
  ]);

  const askedPermissions = useQuery(sessionQueries.permissions());
  const mayDeleteMedia =
    askedPermissions.data?.isAdministrator === true ||
    (askedPermissions.data?.permissions.includes('media.delete') ?? false);
  const maySignDevicesOut =
    askedPermissions.data?.isAdministrator === true ||
    (askedPermissions.data?.permissions.includes('account.manage') ?? false);

  const everyFile = askedEveryFile.data ?? [];
  const reencodes = askedReencodes.data ?? [];
  const sessions = askedSessions.data ?? [];
  const jobDefinitions = useMemo(() => askedJobs.data ?? [], [askedJobs.data]);

  const jobSchedules = useMemo(
    () =>
      new Map((askedSchedules.data?.schedules ?? []).map((entry) => [entry.kind, entry.triggers])),
    [askedSchedules.data],
  );

  const jobsTimezone = askedSchedules.data?.timezone ?? null;

  const askedWebhooks = useQuery({
    ...adminQueries.webhooks(),
    enabled: panel === 'webhooks',
  });

  const webhooks = askedWebhooks.data ?? [];

  const askedWebhookAccounts = useQuery({
    ...adminQueries.accounts(),
    enabled: panel === 'webhooks',
  });

  const askedWebhookProfiles = useQuery({
    ...profileQueries.everyone(),
    enabled: panel === 'webhooks',
  });

  const webhookAccounts = useMemo(
    () => (askedWebhookAccounts.data ?? []).map((one) => ({ id: one.id, label: one.name })),
    [askedWebhookAccounts.data],
  );

  const webhookProfiles = useMemo(
    () => (askedWebhookProfiles.data ?? []).map((one) => ({ id: one.id, label: one.name })),
    [askedWebhookProfiles.data],
  );

  const askedDeliveries = useQuery(adminQueries.deliveries(openHistoryId));

  const deliveries = openHistoryId === null ? [] : (askedDeliveries.data ?? []);
  const isHistoryLoading = openHistoryId !== null && askedDeliveries.isPending;

  const unreachable = useMemo(() => {
    const readings = {
      overview: askedOverview.isError,
      media: askedEveryFile.isError,
      monitor: askedMonitor.isError,
      libraries: askedLibraries.isError,
      sessions: askedSessions.isError,
      jobs: askedJobs.isError,
      schedules: askedSchedules.isError,
    };

    return new Set(
      Object.entries(readings)
        .filter(([, failed]) => failed)
        .map(([name]) => name),
    );
  }, [
    askedOverview.isError,
    askedEveryFile.isError,
    askedMonitor.isError,
    askedLibraries.isError,
    askedSessions.isError,
    askedJobs.isError,
    askedSchedules.isError,
  ]);

  const showPanel = useCallback(
    (next: string, search?: ObservabilitySearch) => {
      const found = ADMIN_PANELS.find((candidate) => candidate.id === next);

      if (found === undefined) {
        return;
      }

      if (search === undefined) {
        onPanel(found.id);
      } else {
        onPanel(found.id, search);
      }
      setViewingJobKind(null);
    },
    [onPanel],
  );

  const loadAll = useCallback(async () => {
    await Promise.all([
      cache.invalidateQueries({ queryKey: adminQueries.key }),
      cache.invalidateQueries({ queryKey: libraryQueries.key }),
    ]);
  }, [cache]);

  const reloadLibraries = useCallback(async () => {
    const ids = libraries.map((library) => library.id);

    await Promise.all([
      cache.invalidateQueries({ queryKey: libraryQueries.all().queryKey }),
      cache.invalidateQueries({ queryKey: adminQueries.everyFile(ids).queryKey }),
      cache.invalidateQueries({ queryKey: adminQueries.mediaPaths(ids).queryKey }),
      cache.invalidateQueries({ queryKey: adminQueries.albums().queryKey }),
      cache.invalidateQueries({
        queryKey: adminQueries.books(
          libraries.filter((library) => isBookKind(library.kind)).map((library) => library.id),
        ).queryKey,
      }),
    ]);
  }, [cache, libraries]);

  const reloadSessions = useCallback(
    async () => cache.invalidateQueries({ queryKey: adminQueries.sessions().queryKey }),
    [cache],
  );

  const reloadReencodes = useCallback(
    async () => cache.invalidateQueries({ queryKey: adminQueries.reencodes().queryKey }),
    [cache],
  );

  const weighReencode = useCallback((mediaIds: string[], settings: ReencodeSettings) => {
    if (mediaIds.length === 0) {
      setReencodeEstimate(null);

      return;
    }

    setIsWeighingReencode(true);

    void fetchReencodeEstimate(mediaIds, settings).then((weighed) => {
      setReencodeEstimate(weighed);
      setIsWeighingReencode(false);
    });
  }, []);

  const onLibraryUpdated = (updated: Library) => {
    cache.setQueryData(libraryQueries.all().queryKey, (current: Library[] = []) =>
      current.map((entry) => (entry.id === updated.id ? updated : entry)),
    );
  };

  const onLibraryDeleted = (libraryId: string) => {
    cache.setQueryData(libraryQueries.all().queryKey, (current: Library[] = []) =>
      current.filter((entry) => entry.id !== libraryId),
    );
    void cache.invalidateQueries({ queryKey: libraryQueries.key });
    void cache.invalidateQueries({ queryKey: adminQueries.overview().queryKey });
  };

  const onLibraryCreated = (library: Library) => {
    cache.setQueryData(libraryQueries.all().queryKey, (current: Library[] = []) => [
      ...current,
      library,
    ]);
  };

  const nameOfLibrary = (libraryId: string): string =>
    libraries.find((library) => library.id === libraryId)?.name ?? say('common.theLibrary');

  const rescan = async (libraryId: string, force = false) => {
    const name = nameOfLibrary(libraryId);
    const taken = await startScan(libraryId, force);

    tellOutcome(
      force
        ? say('screens.adminArea.readEveryFileOfNameAgain', { name })
        : say('screens.adminArea.scannedName', { name }),
      failureOfAnswer(taken, say('screens.adminArea.nameCouldNotBeScanned', { name })),
    );
    await reloadLibraries();
  };

  const rescanAll = async () => {
    const taken = await startScanAll(libraries);

    tellOutcome(
      say('screens.adminArea.readEveryFileOfEveryLibrary'),
      failureOfAnswer(taken, say('screens.adminArea.notEveryLibraryCouldBeRead')),
    );
    await reloadLibraries();
  };

  const resetAll = async () => {
    const taken = await startResetAll(libraries);

    tellOutcome(
      say('screens.adminArea.rebuiltEveryLibrary'),
      failureOfAnswer(taken, say('screens.adminArea.notEveryLibraryCouldBeRebuilt')),
    );
    await reloadLibraries();
  };

  const regeneratePreviews = async (libraryId: string) => {
    const name = nameOfLibrary(libraryId);
    const taken = await startRegeneratePreviews(libraryId);

    tellOutcome(
      say('screens.adminArea.generatedTheMissingPreviewsOfName', { name }),
      failureOfAnswer(taken, say('screens.adminArea.thePreviewsOfNameCouldNot', { name })),
    );
  };

  const runJob = useCallback(
    async (kind: string, libraryIds?: string[], parts?: LibraryPart[]) => {
      const definition = jobDefinitions.find((candidate) => candidate.kind === kind);
      const label = sayAgainIfAny(definition?.label) ?? kind;
      const chosen =
        libraryIds === undefined
          ? libraries
          : libraries.filter((library) => libraryIds.includes(library.id));

      const taken =
        parts !== undefined
          ? await clearPartsOfAll(kind, chosen, parts)
          : definition?.needsLibrary === true
            ? await runDefinedJobAll(kind, chosen)
            : await runDefinedJob(kind);

      tellOutcome(
        say('common.labelFinished', { label }),
        failureOfAnswer(taken, say('screens.adminArea.labelCouldNotBeStarted', { label })),
      );
      await reloadLibraries();
    },
    [jobDefinitions, libraries, reloadLibraries],
  );

  const reloadSchedules = async () =>
    cache.invalidateQueries({ queryKey: adminQueries.schedules().queryKey });

  const addTrigger = async (kind: string, trigger: ScheduleTrigger) => {
    const added = await addJobTrigger(kind, trigger);

    const isAdded = tellOutcome(
      say('screens.adminArea.scheduleAdded'),
      failureOfMissing(added, say('screens.adminArea.thatScheduleCouldNotBeAdded')),
    );

    if (added === null || !isAdded) {
      await reloadSchedules();

      return;
    }

    cache.setQueryData(adminQueries.schedules().queryKey, (current: JobSchedules | undefined) =>
      current === undefined
        ? current
        : {
            ...current,
            schedules: current.schedules.some((entry) => entry.kind === kind)
              ? current.schedules.map((entry) =>
                  entry.kind === kind ? { ...entry, triggers: [...entry.triggers, added] } : entry,
                )
              : [...current.schedules, { kind, triggers: [added] }],
          },
    );
  };

  const removeTrigger = async (kind: string, triggerId: string) => {
    cache.setQueryData(adminQueries.schedules().queryKey, (current: JobSchedules | undefined) =>
      current === undefined
        ? current
        : {
            ...current,
            schedules: current.schedules.map((entry) =>
              entry.kind === kind
                ? { ...entry, triggers: entry.triggers.filter((one) => one.id !== triggerId) }
                : entry,
            ),
          },
    );

    const removed = await removeJobTrigger(kind, triggerId);

    if (
      !tellOutcome(
        say('screens.adminArea.scheduleRemoved'),
        failureOfAnswer(removed, say('screens.adminArea.thatScheduleCouldNotBeRemoved')),
      )
    ) {
      await reloadSchedules();
    }
  };

  const openJobSchedule = useCallback(
    (kind: string) => {
      setViewingJobKind(kind);
      onJobChange?.(kind);
    },
    [onJobChange],
  );

  const closeJobSchedule = useCallback(() => {
    setViewingJobKind(null);
    onJobChange?.(null);
  }, [onJobChange]);

  const startJob = useCallback(
    (kind: string, libraryIds?: string[], parts?: LibraryPart[]) => {
      void runJob(kind, libraryIds, parts);
    },
    [runJob],
  );

  const stopJob = useCallback(
    (kind: string) => {
      const label =
        sayAgainIfAny(jobDefinitions.find((candidate) => candidate.kind === kind)?.label) ?? kind;

      void stopJobs(kind).then((stopped) => {
        tellOutcome(
          say('screens.adminArea.askedLabelToStop', { label }),
          failureOfAnswer(stopped, say('screens.adminArea.labelCouldNotBeStopped', { label })),
        );
      });
    },
    [jobDefinitions],
  );

  const stopStream = async (clientId: string) => {
    setBusyClientId(clientId);

    try {
      tellOutcome(
        say('screens.adminArea.stoppedThatStream'),
        failureOfAnswer(
          await stopSession(clientId),
          say('screens.adminArea.thatStreamCouldNotBeStopped'),
        ),
      );
      await reloadSessions();
    } finally {
      setBusyClientId(null);
    }
  };

  const pauseStream = async (clientId: string) => {
    setBusyClientId(clientId);

    try {
      tellOutcome(
        say('screens.adminArea.pausedThatStream'),
        failureOfAnswer(
          await pauseSession(clientId),
          say('screens.adminArea.thatStreamCouldNotBePaused'),
        ),
      );
      await reloadSessions();
    } finally {
      setBusyClientId(null);
    }
  };

  const tellViewer = async (clientId: string, text: string) => {
    setBusyClientId(clientId);

    try {
      tellOutcome(
        say('screens.adminArea.sentTheMessage'),
        failureOfAnswer(
          await messageSession(clientId, text),
          say('screens.adminArea.theMessageCouldNotBeSent'),
        ),
      );
    } finally {
      setBusyClientId(null);
    }
  };

  const signDeviceOut = async (clientId: string) => {
    setBusyClientId(clientId);

    try {
      tellOutcome(
        say('screens.adminArea.signedThatDeviceOut'),
        failureOfRefusal(await signOutSession(clientId)),
      );
      await reloadSessions();
    } finally {
      setBusyClientId(null);
    }
  };

  const resumeStream = async (clientId: string) => {
    setBusyClientId(clientId);

    try {
      tellOutcome(
        say('screens.adminArea.resumedThatStream'),
        failureOfAnswer(
          await resumeSession(clientId),
          say('screens.adminArea.thatStreamCouldNotBeResumed'),
        ),
      );
      await reloadSessions();
    } finally {
      setBusyClientId(null);
    }
  };

  useEffect(() => (isShown ? followRunningJobs() : undefined), [isShown]);

  const reloadWebhooks = useCallback(
    async () => cache.invalidateQueries({ queryKey: adminQueries.webhooks().queryKey }),
    [cache],
  );

  const reloadDeliveries = useCallback(
    async (id: string) =>
      cache.invalidateQueries({ queryKey: adminQueries.deliveries(id).queryKey }),
    [cache],
  );

  useEffect(
    () =>
      isShown
        ? watchActiveSessions((found) => {
            cache.setQueryData(adminQueries.sessions().queryKey, found);
          })
        : undefined,
    [cache, isShown],
  );

  useEffect(() => {
    if (!isShown) {
      return;
    }

    const stop = watchMonitor((reading) => {
      cache.setQueryData(adminQueries.monitor().queryKey, reading);
      setReadings((current) =>
        [
          ...current,
          {
            atMs: Date.now(),
            systemCpuPercent: reading.resources.systemCpuPercent,
            loadAverage: reading.resources.loadAverage,
            systemMemoryUsedBytes: reading.resources.systemMemoryUsedBytes,
            systemMemoryTotalBytes: reading.resources.systemMemoryTotalBytes,
            cpuCount: reading.resources.cpuCount,
            gpuPercent:
              reading.resources.graphics?.devicePercent ??
              reading.resources.graphics?.encoderPercent ??
              null,
            networkReceivedBytesPerSecond:
              reading.resources.network?.receivedBytesPerSecond ?? null,
            networkSentBytesPerSecond: reading.resources.network?.sentBytesPerSecond ?? null,
            streamedBytesPerSecond: reading.resources.streamedBytesPerSecond,
          },
        ].slice(-historyLength),
      );
      setEncoderHistory((current) => {
        const encoder = reading.resources.graphics?.encoderPercent ?? null;

        return encoder === null ? [] : [...current, encoder].slice(-historyLength);
      });
      setEngineHistory((current) => {
        const engines = reading.resources.graphics?.engines ?? null;

        return engines === null ? [] : [...current, engines].slice(-historyLength);
      });
    });

    return stop;
  }, [historyLength, cache, isShown]);

  const resources = monitor?.resources ?? null;
  const memory = memoryEnvelope(resources);
  const graphicsFigure = describeGraphics(
    resources?.graphics ?? null,
    resources?.graphicsNotes ?? [],
  );

  const mediaDisk = libraryDisk(
    resources?.disks ?? [],
    libraries.map((library) => library.path),
  );

  const acceleration =
    overview === null
      ? null
      : describeAcceleration(overview.settings.hardwareAccel, overview.transcoder.hardwareAccels);
  const chains = overview === null ? null : describeChains(overview.transcoder.chains);
  const toneMapping =
    overview === null
      ? null
      : describeToneMapping(overview.transcoder.toneMapping, overview.transcoder.hardwareToneMaps);

  const ffmpegLine = describeFfmpeg(overview?.transcoder.ffmpegVersion ?? null);

  const hardware = overview?.hardware ?? null;
  const cardName = resources?.graphics?.name ?? null;
  const devices = askedDevices.data ?? null;
  const spreadDevices =
    devices !== null && isSpreadingStreams(devices, overview?.settings.spreadAcrossDevices ?? false)
      ? devices
      : null;

  const graphicsInfo = (
    <>
      {cardName === null ? null : (
        <InfoRow label={say('screens.adminArea.hardware.card')}>{cardName}</InfoRow>
      )}

      {spreadDevices === null ? null : <DeviceLoadList devices={spreadDevices} />}

      {engineHistory.length === 0 ? null : <EngineGraphs history={engineHistory} />}

      <InfoRow label={say('screens.adminArea.hardwareEncoding')}>
        {acceleration?.label ?? '—'}
      </InfoRow>
      <InfoRow label={say('screens.adminArea.hardwareChains')}>{chains?.label ?? '—'}</InfoRow>
      <InfoRow label={say('screens.adminArea.hDRConversion')}>{toneMapping?.label ?? '—'}</InfoRow>

      {ffmpegLine === null ? null : (
        <InfoRow label={say('screens.adminArea.transcoder')}>{ffmpegLine}</InfoRow>
      )}

      {toneMapping?.detail === null || toneMapping?.detail === undefined ? null : (
        <InfoNote>{toneMapping.detail}</InfoNote>
      )}

      {(resources?.graphicsNotes ?? []).length === 0 ? null : (
        <InfoNote>
          <span className="block text-text">{say('screens.adminArea.whyThereIsNoFigure')}</span>
          {(resources?.graphicsNotes ?? []).map((note) => (
            <span key={note} className="block">
              {note}
            </span>
          ))}
        </InfoNote>
      )}
    </>
  );

  const concerns = collectConcerns({
    overview,
    monitor,
    libraries: askedLibraries.data ?? null,
    sessions,
    history,
    encoderHistory,
    requests: hasRequests ? (askedRequestsOverview.data ?? null) : null,
    recentFailures: askedRecentFailures.data ?? null,
  });
  const isEverythingRead =
    overview !== null &&
    monitor !== null &&
    askedLibraries.data !== undefined &&
    (!hasRequests || askedRequestsOverview.data !== undefined);

  const isSetupDone =
    libraries.length > 0 &&
    overview?.settings.hasCatalogueKey === true &&
    libraries.some((library) => library.lastScannedAt !== null);
  const isGuideOffered = isEverythingRead && !isSetupHidden && !isSetupDone;
  const isGuideOnOverview = panel === 'overview' && isGuideOffered;

  const hideSetup = () => {
    hideSetupGuide();
    setIsSetupHidden(true);
  };

  useEffect(() => {
    if (
      panel === 'overview' &&
      isEverythingRead &&
      libraries.length === 0 &&
      !isSetupHidden &&
      !hasBeenTakenToSetup()
    ) {
      markTakenToSetup();
      onPanel('libraries');
    }
  }, [panel, isEverythingRead, libraries.length, isSetupHidden, onPanel]);

  useEffect(() => {
    if (!isEverythingRead) {
      return;
    }

    const kept = standingDismissals(dismissedConcerns, concerns);

    if (kept.length !== dismissedConcerns.length) {
      setDismissedConcerns(kept);
      saveDismissedConcerns(kept);
    }
  }, [isEverythingRead, concerns, dismissedConcerns]);

  return (
    <motion.div
      variants={groupVariants}
      initial="hidden"
      animate="shown"
      exit="gone"
      className="flex w-full flex-col gap-4"
    >
      {isShown ? (
        <div className="pointer-events-none fixed end-4 bottom-4 z-40 flex flex-col items-end gap-2">
          <WhatsNewInValence
            onOpenUpdates={() => {
              showPanel('updates');
            }}
          />
          <WorkUnderWay
            working={monitor?.queue.jobs ?? []}
            progress={scanProgress}
            definitions={jobDefinitions}
            libraries={libraries}
          />
        </div>
      ) : null}

      <motion.div variants={fadeVariants} transition={stillTransition} className="empty:hidden">
        {isGuideOnOverview ? (
          <div className="mb-4">
            <AdminSetupGuide
              hasLibrary={libraries.length > 0}
              hasCatalogueKey={overview.settings.hasCatalogueKey}
              hasScanned={libraries.some((library) => library.lastScannedAt !== null)}
              isScanning={isScanningAll}
              onAddLibrary={() => {
                showPanel('libraries');
              }}
              onOpenSettings={() => {
                showPanel('settings');
              }}
              onScanAll={() => {
                void rescanAll();
              }}
              onHide={hideSetup}
            />
          </div>
        ) : null}

        <ConcernsBell
          concerns={concerns.filter(
            (concern) =>
              !(overview?.settings.hiddenAlerts ?? []).includes(concern.id) &&
              !dismissedConcerns.includes(concernKey(concern)) &&
              !(
                (isGuideOnOverview || (panel === 'libraries' && isGuideOffered)) &&
                (concern.id === 'no-libraries' || concern.id === 'no-catalogue-key')
              ),
          )}
          onOpenPanel={showPanel}
          onDismiss={(concern) => {
            const dismissed = [...dismissedConcerns, concernKey(concern)];

            setDismissedConcerns(dismissed);
            saveDismissedConcerns(dismissed);
          }}
        />
      </motion.div>

      <div className={panel === 'overview' ? undefined : 'hidden md:block'}>
        <StatStrip
          stats={[
            {
              label: say('screens.adminArea.processor'),
              value: (
                <FormattedNumber value={Math.round(resources?.systemCpuPercent ?? 0)} suffix="%" />
              ),
              fraction: (resources?.systemCpuPercent ?? 0) / 100,
              history: (
                <TrendChart
                  isCompact
                  values={recent.processor}
                  ceiling={100}
                  colour={LOAD_COLOURS.processor}
                  label={say('screens.adminArea.processor')}
                />
              ),
              ...(hardware === null
                ? {}
                : {
                    info: (
                      <ProcessorInfo
                        hardware={hardware}
                        percents={resources?.cpuPercents ?? []}
                        speedsMhz={resources?.cpuSpeedsMhz ?? []}
                      />
                    ),
                  }),
            },
            {
              label: say('screens.adminArea.memory'),
              value: memory === null ? '—' : <FormattedBytes bytes={memory.usedBytes} />,
              fraction:
                memory === null || memory.totalBytes <= 0
                  ? 0
                  : memory.usedBytes / memory.totalBytes,
              history: (
                <TrendChart
                  isCompact
                  values={recent.memory}
                  ceiling={100}
                  colour={LOAD_COLOURS.memory}
                  label={say('screens.adminArea.memory')}
                />
              ),
              ...(hardware === null ? {} : { info: <MemoryInfo hardware={hardware} /> }),
            },
            {
              label: say('screens.adminArea.graphics'),
              value: graphicsFigure.value,
              ...(graphicsFigure.fraction === undefined
                ? {}
                : { fraction: graphicsFigure.fraction }),
              ...(recent.graphics.every((value) => value === null)
                ? {}
                : {
                    history: (
                      <TrendChart
                        isCompact
                        values={recent.graphics}
                        ceiling={100}
                        colour={LOAD_COLOURS.graphics}
                        label={say('screens.adminArea.graphics')}
                      />
                    ),
                  }),
              info: graphicsInfo,
            },
            {
              label: say('screens.adminArea.storage'),
              ...(hardware === null || hardware.drives.length === 0
                ? {}
                : { info: <DriveList hardware={hardware} activity={resources?.drives ?? []} /> }),
              value:
                mediaDisk === null ? (
                  '—'
                ) : (
                  <FormattedBytes bytes={mediaDisk.totalBytes - mediaDisk.availableBytes} />
                ),
              ...(mediaDisk === null || mediaDisk.totalBytes <= 0
                ? {}
                : {
                    fraction:
                      (mediaDisk.totalBytes - mediaDisk.availableBytes) / mediaDisk.totalBytes,
                  }),
              ...(recent.storage.every((value) => value === null)
                ? {}
                : {
                    history: (
                      <TrendChart
                        isCompact
                        values={recent.storage}
                        ceiling={Math.max(recent.storageCeiling, mediaDisk?.totalBytes ?? 0)}
                        colour={LOAD_COLOURS.storage}
                        label={say('screens.adminArea.storage')}
                      />
                    ),
                  }),
            },
            {
              label: say('common.network'),
              value:
                resources?.network === null || resources?.network === undefined ? (
                  '—'
                ) : (
                  <span className="inline-flex gap-3">
                    {speedsOf(
                      resources.network.receivedBytesPerSecond,
                      resources.network.sentBytesPerSecond,
                    )}
                  </span>
                ),
              ...(resources?.streamedBytesPerSecond === null ||
              resources?.streamedBytesPerSecond === undefined
                ? {}
                : {
                    detail: (
                      <Sentence
                        words="screens.adminArea.networkFigure.streamingAt"
                        fillings={{
                          speed: (
                            <FormattedBytes bytes={resources.streamedBytesPerSecond} suffix="/s" />
                          ),
                        }}
                      />
                    ),
                  }),
              ...(recent.received.every((value) => value === null)
                ? {}
                : {
                    history: (
                      <TrendChart
                        isCompact
                        values={recent.received}
                        lines={[{ values: recent.sent, colour: LOAD_COLOURS.outbound }]}
                        ceiling={recent.networkCeiling}
                        colour={LOAD_COLOURS.inbound}
                        label={say('common.network')}
                      />
                    ),
                  }),
              info: (
                <NetworkInfo
                  network={resources?.network ?? null}
                  streamedBytesPerSecond={resources?.streamedBytesPerSecond ?? null}
                />
              ),
            },
          ]}
        />
      </div>

      {unreachable.size === 0 ? null : (
        <motion.p
          role="alert"
          variants={fadeVariants}
          transition={stillTransition}
          className="flex flex-wrap items-center gap-3 rounded-xl border border-danger/40 bg-danger/10 px-5 py-4 font-body text-sm text-text"
        >
          <Icon of={TriangleAlertIcon} size={18} tone="danger" className="shrink-0" />
          {say('screens.adminArea.someOfThisCouldNotBeRead')}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              void loadAll();
            }}
          >
            {say('common.tryAgain')}
          </Button>
        </motion.p>
      )}

      <div className="flex flex-col gap-4">
        <section>
          <TabPanel value="overview">
            <OverviewPanel
              overview={overview}
              monitor={monitor}
              libraries={libraries}
              sessions={sessions}
              stillReading={{
                libraries: askedLibraries.isPending,
                sessions: askedSessions.isPending,
                monitor: askedMonitor.isPending,
              }}
              readings={readings}
              onOpenPanel={showPanel}
              {...(onMediaList === undefined
                ? {}
                : {
                    onOpenLibrary: (libraryId: string) => {
                      onMediaList({
                        library: libraryId,
                        search: '',
                        show: 'all',
                        sort: 'title',
                        isDescending: false,
                        filters: [],
                      });
                    },
                  })}
            />
          </TabPanel>

          <TabPanel value="activity" className="flex flex-col gap-4">
            <ActivityPanel
              sessions={sessions}
              isReading={askedSessions.isPending}
              busyClientId={busyClientId}
              onStop={(clientId) => {
                void stopStream(clientId);
              }}
              onPause={(clientId) => {
                void pauseStream(clientId);
              }}
              onResume={(clientId) => {
                void resumeStream(clientId);
              }}
              {...(maySignDevicesOut
                ? {
                    onSignOut: (clientId: string) => {
                      void signDeviceOut(clientId);
                    },
                  }
                : {})}
              onMessage={tellViewer}
            />

            <AnnouncementCard />

            <WatchHistoryCard />
          </TabPanel>

          <TabPanel value="libraries">
            <LibrariesPanel
              libraries={libraries}
              isUnreachable={askedLibraries.isLoadingError}
              isReading={askedLibraries.isPending}
              profiles={askedProfiles.data ?? []}
              arrApps={askedArrApps.data ?? []}
              progress={scanProgress}
              working={monitor?.queue.jobs ?? []}
              isScanningAll={isScanningAll}
              hasCatalogueKey={overview?.settings.hasCatalogueKey === true}
              isSetupHidden={isSetupHidden}
              onOpenSettings={() => {
                showPanel('settings');
              }}
              onHideSetup={hideSetup}
              isResettingAll={isResettingAll}
              onScan={(libraryId, force) => {
                void rescan(libraryId, force);
              }}
              onScanAll={() => {
                void rescanAll();
              }}
              onResetAll={() => {
                void resetAll();
              }}
              onRegeneratePreviews={(libraryId) => {
                void regeneratePreviews(libraryId);
              }}
              onLibraryCreated={onLibraryCreated}
              onLibraryUpdated={onLibraryUpdated}
              onLibraryDeleted={onLibraryDeleted}
              onOpenFolder={(path) => {
                onOpenFolder?.(path);
              }}
            />
          </TabPanel>

          <TabPanel value="media">
            <MediaTab
              openedTitle={mediaTitle}
              {...(onMediaTitle === undefined ? {} : { onOpenTitle: onMediaTitle })}
              {...(mediaPlace === undefined ? {} : { titlePlace: mediaPlace })}
              {...(onMediaPlace === undefined ? {} : { onTitlePlace: onMediaPlace })}
              libraries={libraries}
              mayDelete={mayDeleteMedia}
              {...(onOpenFolder === undefined ? {} : { onOpenFolder })}
              onCorrect={setCorrecting}
              onChooseArtwork={setDressing}
              onCorrectAlbum={setCorrectingAlbum}
              onCorrectBook={setCorrectingBook}
              {...(hasChapterTitles ? { onEditChapters: setEditingChapters } : {})}
              onChooseMoment={setChoosingMoment}
              onReencode={chooseToReencode}
              onShowCopies={showCopies}
              {...(onCatalogue === undefined ? {} : { onOpenInCatalogue: onCatalogue })}
              {...(mediaView === undefined ? {} : { view: mediaView })}
              {...(onMediaView === undefined ? {} : { onView: onMediaView })}
              {...(mediaList === undefined ? {} : { listPlace: mediaList })}
              {...(onMediaList === undefined ? {} : { onListPlace: onMediaList })}
              folder={folder}
              {...(onMediaFolder === undefined ? {} : { onFolder: onMediaFolder })}
              onFilesChanged={readTheLibraryAgain}
              onScan={(libraryId) => {
                void rescan(libraryId);
              }}
            />
          </TabPanel>

          <TabPanel value="encoding">
            <div className="flex flex-col gap-4">
              <EncodingSettings overview={overview} devices={devices} />

              <PreTranscodingCard libraries={libraries} />

              <EncodingPanel
                isUnreachable={askedReencodes.isLoadingError}
                isReading={askedReencodes.isPending}
                freshness={freshnessOf([askedReencodes], isLookingAtReencodes)}
                reencodes={reencodes}
                onReview={setReviewing}
                onConfirmAll={async (ids) => {
                  let confirmed = 0;

                  for (const id of ids) {
                    if (await confirmReencode(id)) {
                      confirmed += 1;
                    }
                  }

                  tellOutcome(
                    sayCount('screens.adminArea.confirmedCountReEncodes', confirmed),
                    failureOfAnswer(
                      confirmed === ids.length,
                      say('screens.adminArea.someCouldNotBeConfirmed'),
                    ),
                  );

                  await Promise.all([reloadReencodes(), loadAll()]);
                }}
                onStop={async (one) => {
                  const stopped = tellOutcome(
                    say('screens.adminArea.stoppedTheReEncode'),
                    failureOfAnswer(
                      await cancelReencode(one.id),
                      say('screens.adminArea.thatReEncodeCouldNotBe'),
                    ),
                  );

                  await reloadReencodes();

                  return stopped;
                }}
                onChoose={() => {
                  setReencodeStartsWith([]);
                  setIsChoosingReencode(true);
                }}
              />
            </div>
          </TabPanel>

          {hasRequests ? (
            <>
              <TabPanel value="requests">
                <div className="flex flex-col gap-4">
                  <RequestsPanel />

                  <RequestPageCard overview={overview} />

                  <ArrAppsPanel />

                  <SeerrCard origin={window.location.origin} />
                </div>
              </TabPanel>

              <TabPanel value="indexers">
                <IndexersPanel />
              </TabPanel>

              <TabPanel value="catalogue">
                <CataloguePanel
                  tab={catalogue.tab}
                  title={catalogue.title}
                  onTab={(tab) => {
                    onCatalogue?.({ tab, title: null });
                  }}
                  onOpen={(title) => {
                    onCatalogue?.({ tab: catalogue.tab, title });
                  }}
                  onOpenFolder={(path) => {
                    onOpenFolder?.(path);
                  }}
                  onChooseArtwork={setDressing}
                />
              </TabPanel>

              <TabPanel value="profiles">
                <div className="flex flex-col gap-4">
                  <ProfilesPanel />

                  <ArtistRequestsCard overview={overview} />
                </div>
              </TabPanel>

              <TabPanel value="downloads">
                <DownloadsPanel />
              </TabPanel>
            </>
          ) : null}

          <TabPanel value="accounts">
            <AccountsPanel />
          </TabPanel>

          <TabPanel value="roles">
            <RolesPanel />
          </TabPanel>

          <TabPanel value="settings">
            <SettingsPanel overview={overview} />
          </TabPanel>

          <TabPanel value="alerts">
            <AlertsPanel />
          </TabPanel>

          <TabPanel value="email">
            <EmailCard />
          </TabPanel>

          <TabPanel value="liveTv">
            <LiveTvPanel />
          </TabPanel>

          <TabPanel value="storage">
            <StoragePanel />
          </TabPanel>

          <TabPanel value="subtitles">
            <SubtitlesCard />
          </TabPanel>

          <TabPanel value="shares">
            <SharesPanel />
          </TabPanel>

          <TabPanel value="statistics">
            <StatisticsPanel onOpenPanel={showPanel} />
          </TabPanel>

          <TabPanel value="audit">
            <AuditPanel />
          </TabPanel>

          <TabPanel value="backups">
            <BackupsPanel
              onOpenSchedule={() => {
                showPanel('jobs', { view: 'jobs' });
              }}
            />
          </TabPanel>

          <TabPanel value="updates">
            <UpdatesPanel />
          </TabPanel>

          <TabPanel value="plugins">
            <PluginsPanel
              onOpenLogs={(search) => {
                showPanel('jobs', search);
              }}
            />
          </TabPanel>

          <TabPanel value="linking">
            <LinkedServersPanel
              openedServer={linkedServer}
              {...(onLinkedServer === undefined ? {} : { onOpenServer: onLinkedServer })}
            />
          </TabPanel>

          <TabPanel value="imports">
            <ImportWizard />
          </TabPanel>

          <TabPanel value="webhooks">
            <WebhooksPanel
              webhooks={webhooks}
              isReading={askedWebhooks.isPending}
              isUnreachable={askedWebhooks.isLoadingError}
              isReadingAgain={askedWebhooks.isFetching}
              onReadAgain={() => {
                void askedWebhooks.refetch();
              }}
              accounts={webhookAccounts}
              profiles={webhookProfiles}
              hasRequests={hasRequests}
              created={createdWebhook}
              onCreate={async (webhook) => {
                const { created, refusal } = await createWebhook(webhook);

                if (
                  tellOutcome(say('screens.adminArea.webhookCreated'), failureOfRefusal(refusal))
                ) {
                  setCreatedWebhook(created);
                  await reloadWebhooks();
                }

                return refusal;
              }}
              onEdit={async (id, change) => {
                const refusal = await changeWebhook(id, change);

                if (tellOutcome(say('screens.adminArea.webhookSaved'), failureOfRefusal(refusal))) {
                  await reloadWebhooks();
                }

                return refusal;
              }}
              onDismissCreated={() => {
                setCreatedWebhook(null);
              }}
              onSetEnabled={(id, enabled) => {
                void setWebhookEnabled(id, enabled).then((refusal) => {
                  tellOutcome(
                    enabled
                      ? say('screens.adminArea.webhookTurnedOn')
                      : say('screens.adminArea.webhookTurnedOff'),
                    failureOfRefusal(refusal),
                  );

                  return reloadWebhooks();
                });
              }}
              onDelete={(id) => {
                void deleteWebhook(id).then((refusal) => {
                  tellOutcome(say('screens.adminArea.webhookDeleted'), failureOfRefusal(refusal));

                  return reloadWebhooks();
                });
              }}
              onTest={(id) => {
                void testWebhook(id).then((refusal) => {
                  tellOutcome(
                    say('screens.adminArea.sentATestDelivery'),
                    failureOfRefusal(refusal),
                  );
                  window.setTimeout(() => {
                    void reloadDeliveries(id);
                    void reloadWebhooks();
                  }, 2500);
                });
              }}
              deliveries={deliveries}
              openHistoryId={openHistoryId}
              isHistoryLoading={isHistoryLoading}
              onOpenHistory={setOpenHistoryId}
              openedWebhook={webhook}
              {...(onWebhook === undefined ? {} : { onOpenWebhook: onWebhook })}
              onRedeliver={(subscriptionId, deliveryId) => {
                void redeliverWebhook(subscriptionId, deliveryId).then((refusal) => {
                  tellOutcome(say('screens.adminArea.deliveredItAgain'), failureOfRefusal(refusal));

                  return reloadDeliveries(subscriptionId);
                });
              }}
            />
          </TabPanel>

          <TabPanel value="jobs">
            <ObservabilityPage
              {...(observability === undefined ? {} : { search: observability })}
              {...(onObservabilityChange === undefined
                ? {}
                : { onSearchChange: onObservabilityChange })}
              definitions={jobDefinitions}
              libraries={libraries}
              progress={scanProgress}
              monitor={monitor}
              viewingJobKind={viewingJobKind}
              schedules={jobSchedules}
              schedulesTimezone={jobsTimezone}
              onRun={startJob}
              onStop={stopJob}
              onOpenSchedule={openJobSchedule}
              onCloseSchedule={closeJobSchedule}
              onAddTrigger={(kind, trigger) => {
                void addTrigger(kind, trigger);
              }}
              onRemoveTrigger={(kind, triggerId) => {
                void removeTrigger(kind, triggerId);
              }}
            />
          </TabPanel>
        </section>
      </div>

      <ArtworkPicker
        subject={dressing}
        onClose={() => {
          setDressing(null);
        }}
        onChanged={readTheLibraryAgain}
      />

      <FixMatchDialog
        media={correcting}
        isInShows={
          libraries.find((library) => library.id === correcting?.libraryId)?.kind === 'shows'
        }
        onClose={() => {
          setCorrecting(null);
        }}
        onCorrected={(jobId) => {
          const libraryId = correcting?.libraryId ?? null;

          void (
            jobId === null || libraryId === null
              ? Promise.resolve()
              : watchJob(libraryId, 'library.readAgain', jobId)
          ).then(readTheLibraryAgain);
        }}
      />

      <CorrectionPicker<MusicCatalogueHit>
        title={correctingAlbum?.title ?? null}
        detail={say('screens.adminArea.choosingHereSaysWhichRecordThis')}
        searchLabel={say('screens.adminArea.searchForARecord')}
        startingQuery={
          correctingAlbum === null ? '' : `${correctingAlbum.artist.name} ${correctingAlbum.title}`
        }
        search={searchAlbumMatches}
        drawMatches={(matches, _busyId, choose) => (
          <MusicMatchList matches={matches} onChoose={choose} />
        )}
        keyOf={(match) => match.musicBrainzId}
        choose={(match) =>
          correctingAlbum === null
            ? Promise.resolve(say('screens.adminArea.noAlbumIsBeingCorrected'))
            : correctAlbum(correctingAlbum.id, match)
        }
        forget={() =>
          correctingAlbum === null
            ? Promise.resolve(say('screens.adminArea.noAlbumIsBeingCorrected'))
            : forgetAlbumCorrection(correctingAlbum.id)
        }
        onChanged={() => {
          void cache.invalidateQueries({ queryKey: adminQueries.albums().queryKey });
          void cache.invalidateQueries({ queryKey: musicQueries.key });
        }}
        onClose={() => {
          setCorrectingAlbum(null);
        }}
      />

      <ChapterTitlesDialog
        of={editingChapters === null ? null : { kind: 'books', id: editingChapters.id }}
        name={editingChapters?.title ?? ''}
        onClose={() => {
          setEditingChapters(null);
        }}
      />

      <AudiobookMatchDialog
        book={correctingBook?.layout === 'audio' ? correctingBook : null}
        onClose={() => {
          setCorrectingBook(null);
        }}
        onMatched={() => {
          void cache.invalidateQueries({ queryKey: adminQueries.key });
          void cache.invalidateQueries({ queryKey: bookQueries.key });
        }}
      />

      <CorrectionPicker<BookMatch>
        title={
          correctingBook === null || correctingBook.layout === 'audio' ? null : correctingBook.title
        }
        detail={say('screens.adminArea.choosingHereTakesThisBooksTitle')}
        searchLabel={say('common.searchForABook')}
        startingQuery={
          correctingBook === null
            ? ''
            : [correctingBook.title, ...(correctingBook.authors ?? []).slice(0, 1)].join(' ')
        }
        search={searchBookMatches}
        drawMatches={(matches, busyId, choose) => (
          <PosterMatchList
            matches={matches.map((match) => ({
              id: match.openLibraryId.toString(),
              title: match.title,
              year: match.year,
              detail: match.author ?? say('screens.adminArea.authorUnknown'),
              posterUrl: match.coverUrl,
            }))}
            busyId={busyId}
            onChoose={(id) => {
              const chosen = matches.find((match) => match.openLibraryId.toString() === id);

              if (chosen !== undefined) {
                choose(chosen);
              }
            }}
          />
        )}
        keyOf={(match) => match.openLibraryId.toString()}
        choose={(match) =>
          correctingBook === null
            ? Promise.resolve(say('screens.adminArea.noBookIsBeingCorrected'))
            : correctBook(correctingBook.id, match.openLibraryId)
        }
        forget={() =>
          correctingBook === null
            ? Promise.resolve(say('screens.adminArea.noBookIsBeingCorrected'))
            : forgetBookCorrection(correctingBook.id)
        }
        onChanged={() => {
          void cache.invalidateQueries({ queryKey: adminQueries.key });
          void cache.invalidateQueries({ queryKey: bookQueries.key });
        }}
        onClose={() => {
          setCorrectingBook(null);
        }}
      />

      <PreviewMomentPicker
        mediaId={choosingMoment?.id ?? ''}
        title={choosingMoment?.title ?? ''}
        durationSeconds={choosingMoment?.durationSeconds ?? 0}
        current={chosenDetail.data?.previewMoment ?? null}
        isOpen={choosingMoment !== null}
        onClose={() => {
          setChoosingMoment(null);
        }}
        onChanged={() => {
          if (choosingMoment !== null) {
            void cache.invalidateQueries({
              queryKey: libraryQueries.detail(choosingMoment.id).queryKey,
            });
          }
        }}
      />

      <KeptCopiesDialog
        subject={showingCopies}
        onClose={() => {
          setShowingCopies(null);
        }}
      />

      <ReencodeDialog
        isOpen={isChoosingReencode}
        libraries={libraries}
        media={everyFile}
        startingWith={reencodeStartsWith}
        estimate={reencodeEstimate}
        isWeighing={isWeighingReencode}
        onWeigh={weighReencode}
        onStart={async (mediaIds, settings) => {
          const started = await startReencodes(mediaIds, settings);
          const isStarted = started !== null && started.started.length > 0;

          tellOutcome(
            say('screens.adminArea.startedReEncoding'),
            failureOfAnswer(isStarted, say('screens.adminArea.nothingCouldBeReEncoded')),
          );
          await reloadReencodes();

          return isStarted;
        }}
        onClose={() => {
          setIsChoosingReencode(false);
          setReencodeStartsWith([]);
          setReencodeEstimate(null);
        }}
      />

      <ReencodeReview
        reencode={reviewing}
        onConfirm={async (id) => {
          const done = tellOutcome(
            say('screens.adminArea.keptTheNewEncodeAndRemoved'),
            failureOfAnswer(
              await confirmReencode(id),
              say('screens.adminArea.thatCouldNotBeConfirmed'),
            ),
          );

          await Promise.all([reloadReencodes(), loadAll()]);

          return done;
        }}
        onReject={async (id) => {
          const done = tellOutcome(
            say('screens.adminArea.putTheOriginalBack'),
            failureOfAnswer(await rejectReencode(id), say('common.thatCouldNotBePutBack')),
          );

          await Promise.all([reloadReencodes(), loadAll()]);

          return done;
        }}
        onClose={() => {
          setReviewing(null);
        }}
      />
    </motion.div>
  );
};

AdminArea.displayName = 'AdminArea';

export { AdminArea };
