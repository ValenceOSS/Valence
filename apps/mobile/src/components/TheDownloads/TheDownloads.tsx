import { holdsSearch } from "@ValenceCore/functions/holdsSearch";
import { translateMessageIfAny } from "@ValenceI18n/translateMessageIfAny";
import { t } from "@ValenceI18n/t";
import { Disc, Download as DownloadIcon, Film, Headphones, Tv } from "@keyline-icons/react-native";
import {
  Bin as BinFilled,
  Pause as PauseFilled,
  Play as PlayFilled,
  RotateCcw as RotateCcwFilled,
  Download as DownloadFilled,
} from "@keyline-icons/react-native/fill";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { forgetDownload } from "@ValenceClient/downloads/fetchDownloads";
import {
  dropAFile,
  keepAFile,
  pauseAFile,
  posterForAFile,
} from "@ValenceClient/downloads/keepingFiles";
import { useHeldFiles } from "@ValenceClient/downloads/useHeldFiles";
import { standingOfKeptListening } from "@ValenceClient/downloads/standingOfKeptListening";
import { useKeptListening } from "@ValenceClient/downloads/useKeptListening";
import { platformInUse } from "@ValenceClient/platform/installPlatform";
import { AKeptListeningRow } from "@ValenceMobile/components/TheDownloads/components/AKeptListeningRow/AKeptListeningRow";
import { downloadQueries } from "@ValenceClient/query/downloadQueries";
import { ASplitButton } from "@ValenceMobile/components/ASplitButton/ASplitButton";
import { ADownloadCard } from "@ValenceMobile/components/TheDownloads/components/ADownloadCard/ADownloadCard";
import { AShowRow } from "@ValenceMobile/components/TheDownloads/components/AShowRow/AShowRow";
import { AStorageSummary } from "@ValenceMobile/components/TheDownloads/components/AStorageSummary/AStorageSummary";
import { DOWNLOAD_KIND_COLOURS } from "@ValenceMobile/components/TheDownloads/DOWNLOAD_KIND_COLOURS";
import { theColours } from "@ValenceMobile/theme/theColours";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import { onThisServer } from "@ValenceMobile/platform/onThisServer";
import { heldStillOf } from "@ValenceMobile/platform/heldStillOf";
import { factsOfADownload } from "@ValenceClient/downloads/factsOfADownload";
import { Screen } from "@ValenceMobile/components/Screen/Screen";
import { Words } from "@ValenceMobile/components/Words/Words";
import { ACardHead } from "@ValenceMobile/components/ACardHead/ACardHead";
import { GROUPS_SEE_THROUGH } from "@ValenceMobile/components/AGroup/GROUPS_SEE_THROUGH";
import { ANothingHere } from "@ValenceMobile/components/ANothingHere/ANothingHere";
import type { Download } from "@ValenceContracts/schemas/Download";
import type { HeldFile } from "@ValenceContracts/schemas/HeldFile";
import type { KeptListening } from "@ValenceContracts/schemas/KeptListening";
import { AGroup } from "@ValenceMobile/components/AGroup/AGroup";
import { AnAccountRow } from "@ValenceMobile/components/AnAccountRow/AnAccountRow";
import type { TheDownloadsProps } from "@ValenceMobile/components/TheDownloads/TheDownloads.types";

type ARow = {
  id: string;
  title: string;
  shownAs?: string;
  download: Download | null;
  held: HeldFile | null;
};

const ROW_WORDS_FROM = 90;

const LINES_FROM = 50;

const SHOW_WORDS_FROM = 74;

const EPISODE_WORDS_FROM = 138;

/**
 * Which programme an episode belongs to, by the programme's id where it is known and its name
 * where it is not, so two programmes of the same name stay apart.
 *
 * @param episode - The episode.
 * @returns The programme's key.
 */
const showKeyOf = (episode: ARow): string =>
  episode.download?.seriesId ??
  episode.held?.seriesId ??
  episode.download?.seriesTitle ??
  episode.held?.seriesTitle ??
  episode.title;

/**
 * What the programme an episode belongs to is called.
 *
 * @param episode - The episode, or nothing.
 * @returns The programme's name.
 */
