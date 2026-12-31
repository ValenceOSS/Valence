import { requestSongAlone } from "@ValenceNative/requests/requestSongAlone";
import { useMayRequestSongs } from "@ValenceClient/requests/useMayRequestSongs";
import { useRereadAfterSongRequest } from "@ValenceClient/requests/useRereadAfterSongRequest";
import { CircleSlash, Download, Hourglass, X } from "@keyline-icons/react-native";
import { isMusicRequest } from "@ValenceContracts/functions/isMusicRequest";
import { askableReadAgainIn } from "@ValenceClient/requests/askableReadAgainIn";
import { Plus } from "@keyline-icons/react-native/fill";
import { useMe } from "@ValenceClient/requests/useMe";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, StyleSheet, View } from "react-native";
import { ARemotePicture } from "@ValenceMobile/components/ARemotePicture/ARemotePicture";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import {
  askForMedia,
  joinMediaRequest,
  removeMediaRequest,
} from "@ValenceClient/requests/fetchMediaRequests";
import { describeOthersStillWanting } from "@ValenceClient/requests/describeOthersStillWanting";
import { describeWhoElseAsked } from "@ValenceClient/requests/describeWhoElseAsked";
import { describeMyProfileAsk } from "@ValenceClient/requests/describeMyProfileAsk";
import { mayJoinRequest } from "@ValenceClient/requests/mayJoinRequest";
import { askersOf } from "@ValenceContracts/functions/askersOf";
import { isAskedByMe } from "@ValenceContracts/functions/isAskedByMe";
import { seasonsWithItemsOf } from "@ValenceClient/requests/seasonsWithItemsOf";
import { useRequestableKinds } from "@ValenceClient/requests/useRequestableKinds";
import { useRequestableBookFormats } from "@ValenceClient/requests/useRequestableBookFormats";
import { firstBookFormatsOf } from "@ValenceClient/requests/firstBookFormatsOf";
import { describeAskableFacts } from "@ValenceClient/requests/describeAskableFacts";
import { describeStanding } from "@ValenceClient/requests/describeStanding";
import { progressOfRequest } from "@ValenceClient/requests/progressOfRequest";
import { describeDownloadLine } from "@ValenceClient/requests/describeDownloadLine";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Screen } from "@ValenceMobile/components/Screen/Screen";
import { AMenu } from "@ValenceMobile/components/AMenu/AMenu";
import { Words } from "@ValenceMobile/components/Words/Words";
import { TheSeasons } from "@ValenceMobile/components/AnAskable/components/TheSeasons/TheSeasons";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { askLinkedServer } from "@ValenceClient/linking/askLinkedServer";
import { askingFor } from "@ValenceClient/requests/askingFor";
import { ALabelledToggle } from "@ValenceMobile/components/ALabelledToggle/ALabelledToggle";
import { ABookHead } from "@ValenceMobile/components/ABookHead/ABookHead";
import { ABookAbout } from "@ValenceMobile/components/ABookAbout/ABookAbout";
import { groupReleases } from "@ValenceClient/requests/groupReleases";
import { RELEASE_TYPE_NAMES } from "@ValenceClient/requests/RELEASE_TYPE_NAMES";
import { DEFAULT_RELEASE_TYPES, RELEASE_TYPES } from "@ValenceContracts/schemas/MediaRequest";
import { AManyChoices } from "@ValenceMobile/components/AManyChoices/AManyChoices";
import { pictureOnThisServer } from "@ValenceMobile/platform/pictureOnThisServer";
import { TheTracks } from "@ValenceMobile/components/AnAskable/components/TheTracks/TheTracks";
import type { ASymbol } from "@ValenceMobile/components/AMenu/AMenu.types";
import type { BookFormat, ReleaseType } from "@ValenceContracts/schemas/MediaRequest";
import { linkingQueries } from "@ValenceClient/query/linkingQueries";
import type { AnAskableProps } from "@ValenceMobile/components/AnAskable/AnAskable.types";
import { symbolOfQuality } from "@ValenceMobile/components/AnAskable/symbolOfQuality";
import { t } from "@ValenceI18n/t";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";
import { ABadgeRow } from "@ValenceMobile/components/ABadgeRow/ABadgeRow";
import { ACardPart } from "@ValenceMobile/components/ACardPart/ACardPart";
import { AHairline } from "@ValenceMobile/components/AHairline/AHairline";
import { AnOverview } from "@ValenceMobile/components/AnOverview/AnOverview";
import { APlayButton } from "@ValenceMobile/components/APlayButton/APlayButton";
import { ARising } from "@ValenceMobile/components/ARising/ARising";
import { AGlassCircle } from "@ValenceMobile/components/AGlassCircle/AGlassCircle";
import { ATintedGround } from "@ValenceMobile/components/ATintedGround/ATintedGround";
import { ATitleHead } from "@ValenceMobile/components/ATitleHead/ATitleHead";
import { askableWhileReading } from "@ValenceClient/requests/askableWhileReading";
import { saidByTheServer } from "@ValenceClient/query/saidByTheServer";
import { catalogueTrailerStreamUrl } from "@ValenceClient/requests/catalogueTrailerStreamUrl";
import { TheCast } from "@ValenceMobile/components/TheCast/TheCast";
import { usePictureTint } from "@ValenceMobile/hooks/usePictureTint";
import { GROUND } from "@ValenceMobile/theme/GROUND";
import { AChooseSourceSheet } from "@ValenceMobile/components/AChooseSourceSheet/AChooseSourceSheet";
import { screenOfProfile } from "@ValenceClient/streams/screenOfProfile";
import { useMayStream } from "@ValenceClient/streams/useMayStream";
import { usePlayFromSource } from "@ValenceClient/streams/usePlayFromSource";
import { thePhonesProfile } from "@ValenceMobile/playback/thePhonesProfile";

