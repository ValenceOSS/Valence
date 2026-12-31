import { isBookKind } from "@ValenceContracts/functions/isBookKind";
import { bookQueries } from "@ValenceClient/query/bookQueries";
import { WhatsNewInValence } from "@ValenceScreens/components/AdminArea/components/WhatsNewInValence/WhatsNewInValence";
import { WorkUnderWay } from "@ValenceScreens/components/AdminArea/components/WorkUnderWay/WorkUnderWay";
import { translateMessageIfAny } from "@ValenceI18n/translateMessageIfAny";
import { t } from "@ValenceI18n/t";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { TriangleAlert as TriangleAlertIcon } from "@keyline-icons/react/fill";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { motion } from "motion/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { TabPanel } from "@ValenceLabs/core/components/TabPanel/TabPanel";
import { EncodingSettings } from "@ValenceScreens/components/AdminArea/components/EncodingSettings/EncodingSettings";
import { SettingsPanel } from "@ValenceScreens/components/AdminArea/components/SettingsPanel/SettingsPanel";
import { ArtistRequestsCard } from "@ValenceScreens/components/AdminArea/components/ArtistRequestsCard/ArtistRequestsCard";
import { RequestPageCard } from "@ValenceScreens/components/AdminArea/components/RequestPageCard/RequestPageCard";
import { AlertsPanel } from "@ValenceScreens/components/AdminArea/components/AlertsPanel/AlertsPanel";
import { AnnouncementCard } from "@ValenceScreens/components/AdminArea/components/AnnouncementCard/AnnouncementCard";
import { EmailCard } from "@ValenceScreens/components/AdminArea/components/EmailCard/EmailCard";
import { LiveTvPanel } from "@ValenceScreens/components/AdminArea/components/LiveTvPanel/LiveTvPanel";
import { StoragePanel } from "@ValenceScreens/components/AdminArea/components/StoragePanel/StoragePanel";
import { OnScreenCard } from "@ValenceScreens/components/AdminArea/components/OnScreenCard/OnScreenCard";
import { SubtitlesCard } from "@ValenceScreens/components/AdminArea/components/SubtitlesCard/SubtitlesCard";
import { WatchHistoryCard } from "@ValenceScreens/components/AdminArea/components/WatchHistoryCard/WatchHistoryCard";
import { ActivityPanel } from "@ValenceScreens/components/AdminArea/components/ActivityPanel/ActivityPanel";
import { ObservabilityPage } from "@ValenceScreens/components/ObservabilityPage/ObservabilityPage";
import { LibrariesPanel } from "@ValenceScreens/components/AdminArea/components/LibrariesPanel/LibrariesPanel";
import { CalendarCard } from "@ValenceScreens/components/AdminArea/components/CalendarCard/CalendarCard";
import { EncodingPanel } from "@ValenceScreens/components/AdminArea/components/EncodingPanel/EncodingPanel";
import { KeptCopiesDialog } from "@ValenceScreens/components/AdminArea/components/KeptCopiesDialog/KeptCopiesDialog";
import { PreTranscodingCard } from "@ValenceScreens/components/AdminArea/components/PreTranscodingCard/PreTranscodingCard";
import { AudiobookMatchDialog } from "@ValenceScreens/components/AdminArea/components/AudiobookMatchDialog/AudiobookMatchDialog";
import type { CatalogueAddress } from "@ValenceScreens/components/AdminArea/components/CataloguePanel/CatalogueAddress.types";
import type { KeptCopiesSubject } from "@ValenceScreens/components/AdminArea/components/KeptCopiesDialog/KeptCopiesDialog.types";
import { MediaTab } from "@ValenceScreens/components/AdminArea/components/MediaTab/MediaTab";
import { ReencodeDialog } from "@ValenceScreens/components/ReencodeDialog/ReencodeDialog";
import { ReencodeReview } from "@ValenceScreens/components/ReencodeReview/ReencodeReview";
import {
  cancelReencode,
  confirmReencode,
  fetchReencodeEstimate,
  rejectReencode,
  startReencodes,
} from "@ValenceClient/admin/fetchReencodes";
import { FixMatchDialog } from "@ValenceScreens/components/AdminArea/components/FixMatchDialog/FixMatchDialog";
import { ArtworkPicker } from "@ValenceScreens/components/AdminArea/components/ArtworkPicker/ArtworkPicker";
import type { ArtworkSubject } from "@ValenceScreens/components/AdminArea/components/ArtworkPicker/ArtworkPicker.types";
import { CorrectionPicker } from "@ValenceScreens/components/AdminArea/components/CorrectionPicker/CorrectionPicker";
import { PosterMatchList } from "@ValenceScreens/components/AdminArea/components/PosterMatchList/PosterMatchList";
import { MusicMatchList } from "@ValenceScreens/components/AdminArea/components/MusicMatchList/MusicMatchList";
import {
  correctAlbum,
  correctBook,
  forgetAlbumCorrection,
  forgetBookCorrection,
  searchAlbumMatches,
  searchBookMatches,
} from "@ValenceClient/admin/fetchCorrections";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import type { Book } from "@ValenceContracts/schemas/Book";
import type { BookMatch } from "@ValenceContracts/schemas/BookMatch";
import type { MusicAlbum } from "@ValenceContracts/schemas/Music";
import type { MusicCatalogueHit } from "@ValenceContracts/schemas/MediaRequest";
import { PreviewMomentPicker } from "@ValenceScreens/components/PreviewMomentPicker/PreviewMomentPicker";
import { ChapterTitlesDialog } from "@ValenceScreens/components/AdminArea/components/ChapterTitlesDialog/ChapterTitlesDialog";
import { OverviewPanel } from "@ValenceScreens/components/AdminArea/components/OverviewPanel/OverviewPanel";
import { RolesPanel } from "@ValenceScreens/components/AdminArea/components/RolesPanel/RolesPanel";
import { WebhooksPanel } from "@ValenceScreens/components/AdminArea/components/WebhooksPanel/WebhooksPanel";
import { LinkedServersPanel } from "@ValenceScreens/components/AdminArea/components/LinkedServersPanel/LinkedServersPanel";
import { PluginsPanel } from "@ValenceScreens/components/AdminArea/components/PluginsPanel/PluginsPanel";
import { ImportWizard } from "@ValenceScreens/components/ImportWizard/ImportWizard";
import { SharesPanel } from "@ValenceScreens/components/AdminArea/components/SharesPanel/SharesPanel";
import { StatisticsPanel } from "@ValenceScreens/components/AdminArea/components/StatisticsPanel/StatisticsPanel";
import { AuditPanel } from "@ValenceScreens/components/AdminArea/components/AuditPanel/AuditPanel";
import { BackupsPanel } from "@ValenceScreens/components/AdminArea/components/BackupsPanel/BackupsPanel";
import { UpdatesPanel } from "@ValenceScreens/components/AdminArea/components/UpdatesPanel/UpdatesPanel";
import {
  changeWebhook,
  createWebhook,
  deleteWebhook,
  redeliverWebhook,
  setWebhookEnabled,
  testWebhook,
} from "@ValenceClient/admin/fetchWebhooks";
import { AccountsPanel } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/AccountsPanel";
import { fadeVariants } from "@ValenceLabs/core/animations/fadeVariants";
import { staggerVariants } from "@ValenceLabs/core/animations/staggerVariants";
import { stillTransition } from "@ValenceLabs/core/animations/stillTransition";
import {
  watchMonitor,
  watchActiveSessions,
  stopSession,
  pauseSession,
  messageSession,
  resumeSession,
  addJobTrigger,
  removeJobTrigger,
} from "@ValenceClient/admin/fetchAdmin";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FormattedNumber } from "@ValenceLabs/core/components/FormattedNumber/FormattedNumber";
import { FormattedBytes } from "@ValenceScreens/components/FormattedBytes/FormattedBytes";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { useServerHas } from "@ValenceClient/about/useServerHas";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { useKeptAnswers } from "@ValenceClient/query/useKeptAnswers";
import { useLookAgainWhenShown } from "@ValenceClient/query/useLookAgainWhenShown";
import { freshnessOf } from "@ValenceClient/query/freshnessOf";
import { StatStrip } from "@ValenceScreens/components/AdminArea/components/StatStrip/StatStrip";
import { rateFigure } from "@ValenceScreens/components/AdminArea/components/StatStrip/rateFigure";
import { ProcessorInfo } from "@ValenceScreens/components/AdminArea/components/ProcessorInfo/ProcessorInfo";
import { NetworkInfo } from "@ValenceScreens/components/AdminArea/components/NetworkInfo/NetworkInfo";
import { MemoryInfo } from "@ValenceScreens/components/AdminArea/components/MemoryInfo/MemoryInfo";
import { EngineGraphs } from "@ValenceScreens/components/AdminArea/components/EngineGraphs/EngineGraphs";
import type { EngineReading } from "@ValenceScreens/components/AdminArea/components/EngineGraphs/EngineGraphs.types";
import { DriveList } from "@ValenceScreens/components/AdminArea/components/DriveList/DriveList";
import { DeviceLoadList } from "@ValenceScreens/components/AdminArea/components/DeviceLoadList/DeviceLoadList";
import { isSpreadingStreams } from "@ValenceScreens/components/AdminArea/isSpreadingStreams";
import { ListFact } from "@ValenceLabs/core/components/ListFact/ListFact";
import { ListNote } from "@ValenceLabs/core/components/ListNote/ListNote";
import type { LoadReading } from "@ValenceScreens/components/AdminArea/components/OverviewPanel/components/LoadChart/LoadChart.types";
import { bucketReadings } from "@ValenceScreens/components/AdminArea/components/OverviewPanel/components/LoadChart/bucketReadings";
import { ConcernsBell } from "@ValenceScreens/components/AdminArea/components/ConcernsBell/ConcernsBell";
import { AdminSetupGuide } from "@ValenceScreens/components/AdminArea/components/AdminSetupGuide/AdminSetupGuide";
import {
  hasBeenTakenToSetup,
  hideSetupGuide,
  isSetupGuideHidden,
  markTakenToSetup,
} from "@ValenceScreens/components/AdminArea/setupGuidePreference";
import { collectConcerns } from "@ValenceScreens/components/AdminArea/collectConcerns";
import { concernKey } from "@ValenceScreens/components/AdminArea/concernKey";
import {
  readDismissedConcerns,
  saveDismissedConcerns,
} from "@ValenceScreens/components/AdminArea/dismissedConcerns";
import { standingDismissals } from "@ValenceScreens/components/AdminArea/standingDismissals";
import { memoryEnvelope } from "@ValenceScreens/components/AdminArea/memoryEnvelope";
import { libraryDisk } from "@ValenceScreens/components/AdminArea/libraryDisk";
import { describeGraphics } from "@ValenceScreens/components/AdminArea/describeGraphics";
import { describeFfmpeg } from "@ValenceScreens/components/AdminArea/describeFfmpeg";
import { describeAcceleration } from "@ValenceScreens/components/AdminArea/describeAcceleration";
import { describeChains } from "@ValenceScreens/components/AdminArea/describeChains";
import { describeToneMapping } from "@ValenceScreens/components/AdminArea/describeToneMapping";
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
} from "@ValenceScreens/components/AdminArea/scanCoordinator";
import { followRunningJobs } from "@ValenceScreens/components/AdminArea/followRunningJobs";
import { usePageIsShown } from "@ValenceScreens/visibility/usePageIsShown";
import {
  failureOfAnswer,
  failureOfMissing,
  failureOfRefusal,
} from "@ValenceScreens/admin/failureOf";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { signOutSession } from "@ValenceClient/admin/fetchAccountSessions";
import type { Library, MediaSummary } from "@ValenceContracts/schemas/Library";
import type {
  Reencode,
  ReencodeEstimate,
  ReencodeSettings,
} from "@ValenceContracts/schemas/Reencode";
import type { JobSchedules, ScheduleTrigger } from "@ValenceClient/admin/fetchAdmin";
import type { CreatedWebhook } from "@ValenceClient/admin/fetchWebhooks";
import { ADMIN_PANELS } from "@ValenceScreens/components/AdminArea/adminSections";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { RequestsPanel } from "@ValenceScreens/components/AdminArea/components/RequestsPanel/RequestsPanel";
import { ArrAppsPanel } from "@ValenceScreens/components/AdminArea/components/ArrAppsPanel/ArrAppsPanel";
import { SeerrCard } from "@ValenceScreens/components/AdminArea/components/SeerrCard/SeerrCard";
import { IndexersPanel } from "@ValenceScreens/components/AdminArea/components/IndexersPanel/IndexersPanel";
import { CataloguePanel } from "@ValenceScreens/components/AdminArea/components/CataloguePanel/CataloguePanel";
import { ProfilesPanel } from "@ValenceScreens/components/AdminArea/components/ProfilesPanel/ProfilesPanel";
import { DownloadsPanel } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/DownloadsPanel";
import type { AdminAreaProps } from "@ValenceScreens/components/AdminArea/AdminArea.types";
import type { ObservabilitySearch } from "@ValenceClient/admin/ObservabilitySearchSchema";
import type { LibraryPart } from "@ValenceContracts/schemas/LibraryPart";