const showTitleOf = (episode: ARow | undefined): string =>
  episode?.download?.seriesTitle ?? episode?.held?.seriesTitle ?? episode?.title ?? "";

/**
 * What an episode itself is called, without its programme's name.
 *
 * @param episode - The episode.
 * @returns Its own name.
 */
const episodeTitleOf = (episode: ARow): string =>
  episode.download?.title ?? episode.held?.title ?? episode.title;

/**
 * Episodes gathered under the programme each belongs to, the programmes in the order their first
 * episode is listed.
 *
 * @param episodes - The episodes.
 * @returns Each programme's key, with its episodes.
 */
const byShow = (episodes: ARow[]): [string, ARow[]][] => {
  const shows = new Map<string, ARow[]>();

  for (const episode of episodes) {
    shows.set(showKeyOf(episode), [...(shows.get(showKeyOf(episode)) ?? []), episode]);
  }

  return [...shows];
};

/**
 * Whether a download is an episode of a programme rather than a film.
 *
 * @param row - The download.
 * @returns Whether it belongs to a programme.
 */
const isAnEpisode = (row: ARow): boolean =>
  (row.download?.seriesTitle ?? row.held?.seriesTitle ?? null) !== null;

/**
 * What has been downloaded, grouped by kind — films, shows, music and audiobooks, each under its
 * name on one card, or, where each kind has a page of its own, one card headed by how much room
 * they take on the phone, as the phone's own storage page is, with a row for each kind in its
 * colour saying how many are on the phone, not those still to come, and how much they take —
 * every film and episode with its poster, its quality, size and length: what the server is
 * preparing, what is ready to fetch, and what this phone keeps — how far each has got, a way to
 * pause and pick up a fetch, to watch what is here, to take it off the phone, and, asked first, to
 * have the server forget it altogether.
 *
 * What the phone keeps is listed even where the server cannot be reached, since that is when it is
 * wanted.
 *
 * @param onWatch - Told to play a film this phone keeps.
 * @param onPlaying - Told music or an audiobook this phone keeps has started, and which player has
 *   it.
 * @param onBack - Told somebody is done with it, where it was opened from somewhere rather than
 *   being a tab of its own.
 * @param header - What stands above it where it slides in beneath the library's bar, as Search
 *   does, over the library's own background; its title is then the bar's.
 * @param onScrolled - Told whether it has been scrolled from its top.
 * @param searchingFor - What was typed in the library's bar, which only the downloads whose name
 *   holds it are listed for.
 * @param isBare - Whether it draws only what it holds, for another page to hold it, as the
 *   profile does.
 * @param kind - The one kind of download to list, on a page of its own, where only one is; shows
 *   are listed by programme, each under its name, with each episode called by its own.
 * @param show - The one programme whose episodes to list, on a page of their own, by its key,
 *   saying nothing is downloaded once the last of them is forgotten.
 * @param onOpenShow - Told which programme somebody wants to see, where each opens a page of its
 *   own: given, shows are listed a row a programme, saying how many episodes and how much room.
 * @param onOpenKind - Told which kind somebody wants to see, where each kind opens a page of its
 *   own: given, it lists the kinds there are, with how many of each, rather than the downloads,
 *   and beneath them whatever is not on the phone yet, under a heading of its own.
 */