const WHILE_IT_MOVES = 5000;

const HAS_ARRIVED: ReadonlySet<string> = new Set(["filed", "available"]);

const BOOK_FORMAT_CHOICES: readonly {
  id: string;
  formats: readonly BookFormat[];
  label: () => string;
  symbol: ASymbol;
}[] = [
  { id: "ebook", formats: ["ebook"], label: () => t("common.ebook"), symbol: "book.closed" },
  {
    id: "audiobook",
    formats: ["audiobook"],
    label: () => t("common.audiobook"),
    symbol: "headphones",
  },
  {
    id: "both",
    formats: ["ebook", "audiobook"],
    label: () => t("screens.bookDialog.ebookAndAudiobook"),
    symbol: "books.vertical",
  },
];

const styles = StyleSheet.create({
  about: { gap: 12 },
  cover: { alignSelf: "center", aspectRatio: 1, borderRadius: 14, width: "62%" },
  doing: { gap: 10 },
  headline: { alignItems: "center", gap: 8 },
  release: { gap: 2, paddingVertical: 8 },
  releases: { gap: 4 },
  round: { borderRadius: 999 },
});

/**
 * Whether a kind of request is one the library opens as a film or programme.
 *
 * @param kind - The kind.
 * @returns Whether it is a film or a programme.
 */
const isWatched = (kind: string): kind is "film" | "series" => kind === "film" || kind === "series";

/**
 * Something from the catalogue — a film, a programme, an artist, an album or a book: what it is,
 * whether it is here or asked for, and the way to ask for it.
 *
 * It is drawn as a title the library holds is: its backdrop edge to edge with its lettering over
 * it, the page tinted with the backdrop's colour, its facts centred under that, then one wide
 * button for the main thing to do with it — asking for it, playing it from a source, watching a
 * linked server's copy or wanting it too. A request under way is that button saying how it is
 * going, its bar showing how far it has downloaded, split with a way to take it back; then what it
 * is about, its genres and who is in it.
 *
 * A programme is asked for a season at a time, or every season, and whether new seasons come too;
 * one already asked for can have more seasons added. Where the server offers more than one
 * quality, asking drops a menu of them, each with its symbol, and choosing one asks for it in that
 * quality; where it offers one, or insists on one, asking asks at once. An artist is asked for
 * with the kinds of release to follow, and lists its albums to ask for one alone; an album lists
 * its songs; a book is asked for as an ebook, an audiobook or both.
 *
 * A film a source can play, for somebody who may play from sources, has Play first: it plays the
 * stream Valence would choose for this phone straight away, without downloading it, and Sources
 * beside it lists every stream to choose one; asking for it is still there, beneath.
 *
 * Somebody else's request names who asked and can be wanted too. Somebody can take back their own
 * request until it has arrived, and is asked first, because it throws away whatever has downloaded —
 * unless others want it too, when it stays for them.
 *
 * @param kind - Whether it is a film, a programme, an artist, an album or a book.
 * @param id - Its catalogue id.
 * @param isMore - Whether it is a programme the library holds some of, opened to ask for more of
 *   it: its seasons are offered, those held whole locked, in place of opening it in the library.
 * @param season - The one season to offer chosen, where more of one season is being asked for.
 * @param onOpen - Told to open it in the library, which a title already there is at once, in
 *   place of this page — it is never asked about, unless more of it is being asked for.
 * @param onAskAbout - Told to open one of an artist's albums to ask for, where that can be done.
 * @param onPlay - Told to play a film a source plays, once it is ready.
 * @param onLookAtPerson - Told whose page to open, for somebody in its cast the catalogue knows.
 * @param onBack - Told somebody is done with it.
 */