const HISTORY_LENGTH = 60;

const CATALOGUE_AT_FIRST: CatalogueAddress = { tab: "films", title: null };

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
  const storedHistory = useQuery({ ...adminQueries.resourceHistory("24h"), enabled: isShown });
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
  const hasChapterTitles = useServerHas("chapters.titles") === true;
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
  const isMediaShowing = panel === "media" || isChoosingReencode;

  const askedEveryFile = useQuery({
    ...adminQueries.everyFile(libraryIds),
    enabled: isMediaShowing && libraryIds.length > 0,
  });

  const askedReencodes = useQuery(adminQueries.reencodes());
  const isLookingAtReencodes = useLookAgainWhenShown(panel === "encoding", [
    adminQueries.reencodes().queryKey,
  ]);

  const askedPermissions = useQuery(sessionQueries.permissions());
  const mayDeleteMedia =
    askedPermissions.data?.isAdministrator === true ||
    (askedPermissions.data?.permissions.includes("media.delete") ?? false);
  const maySignDevicesOut =
    askedPermissions.data?.isAdministrator === true ||
    (askedPermissions.data?.permissions.includes("account.manage") ?? false);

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
    enabled: panel === "webhooks",
  });

  const webhooks = askedWebhooks.data ?? [];

  const askedWebhookAccounts = useQuery({
    ...adminQueries.accounts(),
    enabled: panel === "webhooks",
  });

  const askedWebhookProfiles = useQuery({
    ...profileQueries.everyone(),
    enabled: panel === "webhooks",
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
    libraries.find((library) => library.id === libraryId)?.name ?? t("common.theLibrary");

  const rescan = async (libraryId: string, force = false) => {
    const name = nameOfLibrary(libraryId);
    const taken = await startScan(libraryId, force);

    tellOutcome(
      force
        ? t("screens.adminArea.readEveryFileOfNameAgain", { name })
        : t("screens.adminArea.scannedName", { name }),
      failureOfAnswer(taken, t("screens.adminArea.nameCouldNotBeScanned", { name })),
    );
    await reloadLibraries();
  };

  const rescanAll = async () => {
    const taken = await startScanAll(libraries);

    tellOutcome(
      t("screens.adminArea.readEveryFileOfEveryLibrary"),
      failureOfAnswer(taken, t("screens.adminArea.notEveryLibraryCouldBeRead")),
    );
    await reloadLibraries();
  };

  const resetAll = async () => {
    const taken = await startResetAll(libraries);

    tellOutcome(
      t("screens.adminArea.rebuiltEveryLibrary"),
      failureOfAnswer(taken, t("screens.adminArea.notEveryLibraryCouldBeRebuilt")),
    );
    await reloadLibraries();
  };

  const regeneratePreviews = async (libraryId: string) => {
    const name = nameOfLibrary(libraryId);
    const taken = await startRegeneratePreviews(libraryId);

    tellOutcome(
      t("screens.adminArea.generatedTheMissingPreviewsOfName", { name }),
      failureOfAnswer(taken, t("screens.adminArea.thePreviewsOfNameCouldNot", { name })),
    );
  };

  const runJob = useCallback(
    async (kind: string, libraryIds?: string[], parts?: LibraryPart[]) => {
      const definition = jobDefinitions.find((candidate) => candidate.kind === kind);
      const label = translateMessageIfAny(definition?.label) ?? kind;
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
        t("common.labelFinished", { label }),
        failureOfAnswer(taken, t("screens.adminArea.labelCouldNotBeStarted", { label })),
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
      t("screens.adminArea.scheduleAdded"),
      failureOfMissing(added, t("screens.adminArea.thatScheduleCouldNotBeAdded")),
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
        t("screens.adminArea.scheduleRemoved"),
        failureOfAnswer(removed, t("screens.adminArea.thatScheduleCouldNotBeRemoved")),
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
        translateMessageIfAny(jobDefinitions.find((candidate) => candidate.kind === kind)?.label) ??
        kind;

      void stopJobs(kind).then((stopped) => {
        tellOutcome(
          t("screens.adminArea.askedLabelToStop", { label }),
          failureOfAnswer(stopped, t("screens.adminArea.labelCouldNotBeStopped", { label })),
        );
      });
    },
    [jobDefinitions],
  );

  const stopStream = async (clientId: string) => {
    setBusyClientId(clientId);

    try {
      tellOutcome(
        t("screens.adminArea.stoppedThatStream"),
        failureOfAnswer(
          await stopSession(clientId),
          t("screens.adminArea.thatStreamCouldNotBeStopped"),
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
        t("screens.adminArea.pausedThatStream"),
        failureOfAnswer(
          await pauseSession(clientId),
          t("screens.adminArea.thatStreamCouldNotBePaused"),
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
        t("screens.adminArea.sentTheMessage"),
        failureOfAnswer(
          await messageSession(clientId, text),
          t("screens.adminArea.theMessageCouldNotBeSent"),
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
        t("screens.adminArea.signedThatDeviceOut"),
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
        t("screens.adminArea.resumedThatStream"),
        failureOfAnswer(
          await resumeSession(clientId),
          t("screens.adminArea.thatStreamCouldNotBeResumed"),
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
        <ListFact label={t("screens.adminArea.hardware.card")}>{cardName}</ListFact>
      )}

      {spreadDevices === null ? null : <DeviceLoadList devices={spreadDevices} />}

      {engineHistory.length === 0 ? null : <EngineGraphs history={engineHistory} />}

      <ListFact label={t("screens.adminArea.hardwareEncoding")}>
        {acceleration?.label ?? "—"}
      </ListFact>
      <ListFact label={t("screens.adminArea.hardwareChains")}>{chains?.label ?? "—"}</ListFact>
      <ListFact label={t("screens.adminArea.hDRConversion")}>{toneMapping?.label ?? "—"}</ListFact>

      {ffmpegLine === null ? null : (
        <ListFact label={t("screens.adminArea.transcoder")}>{ffmpegLine}</ListFact>
      )}

      {toneMapping?.detail === null || toneMapping?.detail === undefined ? null : (
        <ListNote>{toneMapping.detail}</ListNote>
      )}

      {(resources?.graphicsNotes ?? []).length === 0 ? null : (
        <ListNote>
          <span className="block text-text">{t("screens.adminArea.whyThereIsNoFigure")}</span>
          {(resources?.graphicsNotes ?? []).map((note) => (
            <span key={note} className="block">
              {note}
            </span>
          ))}
        </ListNote>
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
  const isGuideOnOverview = panel === "overview" && isGuideOffered;

  const hideSetup = () => {
    hideSetupGuide();
    setIsSetupHidden(true);
  };

  useEffect(() => {
    if (
      panel === "overview" &&
      isEverythingRead &&
      libraries.length === 0 &&
      !isSetupHidden &&
      !hasBeenTakenToSetup()
    ) {
      markTakenToSetup();
      onPanel("libraries");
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
      variants={staggerVariants}
      initial="hidden"
      animate="shown"
      exit="gone"
      className="flex w-full flex-col gap-4"
    >
      {isShown ? (
        <div className="pointer-events-none fixed end-4 bottom-4 z-40 flex flex-col items-end gap-2">
          <WhatsNewInValence
            onOpenUpdates={() => {
              showPanel("updates");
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
                showPanel("libraries");
              }}
              onOpenSettings={() => {
                showPanel("settings");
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
                (isGuideOnOverview || (panel === "libraries" && isGuideOffered)) &&
                (concern.id === "no-libraries" || concern.id === "no-catalogue-key")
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

      <div className={panel === "overview" ? undefined : "hidden md:block"}>
        <StatStrip
          stats={[
            {
              label: t("screens.adminArea.processor"),
              value: <FormattedNumber value={Math.round(resources?.systemCpuPercent ?? 0)} />,
              unit: "%",
              fraction: (resources?.systemCpuPercent ?? 0) / 100,
              trend: recent.processor,

              trendMax: 100,

              tone: "accent",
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
              label: t("screens.adminArea.memory"),
              value: memory === null ? "—" : <FormattedBytes bytes={memory.usedBytes} />,
              ...(memory === null || memory.totalBytes <= 0
                ? {}
                : {
                    unit: t("screens.adminArea.statStrip.ofTotal", {
                      total: formatBytes(memory.totalBytes),
                    }),
                  }),
              fraction:
                memory === null || memory.totalBytes <= 0
                  ? 0
                  : memory.usedBytes / memory.totalBytes,
              trend: recent.memory.filter((value) => value !== null),

              trendMax: 100,

              tone: "success",
              ...(hardware === null ? {} : { info: <MemoryInfo hardware={hardware} /> }),
            },
            {
              label: t("screens.adminArea.graphics"),
              value: graphicsFigure.value,
              ...(graphicsFigure.unit === undefined ? {} : { unit: graphicsFigure.unit }),
              ...(graphicsFigure.fraction === undefined
                ? {}
                : { fraction: graphicsFigure.fraction }),
              ...(recent.graphics.every((value) => value === null)
                ? {}
                : {
                    trend: recent.graphics.filter((value) => value !== null),

                    trendMax: 100,

                    tone: "attention",
                  }),
              info: graphicsInfo,
            },
            {
              label: t("screens.adminArea.storage"),
              ...(hardware === null || hardware.drives.length === 0
                ? {}
                : { info: <DriveList hardware={hardware} activity={resources?.drives ?? []} /> }),
              value:
                mediaDisk === null ? (
                  "—"
                ) : (
                  <FormattedBytes bytes={mediaDisk.totalBytes - mediaDisk.availableBytes} />
                ),
              ...(mediaDisk === null || mediaDisk.totalBytes <= 0
                ? {}
                : {
                    unit: t("screens.adminArea.statStrip.ofTotal", {
                      total: formatBytes(mediaDisk.totalBytes),
                    }),
                  }),
              ...(mediaDisk === null || mediaDisk.totalBytes <= 0
                ? {}
                : {
                    fraction:
                      (mediaDisk.totalBytes - mediaDisk.availableBytes) / mediaDisk.totalBytes,
                  }),
              ...(recent.storage.every((value) => value === null)
                ? {}
                : {
                    trend: recent.storage.filter((value) => value !== null),

                    trendMax: Math.max(recent.storageCeiling, mediaDisk?.totalBytes ?? 0),

                    tone: "quiet",
                  }),
            },
            {
              label: t("common.network"),
              ...(resources?.network === null || resources?.network === undefined
                ? { value: "—" }
                : rateFigure(
                    resources.network.receivedBytesPerSecond,
                    resources.network.sentBytesPerSecond,
                  )),
              ...(recent.received.every((value) => value === null)
                ? {}
                : {
                    trend: recent.received.map((value) => value ?? 0),
                    secondTrend: recent.sent.map((value) => value ?? 0),
                    secondTone: "success",
                    trendMax: recent.networkCeiling,

                    tone: "info",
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
          className="flex flex-wrap items-center gap-3 rounded-xl border border-error/40 bg-error/10 px-5 py-4 font-body text-sm text-text"
        >
          <Icon of={TriangleAlertIcon} size={18} tone="danger" className="shrink-0" />
          {t("screens.adminArea.someOfThisCouldNotBeRead")}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              void loadAll();
            }}
          >
            {t("common.tryAgain")}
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
                        search: "",
                        show: "all",
                        sort: "title",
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
            <div className="flex min-h-[calc(100dvh-5.5rem)] flex-col gap-4">
              <CalendarCard overview={overview} />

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
                  showPanel("settings");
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
            </div>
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

              <OnScreenCard />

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
                    t("screens.adminArea.confirmedCountReEncodes", { count: confirmed }),
                    failureOfAnswer(
                      confirmed === ids.length,
                      t("screens.adminArea.someCouldNotBeConfirmed"),
                    ),
                  );

                  await Promise.all([reloadReencodes(), loadAll()]);
                }}
                onStop={async (one) => {
                  const stopped = tellOutcome(
                    t("screens.adminArea.stoppedTheReEncode"),
                    failureOfAnswer(
                      await cancelReencode(one.id),
                      t("screens.adminArea.thatReEncodeCouldNotBe"),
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
                showPanel("jobs", { view: "jobs" });
              }}
            />
          </TabPanel>

          <TabPanel value="updates">
            <UpdatesPanel />
          </TabPanel>

          <TabPanel value="plugins">
            <PluginsPanel
              onOpenLogs={(search) => {
                showPanel("jobs", search);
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

                if (tellOutcome(t("screens.adminArea.webhookCreated"), failureOfRefusal(refusal))) {
                  setCreatedWebhook(created);
                  await reloadWebhooks();
                }

                return refusal;
              }}
              onEdit={async (id, change) => {
                const refusal = await changeWebhook(id, change);

                if (tellOutcome(t("screens.adminArea.webhookSaved"), failureOfRefusal(refusal))) {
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
                      ? t("screens.adminArea.webhookTurnedOn")
                      : t("screens.adminArea.webhookTurnedOff"),
                    failureOfRefusal(refusal),
                  );

                  return reloadWebhooks();
                });
              }}
              onDelete={(id) => {
                void deleteWebhook(id).then((refusal) => {
                  tellOutcome(t("screens.adminArea.webhookDeleted"), failureOfRefusal(refusal));

                  return reloadWebhooks();
                });
              }}
              onTest={(id) => {
                void testWebhook(id).then((refusal) => {
                  tellOutcome(t("screens.adminArea.sentATestDelivery"), failureOfRefusal(refusal));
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
                  tellOutcome(t("screens.adminArea.deliveredItAgain"), failureOfRefusal(refusal));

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
          libraries.find((library) => library.id === correcting?.libraryId)?.kind === "shows"
        }
        onClose={() => {
          setCorrecting(null);
        }}
        onCorrected={(jobId) => {
          const libraryId = correcting?.libraryId ?? null;

          void (
            jobId === null || libraryId === null
              ? Promise.resolve()
              : watchJob(libraryId, "library.readAgain", jobId)
          ).then(readTheLibraryAgain);
        }}
      />

      <CorrectionPicker<MusicCatalogueHit>
        title={correctingAlbum?.title ?? null}
        detail={t("screens.adminArea.choosingHereSaysWhichRecordThis")}
        searchLabel={t("screens.adminArea.searchForARecord")}
        startingQuery={
          correctingAlbum === null ? "" : `${correctingAlbum.artist.name} ${correctingAlbum.title}`
        }
        search={searchAlbumMatches}
        drawMatches={(matches, _busyId, choose) => (
          <MusicMatchList matches={matches} onChoose={choose} />
        )}
        keyOf={(match) => match.musicBrainzId}
        choose={(match) =>
          correctingAlbum === null
            ? Promise.resolve(t("screens.adminArea.noAlbumIsBeingCorrected"))
            : correctAlbum(correctingAlbum.id, match)
        }
        forget={() =>
          correctingAlbum === null
            ? Promise.resolve(t("screens.adminArea.noAlbumIsBeingCorrected"))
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
        of={editingChapters === null ? null : { kind: "books", id: editingChapters.id }}
        name={editingChapters?.title ?? ""}
        onClose={() => {
          setEditingChapters(null);
        }}
      />

      <AudiobookMatchDialog
        book={correctingBook?.layout === "audio" ? correctingBook : null}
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
          correctingBook === null || correctingBook.layout === "audio" ? null : correctingBook.title
        }
        detail={t("screens.adminArea.choosingHereTakesThisBooksTitle")}
        searchLabel={t("common.searchForABook")}
        startingQuery={
          correctingBook === null
            ? ""
            : [correctingBook.title, ...(correctingBook.authors ?? []).slice(0, 1)].join(" ")
        }
        search={searchBookMatches}
        drawMatches={(matches, busyId, choose) => (
          <PosterMatchList
            matches={matches.map((match) => ({
              id: match.openLibraryId.toString(),
              title: match.title,
              year: match.year,
              detail: match.author ?? t("screens.adminArea.authorUnknown"),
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
            ? Promise.resolve(t("screens.adminArea.noBookIsBeingCorrected"))
            : correctBook(correctingBook.id, match.openLibraryId)
        }
        forget={() =>
          correctingBook === null
            ? Promise.resolve(t("screens.adminArea.noBookIsBeingCorrected"))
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
        mediaId={choosingMoment?.id ?? ""}
        title={choosingMoment?.title ?? ""}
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
            t("screens.adminArea.startedReEncoding"),
            failureOfAnswer(isStarted, t("screens.adminArea.nothingCouldBeReEncoded")),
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
            t("screens.adminArea.keptTheNewEncodeAndRemoved"),
            failureOfAnswer(
              await confirmReencode(id),
              t("screens.adminArea.thatCouldNotBeConfirmed"),
            ),
          );

          await Promise.all([reloadReencodes(), loadAll()]);

          return done;
        }}
        onReject={async (id) => {
          const done = tellOutcome(
            t("screens.adminArea.putTheOriginalBack"),
            failureOfAnswer(await rejectReencode(id), t("common.thatCouldNotBePutBack")),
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

AdminArea.displayName = "AdminArea";

export { AdminArea };