const TheDownloads = ({
  onWatch,
  onPlaying = () => {},
  onBack,
  header,
  onScrolled,
  searchingFor = "",
  isBare = false,
  kind,
  onOpenKind,
  show,
  onOpenShow,
}: TheDownloadsProps) => {
  const cache = useQueryClient();
  const colours = useTheColours();
  const isDark = colours.surface === theColours.dark.surface;
  const downloads = useQuery(downloadQueries.all());
  const held = useHeldFiles();
  const heldById = new Map(held.map((file) => [file.downloadId, file]));
  const listed = new Set((downloads.data ?? []).map((download) => download.id));
  const rows: ARow[] = [
    ...(downloads.data ?? []).map((download) => ({
      id: download.id,
      title:
        download.seriesTitle === null
          ? download.title
          : `${download.seriesTitle} — ${download.title}`,
      download,
      held: heldById.get(download.id) ?? null,
    })),
    ...held
      .filter((file) => !listed.has(file.downloadId))
      .map((file) => ({
        id: file.downloadId,
        title: file.seriesTitle === null ? file.title : `${file.seriesTitle} — ${file.title}`,
        download: null,
        held: file,
      })),
  ];

  const shown = rows.filter((row) => holdsSearch(row.title, searchingFor));
  const listening = useKeptListening();
  const listeningShown = listening.here.filter((kept) => holdsSearch(kept.title, searchingFor));

  const reread = () => cache.invalidateQueries({ queryKey: downloadQueries.all().queryKey });

  const forget = (row: ARow) => {
    Alert.alert(
      t("common.forgetTitle", { title: row.title }),
      t("phone.theDownloads.itComesOffThisPhoneAnd"),
      [
        { text: t("common.keepIt"), style: "cancel" },
        {
          text: t("phone.theDownloads.forgetIt"),
          style: "destructive",
          onPress: () => {
            void dropAFile(row.id)
              .then(async () => (row.download === null ? true : forgetDownload(row.id)))
              .catch(() => false)
              .finally(() => {
                void reread();
              });
          },
        },
      ],
    );
  };

  const artworkOf = (row: ARow): string | null => {
    const mediaId = row.held?.mediaId ?? row.download?.mediaId ?? null;

    return row.held?.hasPoster === true
      ? posterForAFile(row.held.downloadId)
      : mediaId === null
        ? null
        : onThisServer(artworkUrl(mediaId, "poster", { size: "small" }));
  };

  const drawRow = (row: ARow) => {
    const { download, held: file } = row;
    const fraction =
      file !== null && file.state !== "here"
        ? file.ofBytes === null || file.ofBytes === 0
          ? 0
          : file.bytes / file.ofBytes
        : download?.state === "preparing"
          ? download.progress
          : null;
    const says =
      file?.state === "here"
        ? t("common.onThisPhone")
        : file?.state === "fetching"
          ? [
              t("common.downloading"),
              file.ofBytes === null
                ? null
                : t("common.doneOfTotal", {
                    done: formatBytes(file.bytes),
                    total: formatBytes(file.ofBytes),
                  }),
              file.bytesPerSecond === null ? null : `${formatBytes(file.bytesPerSecond)}/s`,
            ]
              .filter((part) => part !== null)
              .join(" · ")
          : file?.state === "paused"
            ? t("common.paused")
            : file?.state === "failed"
              ? (file.failure ?? t("common.downloadFailed"))
              : download?.state === "preparing"
                ? t("common.theServerIsPreparingIt")
                : download?.state === "ready"
                  ? t("phone.theDownloads.readyToFetch")
                  : download?.state === "failed"
                    ? (translateMessageIfAny(download.failure) ??
                      t("phone.theDownloads.couldNotBePrepared"))
                    : t("common.waiting");

    const facts = factsOfADownload(download, file);
    const mediaId = file?.mediaId ?? download?.mediaId ?? null;
    const artwork =
      show === undefined || mediaId === null
        ? artworkOf(row)
        : file?.hasStill === true
          ? heldStillOf(file.downloadId)
          : onThisServer(artworkUrl(mediaId, "backdrop", { size: "small" }));

    return (
      <ADownloadCard
        key={row.id}
        title={row.shownAs ?? row.title}
        artwork={artwork}
        isWide={show !== undefined}
        facts={facts}
        says={says}
        isFailed={file?.state === "failed" || download?.state === "failed"}
        fraction={fraction}
        progressLabel={t("common.howFarTitleHasDownloaded", { title: row.title })}
      >
        <ASplitButton
          parts={[
            ...(file?.state === "here"
              ? [
                  {
                    icon: PlayFilled,
                    tone: "bold" as const,
                    label: t("phone.theDownloads.watchTitle", { title: row.title }),
                    onPress: () => {
                      onWatch(file);
                    },
                  },
                ]
              : []),
            ...(file?.state === "fetching" || file?.state === "paused"
              ? [
                  {
                    icon: file.state === "paused" ? PlayFilled : PauseFilled,
                    label:
                      file.state === "paused"
                        ? t("common.carryOnFetchingTitle", { title: row.title })
                        : t("common.pauseTitle", { title: row.title }),
                    onPress: () => {
                      void pauseAFile(row.id, file.state !== "paused");
                    },
                  },
                ]
              : []),
            ...(file?.state === "failed"
              ? [
                  {
                    icon: RotateCcwFilled,
                    label: t("phone.theDownloads.tryTitleAgain", { title: row.title }),
                    onPress: () => {
                      void pauseAFile(row.id, false);
                    },
                  },
                ]
              : []),
            ...(file === null && download?.state === "ready"
              ? [
                  {
                    icon: DownloadFilled,
                    label: t("phone.theDownloads.keepTitleOnThisPhone", { title: row.title }),
                    onPress: () => {
                      void keepAFile(download);
                    },
                  },
                ]
              : []),
            {
              icon: BinFilled,
              tone: "danger" as const,
              label: t("phone.theDownloads.forgetTitle", { title: row.title }),
              onPress: () => {
                forget(row);
              },
            },
          ]}
        />
      </ADownloadCard>
    );
  };

  const bytesOfRows = (kept: ARow[]) => kept.reduce((sum, row) => sum + (row.held?.bytes ?? 0), 0);
  const bytesOfKept = (kept: KeptListening[]) =>
    kept.reduce(
      (sum, one) =>
        sum + standingOfKeptListening(listening, one, platformInUse().listeningFiles.canPlay).bytes,
      0,
    );

  const hereOfRows = (kept: ARow[]) => kept.filter((row) => row.held?.state === "here").length;

  const isKeptHere = (one: KeptListening) =>
    standingOfKeptListening(listening, one, platformInUse().listeningFiles.canPlay).state ===
    "here";

  const hereOfKept = (kept: KeptListening[]) => kept.filter(isKeptHere).length;

  const comingRows = shown.filter((row) => row.held?.state !== "here");
  const comingKept = listeningShown.filter((one) => !isKeptHere(one));

  const drawKept = (kept: KeptListening) => (
    <AKeptListeningRow
      key={`${kept.kind}-${kept.id}`}
      kept={kept}
      standing={standingOfKeptListening(listening, kept, platformInUse().listeningFiles.canPlay)}
      onPlaying={onPlaying}
    />
  );

  const sections = [
    {
      id: "films" as const,
      icon: Film,
      title: t("common.films"),
      lineFrom: ROW_WORDS_FROM,
      rows: shown.filter((row) => !isAnEpisode(row)).map(drawRow),
      bytes: bytesOfRows(shown.filter((row) => !isAnEpisode(row))),
      here: hereOfRows(shown.filter((row) => !isAnEpisode(row))),
    },
    {
      id: "shows" as const,
      icon: Tv,
      title: t("common.shows"),
      lineFrom: ROW_WORDS_FROM,
      rows: shown.filter(isAnEpisode).map(drawRow),
      bytes: bytesOfRows(shown.filter(isAnEpisode)),
      here: hereOfRows(shown.filter(isAnEpisode)),
    },
    {
      id: "music" as const,
      icon: Disc,
      title: t("common.music"),
      lineFrom: 16,
      rows: listeningShown.filter((kept) => kept.kind !== "audiobook").map(drawKept),
      bytes: bytesOfKept(listeningShown.filter((kept) => kept.kind !== "audiobook")),
      here: hereOfKept(listeningShown.filter((kept) => kept.kind !== "audiobook")),
    },
    {
      id: "audiobooks" as const,
      icon: Headphones,
      title: t("screens.adminArea.cataloguePanel.audiobooks"),
      lineFrom: 16,
      rows: listeningShown.filter((kept) => kept.kind === "audiobook").map(drawKept),
      bytes: bytesOfKept(listeningShown.filter((kept) => kept.kind === "audiobook")),
      here: hereOfKept(listeningShown.filter((kept) => kept.kind === "audiobook")),
    },
  ].filter((section) => section.rows.length > 0 && (kind === undefined || section.id === kind));
  const opens = kind === undefined ? onOpenKind : undefined;
  const hasAny =
    show !== undefined
      ? rows.some((row) => isAnEpisode(row) && showKeyOf(row) === show)
      : kind === undefined
        ? rows.length + listening.here.length > 0
        : (kind === "films" || kind === "shows"
            ? rows.filter((row) => isAnEpisode(row) === (kind === "shows")).length
            : listening.here.filter(
                (kept) => (kept.kind === "audiobook") === (kind === "audiobooks"),
              ).length) > 0;

  const contents = (
    <>
      {hasAny && sections.length === 0 ? (
        <Words tone="muted">{t("phone.theDownloads.noDownloadIsCalledThat")}</Words>
      ) : !hasAny ? (
        <ANothingHere
          of={DownloadIcon}
          title={t("phone.theDownloads.nothingDownloadedYet")}
          detail={t("phone.theDownloads.downloadSomethingFromItsPage")}
        />
      ) : opens !== undefined ? (
        <>
          <AGroup lineFrom={LINES_FROM} isSeeThrough={false}>
            <AStorageSummary
              kept={sections.map((section) => ({
                id: section.id,
                bytes: section.bytes,
                here: section.here,
              }))}
            />
            {sections.map((section) => (
              <AnAccountRow
                key={section.id}
                icon={section.icon}
                iconColour={DOWNLOAD_KIND_COLOURS[isDark ? "dark" : "light"][section.id]}
                says={section.title}
                value={[section.here.toString(), formatBytes(section.bytes)].join(" · ")}
                onPress={() => {
                  opens(section.id);
                }}
              />
            ))}
          </AGroup>
          {comingRows.length + comingKept.length === 0 ? null : (
            <AGroup
              title={t("phone.theDownloads.stillToDownload")}
              lineFrom={comingRows.length > 0 ? ROW_WORDS_FROM : 16}
            >
              {comingRows.map(drawRow)}
              {comingKept.map(drawKept)}
            </AGroup>
          )}
        </>
      ) : kind === "shows" && show !== undefined ? (
        <AGroup lineFrom={EPISODE_WORDS_FROM}>
          {(byShow(shown.filter(isAnEpisode)).find(([key]) => key === show)?.[1] ?? []).map((row) =>
            drawRow({ ...row, shownAs: episodeTitleOf(row) }),
          )}
        </AGroup>
      ) : kind === "shows" && onOpenShow !== undefined ? (
        <AGroup lineFrom={SHOW_WORDS_FROM}>
          {byShow(shown.filter(isAnEpisode)).map(([key, episodes]) => (
            <AShowRow
              key={key}
              show={showTitleOf(episodes[0])}
              artwork={episodes[0] === undefined ? null : artworkOf(episodes[0])}
              facts={[
                t("common.count.episodes", { count: episodes.length }),
                formatBytes(bytesOfRows(episodes)),
              ].join(" · ")}
              onPress={() => {
                onOpenShow(key);
              }}
            />
          ))}
        </AGroup>
      ) : kind === "shows" ? (
        byShow(shown.filter(isAnEpisode)).map(([key, episodes]) => (
          <AGroup key={key} title={showTitleOf(episodes[0])} lineFrom={ROW_WORDS_FROM}>
            {episodes.map((row) => drawRow({ ...row, shownAs: episodeTitleOf(row) }))}
          </AGroup>
        ))
      ) : (
        sections.map((section) => (
          <AGroup
            key={section.id}
            {...(kind === undefined ? { title: section.title } : {})}
            lineFrom={section.lineFrom}
          >
            {section.rows}
          </AGroup>
        ))
      )}
    </>
  );

  return isBare ? (
    contents
  ) : (
    <GROUPS_SEE_THROUGH.Provider value={header === undefined}>
      <Screen
        scrolls
        isSeeThrough={header !== undefined}
        {...(onBack === undefined ? {} : { onBack })}
        {...(onScrolled === undefined ? {} : { onScrolled })}
      >
        {header ?? <ACardHead title={t("common.downloads")} />}
        {contents}
      </Screen>
    </GROUPS_SEE_THROUGH.Provider>
  );
};

TheDownloads.displayName = "TheDownloads";

export { TheDownloads };