const AnAskable = ({
  kind,
  id,
  isMore = false,
  season,
  onOpen,
  onAskAbout,
  onPlay,
  onLookAtPerson,
  onBack,
}: AnAskableProps) => {
  const cache = useQueryClient();
  const colours = useTheColours();
  const asking = useQuery({
    ...requestsQueries.askable(kind, id),
    refetchInterval: (query) =>
      askableReadAgainIn(query.state.data, query.state.dataUpdateCount, WHILE_IT_MOVES),
  });
  const requests = useQuery(requestsQueries.mediaRequests());
  const offered = useQuery(requestsQueries.profilesOnOffer(kind, !isMusicRequest(kind)));
  const me = useMe();
  const kinds = useRequestableKinds();
  const maySongs = useMayRequestSongs();
  const reread = useRereadAfterSongRequest();
  const [seasons, setSeasons] = useState<number[] | null>(season === undefined ? null : [season]);
  const [followsNew, setFollowsNew] = useState(true);
  const [adding, setAdding] = useState<number[] | null>([]);
  const [addsFollowing, setAddsFollowing] = useState(false);
  const [releaseTypes, setReleaseTypes] = useState<ReleaseType[]>([...DEFAULT_RELEASE_TYPES]);
  const offeredFormats = useRequestableBookFormats();
  const bookFormats = firstBookFormatsOf(offeredFormats);
  const [isWholeSeries, setIsWholeSeries] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [finding, setFinding] = useState<"finding" | "found" | "none">("finding");
  const faces = useQuery(linkingQueries.faces());
  const title = asking.data;
  const isBook = kind === "book";
  const tint = usePictureTint(
    title === undefined
      ? null
      : isBook
        ? title.posterUrl === null
          ? null
          : pictureOnThisServer(title.posterUrl)
        : title.backdropUrl === null
          ? null
          : pictureOnThisServer(title.backdropUrl),
  );
  const heldAs =
    !isMore && title !== undefined && title.standing.status === "library"
      ? title.standing.mediaId
      : null;
  const mayStream = useMayStream();
  const isStreamable =
    mayStream &&
    onPlay !== undefined &&
    kind === "film" &&
    !isMore &&
    title !== undefined &&
    (title.standing.status === "askable" ||
      title.standing.status === "requested" ||
      title.standing.status === "linked");
  const [device] = useState(thePhonesProfile);
  const streaming = usePlayFromSource(
    isStreamable ? Number(id) : null,
    screenOfProfile(device, title?.runtimeMinutes ?? null),
    (mediaId) => {
      onPlay?.(mediaId);
    },
  );

  useEffect(() => {
    if (heldAs !== null && isWatched(kind)) {
      onOpen(kind, heldAs);
    }
  }, [heldAs, kind, onOpen]);
  const request = (requests.data ?? []).find((one) => one.id === title?.standing.requestId) ?? null;
  const progress = useQuery(requestsQueries.requestProgress(request?.state === "downloading"));
  const going = request === null ? null : progressOfRequest(request, progress.data ?? []);
  const saidOfGoing = going === null ? null : describeDownloadLine(going);
  const choices =
    offered.data?.forcedId === null && !isMusicRequest(kind) ? offered.data.choices : [];
  const needsMore =
    (kind === "artist" && releaseTypes.length === 0) ||
    (kind === "book" && bookFormats.length === 0);

  const isUnrequestable = !kinds.has(kind);
  const isAddingSeasons =
    !isUnrequestable &&
    kind === "series" &&
    title?.standing.status === "requested" &&
    request !== null &&
    request.approval !== "refused";
  const askedSeasons =
    request === null ? [] : (request.seasons ?? seasonsWithItemsOf(request.items));
  const isFollowedAlready =
    request !== null && (request.seasons === null || request.followsNewSeasons);
  const hasMoreToAdd =
    adding === null || adding.length > 0 || (addsFollowing && !isFollowedAlready);

  const send = async (profileId: string | null, formats: readonly BookFormat[] = bookFormats) => {
    setIsSending(true);
    setRefusal(null);

    if (title === undefined) {
      setIsSending(false);

      return;
    }

    const sent = await askForMedia({
      ...askingFor(title, seasons, releaseTypes, followsNew, [...formats], isWholeSeries),
      ...(profileId === null ? {} : { profileId }),
    });

    setIsSending(false);
    setRefusal(sent.refusal?.message ?? null);
    await cache.invalidateQueries({ queryKey: requestsQueries.key });
  };

  const addSeasons = async () => {
    setIsSending(true);
    setRefusal(null);

    const sent = await askForMedia({
      kind: "series",
      tmdbId: Number(id),
      seasons: adding,
      followsNewSeasons: addsFollowing,
    });

    setIsSending(false);
    setRefusal(sent.refusal?.message ?? null);

    if (sent.refusal === null) {
      setAdding([]);
      setAddsFollowing(false);
    }

    await cache.invalidateQueries({ queryKey: requestsQueries.key });
  };

  const join = async () => {
    if (title?.standing.requestId === null || title?.standing.requestId === undefined) {
      return;
    }

    setIsSending(true);
    setRefusal(null);

    try {
      const sent = await joinMediaRequest(title.standing.requestId);

      setRefusal(sent.refusal?.message ?? null);
      await cache.invalidateQueries({ queryKey: requestsQueries.key });
    } catch {
      setRefusal(t("common.thatCouldNotBeRequested"));
    } finally {
      setIsSending(false);
    }
  };

  const takeBack = (requestId: string) => {
    Alert.alert(
      t("common.cancelThisRequest"),
      (request === null ? null : describeOthersStillWanting(askersOf(request), me)) ??
        t("phone.anAskable.anythingAlreadyDownloadedForItIs"),
      [
        { text: t("common.keepIt"), style: "cancel" },
        {
          text: t("common.cancelRequest"),
          style: "destructive",
          onPress: () => {
            void removeMediaRequest(requestId, true).then(async (refused) => {
              setRefusal(refused?.message ?? null);
              await cache.invalidateQueries({ queryKey: requestsQueries.key });
            });
          },
        },
      ],
    );
  };

  if (asking.isPending) {
    const glimpse =
      kind === "album" || kind === "artist" ? askableWhileReading(cache, kind, id) : null;

    return glimpse === null ? (
      <Screen centres onBack={onBack}>
        <ASpinner colour={colours.textMuted} />
      </Screen>
    ) : (
      <Screen scrolls title={glimpse.title} onBack={onBack}>
        {glimpse.posterUrl === null ? null : (
          <ARemotePicture
            style={[
              styles.cover,
              glimpse.kind === "artist" ? styles.round : null,
              { backgroundColor: colours.surfaceRaised },
            ]}
            uri={pictureOnThisServer(glimpse.posterUrl)}
          />
        )}
        <View style={styles.headline}>
          <Words size="title" isCentred>
            {glimpse.title}
          </Words>
          {glimpse.subtitle === null ? null : (
            <Words size="lead" tone="muted" isCentred>
              {glimpse.subtitle}
            </Words>
          )}
        </View>
        <ASpinner colour={colours.textMuted} />
      </Screen>
    );
  }

  if (title === undefined) {
    const why = saidByTheServer(asking.error);

    return (
      <Screen centres onBack={onBack}>
        <Words tone="danger">{t("common.thatTitleCouldNotBeRead")}</Words>
        {why === null ? null : <Words tone="muted">{why}</Words>}
        <Button
          tone="quiet"
          isBusy={asking.isFetching}
          onPress={() => {
            void asking.refetch();
          }}
        >
          {t("common.tryAgain")}
        </Button>
      </Screen>
    );
  }

  const standing = describeStanding(title.standing);
  const mayTakeBack =
    request !== null && isAskedByMe(request, me) && !HAS_ARRIVED.has(request.state);
  const whoElse = describeWhoElseAsked(title.standing.askedBy ?? [], me);
  const myProfileAsk = request === null ? null : describeMyProfileAsk(request, me);
  const isJoinable = !isUnrequestable && mayJoinRequest(title.standing, me);
  const isUnderway =
    standing !== null && standing.tone !== "danger" && (going !== null || mayTakeBack);

  const backdrop =
    isBook || title.backdropUrl === null ? null : pictureOnThisServer(title.backdropUrl);
  const trailer =
    backdrop === null || title.trailerKey === null || !isWatched(kind)
      ? null
      : catalogueTrailerStreamUrl(kind, id);
  const facts = describeAskableFacts({ ...title, genres: [] });
  const genres = title.genres
    .slice(0, 3)
    .map((genre) => ({ label: genre, tone: "solid" as const }));
  const isRequestable =
    !isUnrequestable &&
    (title.standing.status === "askable" ||
      (isMore && title.standing.status === "library") ||
      (title.standing.status === "linked" && title.standing.requestId === null));
  const isRequestMain = !isStreamable && title.standing.status !== "linked";
  const linkedCopy =
    title.standing.status === "linked" && title.standing.mediaId !== null && isWatched(kind)
      ? { kind, mediaId: title.standing.mediaId }
      : null;
  const cast = title.cast.map((member) => ({
    personId: onLookAtPerson === undefined ? null : member.personId,
    name: member.name,
    role: member.role ?? "",
    imageUrl: member.photoUrl === null ? null : pictureOnThisServer(member.photoUrl),
  }));
  const isRequestDisabled = needsMore || (seasons !== null && seasons.length === 0);
  const hasQualities = choices.length > 1;
  const formatChoices =
    kind === "book"
      ? BOOK_FORMAT_CHOICES.filter((choice) =>
          choice.formats.every((format) => offeredFormats.includes(format)),
        )
      : [];
  const hasFormats = formatChoices.length > 1;
  const requestSays =
    title.standing.status === "linked" ? t("common.requestHere") : t("common.request");
  const sendIt = () => {
    void send(null);
  };
  const requestButton = isRequestMain ? (
    <APlayButton
      icon={Plus}
      says={requestSays}
      isBusy={isSending}
      isDisabled={isRequestDisabled}
      dropsAMenu={hasQualities || hasFormats}
      {...(hasQualities || hasFormats ? {} : { onPress: sendIt })}
    />
  ) : (
    <Button
      tone="quiet"
      isBusy={isSending}
      isDisabled={isRequestDisabled}
      {...(hasQualities || hasFormats ? { isOnlyDrawn: true } : { onPress: sendIt })}
    >
      {requestSays}
    </Button>
  );

  return (
    <GROUND.Provider value={tint}>
      <Screen
        scrolls
        title={title.title}
        onBack={onBack}
        {...(isBook
          ? {
              head: (
                <ABookHead
                  title={title.title}
                  cover={title.posterUrl === null ? null : pictureOnThisServer(title.posterUrl)}
                  isSquare={false}
                  {...(tint === null ? {} : { ground: tint })}
                />
              ),
            }
          : backdrop === null
            ? {}
            : {
                head: (
                  <ATitleHead
                    backdrop={backdrop}
                    lettering={title.logoUrl === null ? null : pictureOnThisServer(title.logoUrl)}
                    clip={trailer}
                    onFinding={setFinding}
                    title={title.title}
                    {...(tint === null ? {} : { ground: tint })}
                  />
                ),
              })}
        {...(tint === null ? {} : { behind: <ATintedGround tint={tint} /> })}
        {...(trailer === null || finding === "found"
          ? {}
          : {
              corner: (
                <AGlassCircle
                  of={CircleSlash}
                  label={
                    finding === "none"
                      ? t("phone.aTitleHead.noTrailer")
                      : t("phone.aTitleHead.findingTheTrailer")
                  }
                  isBusy={finding !== "none"}
                />
              ),
            })}
      >
        {backdrop === null && title.posterUrl !== null && !isWatched(kind) && !isBook ? (
          <ARemotePicture
            style={[styles.cover, { backgroundColor: colours.surfaceRaised }]}
            uri={pictureOnThisServer(title.posterUrl)}
          />
        ) : null}

        <ARising>
          <View style={styles.headline}>
            {backdrop === null && !isBook ? (
              <Words size="title" isCentred>
                {title.title}
              </Words>
            ) : null}

            {facts === "" ? null : (
              <Words size="lead" tone="muted" isCentred>
                {facts}
              </Words>
            )}

            {standing === null || isUnderway ? null : (
              <Words tone={standing.tone === "danger" ? "danger" : "accent"} isCentred>
                {standing.label}
              </Words>
            )}

            {whoElse === null ? null : (
              <Words tone="muted" isCentred>
                {whoElse}
              </Words>
            )}

            {myProfileAsk === null ? null : (
              <Words tone="muted" isCentred>
                {myProfileAsk}
              </Words>
            )}
          </View>
        </ARising>

        <ARising turn={1}>
          <View style={styles.doing}>
            {standing === null || !isUnderway ? null : (
              <APlayButton
                icon={going === null ? Hourglass : Download}
                says={standing.label}
                watched={going?.progress ?? null}
                {...(mayTakeBack
                  ? {
                      aside: {
                        icon: X,
                        label: t("common.cancelRequest"),
                        onPress: () => {
                          takeBack(request.id);
                        },
                      },
                    }
                  : {})}
              />
            )}

            {isStreamable ? (
              <>
                <APlayButton
                  says={t("common.play")}
                  isBusy={streaming.isFinding || streaming.isStarting}
                  onPress={streaming.start}
                />

                <Button tone="quiet" onPress={streaming.openPicker}>
                  {t("common.sources")}
                </Button>

                {streaming.problem === null ? null : (
                  <Words tone="danger">{streaming.problem}</Words>
                )}
              </>
            ) : null}

            {linkedCopy === null ? null : isStreamable ? (
              <Button
                tone="quiet"
                onPress={() => {
                  onOpen(linkedCopy.kind, linkedCopy.mediaId);
                }}
              >
                {t("common.watchOnName", {
                  name: title.standing.fromServer ?? t("common.linkedServers"),
                })}
              </Button>
            ) : (
              <APlayButton
                says={t("common.watchOnName", {
                  name: title.standing.fromServer ?? t("common.linkedServers"),
                })}
                onPress={() => {
                  onOpen(linkedCopy.kind, linkedCopy.mediaId);
                }}
              />
            )}

            {isJoinable ? (
              <APlayButton
                icon={Plus}
                says={t("common.iWantThisToo")}
                isBusy={isSending}
                onPress={() => {
                  void join();
                }}
              />
            ) : null}

            {saidOfGoing === null ? null : (
              <Words size="small" tone="muted" isCentred>
                {saidOfGoing}
              </Words>
            )}

            {isUnrequestable && title.standing.status === "askable" ? (
              <Words tone="muted" isCentred>
                {t("common.noLibraryTakesRequestsForThis")}
              </Words>
            ) : null}

            {isRequestable ? (
              <>
                {kind === "series" ? (
                  <TheSeasons
                    tmdbId={Number(id)}
                    seasons={seasons}
                    onChange={setSeasons}
                    followsNew={followsNew}
                    onFollowsNew={setFollowsNew}
                  />
                ) : kind === "artist" ? (
                  <AManyChoices
                    label={t("screens.releaseTypeChooser.whichReleases")}
                    choices={RELEASE_TYPES.map((type) => ({
                      id: type,
                      label: RELEASE_TYPE_NAMES[type].label,
                    }))}
                    chosen={releaseTypes}
                    onChange={(chosen) => {
                      setReleaseTypes(RELEASE_TYPES.filter((type) => chosen.includes(type)));
                    }}
                  />
                ) : null}

                {kind === "book" && title.series !== null && title.series !== undefined ? (
                  <ALabelledToggle
                    label={t("screens.askableDialog.everyBookInSeries", {
                      series: title.series.name,
                    })}
                    isOn={isWholeSeries}
                    onToggle={setIsWholeSeries}
                  />
                ) : null}

                {hasFormats && !isRequestDisabled && !isSending ? (
                  <AMenu
                    label={requestSays}
                    title={t("screens.adminArea.profileEditor.formats")}
                    items={formatChoices.map((choice) => ({
                      id: choice.id,
                      label: choice.label(),
                      symbol: choice.symbol,
                      onChoose: () => {
                        void send(null, choice.formats);
                      },
                    }))}
                  >
                    {requestButton}
                  </AMenu>
                ) : hasQualities && !isRequestDisabled && !isSending ? (
                  <AMenu
                    label={requestSays}
                    title={t("common.quality")}
                    items={choices.map((choice) => ({
                      id: choice.id,
                      label: choice.name,
                      symbol: symbolOfQuality(choice.name),
                      onChoose: () => {
                        void send(choice.id);
                      },
                    }))}
                  >
                    {requestButton}
                  </AMenu>
                ) : (
                  requestButton
                )}

                {(kind === "film" || kind === "series" ? (faces.data ?? []) : [])
                  .filter((server) => server.takesRequests && server.isReachable)
                  .map((server) => (
                    <Button
                      key={server.id}
                      tone="quiet"
                      isBusy={isSending}
                      onPress={() => {
                        setIsSending(true);
                        void askLinkedServer(
                          server.id,
                          askingFor(
                            title,
                            seasons,
                            releaseTypes,
                            followsNew,
                            bookFormats,
                            isWholeSeries,
                          ),
                        )
                          .then((sent) => {
                            setRefusal(sent.refusal?.message ?? null);
                          })
                          .finally(() => {
                            setIsSending(false);
                          });
                      }}
                    >
                      {t("common.askName", { name: server.name })}
                    </Button>
                  ))}
              </>
            ) : null}

            {isAddingSeasons ? (
              <>
                <TheSeasons
                  tmdbId={Number(id)}
                  seasons={adding}
                  onChange={setAdding}
                  followsNew={addsFollowing}
                  onFollowsNew={setAddsFollowing}
                  alreadyAsked={askedSeasons}
                  isFollowedAlready={isFollowedAlready}
                />

                <APlayButton
                  icon={Plus}
                  says={t("common.addSeasons")}
                  isBusy={isSending}
                  isDisabled={!hasMoreToAdd}
                  onPress={() => {
                    void addSeasons();
                  }}
                />
              </>
            ) : null}

            {refusal === null ? null : (
              <Words tone="danger" isCentred>
                {refusal}
              </Words>
            )}
          </View>
        </ARising>

        {isBook ? (
          <>
            <AHairline />

            <ARising turn={3}>
              <ABookAbout
                title={title.title}
                author={title.authors[0] ?? null}
                overview={title.overview}
                subjects={title.genres}
                {...(onAskAbout === undefined ? {} : { onAsk: onAskAbout })}
              />
            </ARising>
          </>
        ) : title.overview === null && genres.length === 0 ? null : (
          <>
            <AHairline />

            <ARising turn={3}>
              <View style={styles.about}>
                {title.overview === null ? null : <AnOverview>{title.overview}</AnOverview>}
                <ABadgeRow badges={genres} isLarge />
              </View>
            </ARising>
          </>
        )}

        {cast.length === 0 ? null : (
          <ACardPart>
            <TheCast cast={cast} onLookAtPerson={(personId) => onLookAtPerson?.(personId)} />
          </ACardPart>
        )}

        {title.tracks.length === 0 ? null : (
          <TheTracks
            tracks={title.tracks}
            label={title.label}
            onRequest={
              maySongs && isRequestable && title.kind === "album"
                ? (track) => {
                    void requestSongAlone(
                      {
                        title: track.title,
                        artist: title.subtitle ?? "",
                        album: title.title,
                        releaseId: null,
                      },
                      title.id,
                      reread,
                    );
                  }
                : undefined
            }
          />
        )}

        {groupReleases(title.albums).map((group) => (
          <View key={group.id} style={styles.releases}>
            <Words size="heading">{group.title}</Words>

            {group.albums.map((album) => (
              <Button
                key={album.id}
                tone="bare"
                label={album.title}
                onPress={() => {
                  onAskAbout?.("album", album.id);
                }}
              >
                <View style={styles.release}>
                  <Words>{album.title}</Words>
                  {album.firstReleased === null ? null : (
                    <Words size="small" tone="muted">
                      {album.firstReleased.slice(0, 4)}
                    </Words>
                  )}
                </View>
              </Button>
            ))}
          </View>
        ))}

        {isStreamable ? (
          <AChooseSourceSheet
            title={title.title}
            isOpen={streaming.isPickerOpen}
            offers={streaming.offers.data}
            isLooking={streaming.isLooking}
            isFailed={streaming.isFailed}
            bestId={streaming.bestId}
            isPlaying={streaming.isStarting}
            problem={streaming.problem}
            onTryAgain={streaming.lookAgain}
            onChoose={streaming.choose}
            onClose={streaming.closePicker}
          />
        ) : null}
      </Screen>
    </GROUND.Provider>
  );
};

AnAskable.displayName = "AnAskable";

export { AnAskable };
