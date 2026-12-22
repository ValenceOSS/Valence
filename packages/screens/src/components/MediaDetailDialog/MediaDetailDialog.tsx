import { useIsWatchingKids } from '@ValenceClient/profiles/useIsWatchingKids';
import { Icon } from '@ValenceLabs/core/components/Icon/Icon';
import { showIdOf } from '@ValenceClient/library/showIdOf';
import { Link } from '@ValenceLabs/core/components/Link/Link';
import { useHrefOf } from '@ValenceScreens/navigation/useHrefOf';
import { NOTHING_OPEN } from '@ValenceScreens/navigation/NOTHING_OPEN';
import { artworkUrl } from '@ValenceClient/library/artworkUrl';
import { titleLogoUrl } from '@ValenceClient/library/titleLogoUrl';
import { TitleLogo } from '@ValenceScreens/components/TitleLogo/TitleLogo';
import {
  CircleCheck as CircleCheckIcon,
  Download as DownloadIcon,
  EyeOff as EyeOffIcon,
  Heart as HeartIcon,
  Info as InfoIcon,
  Layers as LayersIcon,
  Share as ShareIcon,
  SquarePlay as SquarePlayIcon,
  Tv as TvIcon,
  UserCheck as UserCheckIcon,
  Users as UsersIcon,
  X as XIcon,
} from '@keyline-icons/react';
import {
  CircleCheck as CircleCheckFilledIcon,
  Heart as HeartFilledIcon,
  Play as PlayFilledIcon,
} from '@keyline-icons/react/fill';
import { useEffect, useRef, useState } from 'react';
import { useReducedMotionConfig } from 'motion/react';
import { Alert } from '@ValenceLabs/core/components/Alert/Alert';
import { Avatar } from '@ValenceLabs/core/components/Avatar/Avatar';
import { AvatarGroup } from '@ValenceLabs/core/components/AvatarGroup/AvatarGroup';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonContainer } from '@ValenceLabs/core/components/ButtonContainer/ButtonContainer';
import { ButtonSplit } from '@ValenceLabs/core/components/ButtonSplit/ButtonSplit';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DropdownRadioGroup } from '@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup';
import { DropdownRadioItem } from '@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem';
import { EmbeddedVideo } from '@ValenceLabs/core/components/EmbeddedVideo/EmbeddedVideo';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { MediaTile } from '@ValenceLabs/core/components/MediaTile/MediaTile';
import { Rail } from '@ValenceLabs/core/components/Rail/Rail';
import { Skeleton } from '@ValenceLabs/core/components/Skeleton/Skeleton';
import { describePicture } from '@ValenceClient/library/describePicture';
import { useFilmCopies } from '@ValenceScreens/library/useFilmCopies';
import { useCardOrigin } from '@ValenceScreens/linking/useCardOrigin';
import { canKeepFiles } from '@ValenceClient/downloads/canKeepFiles';
import { downloadQueries } from '@ValenceClient/query/downloadQueries';
import { DownloadDialog } from '@ValenceScreens/components/DownloadDialog/DownloadDialog';
import { useHasScrolledPast } from '@ValenceLabs/core/functions/useHasScrolledPast';
import { ScrolledTitle } from '@ValenceScreens/components/ScrolledTitle/ScrolledTitle';
import { PlayWithRestart } from '@ValenceScreens/components/PlayWithRestart/PlayWithRestart';
import { ArtworkCloseButton } from '@ValenceScreens/components/ArtworkCloseButton/ArtworkCloseButton';
import { TintedGround } from '@ValenceScreens/components/TintedGround/TintedGround';
import { useArtworkTint } from '@ValenceScreens/library/useArtworkTint';
import { ArtworkBackButton } from '@ValenceScreens/components/ArtworkBackButton/ArtworkBackButton';
import { TitleHero } from '@ValenceScreens/components/TitleHero/TitleHero';
import { RoundActions } from '@ValenceScreens/components/RoundActions/RoundActions';
import type { RoundAction } from '@ValenceScreens/components/RoundActions/RoundActions.types';
import { DialogArrival } from '@ValenceScreens/components/DialogArrival/DialogArrival';
import { DialogSections } from '@ValenceScreens/components/DialogSections/DialogSections';
import { DialogHeadline } from '@ValenceScreens/components/DialogHeadline/DialogHeadline';
import { DialogHeadlinePart } from '@ValenceScreens/components/DialogHeadlinePart/DialogHeadlinePart';
import { editionOptionsOf } from '@ValenceClient/library/editionOptionsOf';
import { formatDuration } from '@ValenceCore/functions/formatDuration';
import { useQuery } from '@tanstack/react-query';
import { useHeldWhileLeaving } from '@ValenceClient/shell/useHeldWhileLeaving';
import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { MediaPreview } from '@ValenceScreens/components/MediaPreview/MediaPreview';
import { MediaFacts } from '@ValenceScreens/components/MediaFacts/MediaFacts';
import { TitleBadges } from '@ValenceScreens/components/TitleBadges/TitleBadges';
import { PluginPanels } from '@ValenceScreens/components/PluginPanels/PluginPanels';
import { scrollToTopOf } from '@ValenceScreens/navigation/scrollToTopOf';
import { TitleDetails } from '@ValenceScreens/components/TitleDetails/TitleDetails';
import { RatingPanel } from '@ValenceScreens/components/RatingPanel/RatingPanel';
import { catalogueTrailerUrl } from '@ValenceScreens/library/catalogueTrailerUrl';
import { CastGrid } from '@ValenceScreens/components/CastGrid/CastGrid';
import { EXTRA_KIND_LABELS } from '@ValenceContracts/schemas/Library';
import { DialogSection } from '@ValenceScreens/components/DialogSection/DialogSection';
import { SeasonMate } from '@ValenceScreens/components/SeasonMate/SeasonMate';
import { PartOfCollections } from '@ValenceScreens/components/PartOfCollections/PartOfCollections';
import { AddToCollectionDialog } from '@ValenceScreens/components/AddToCollectionDialog/AddToCollectionDialog';
import { subjectOfMedia } from '@ValenceClient/collections/subjectOfMedia';
import { useOriginOf } from '@ValenceClient/linking/useOriginOf';
import { usePreferredCopy } from '@ValenceClient/linking/usePreferredCopy';
import { whichCopyToPlay } from '@ValenceClient/linking/whichCopyToPlay';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import type { MediaDetailDialogProps } from './MediaDetailDialog.types';
import { say } from '@ValenceI18n/say';
import { sayAgain } from '@ValenceI18n/sayAgain';
import { sayingAll } from '@ValenceI18n/sayingAll';
import { LikeThisShelf } from '@ValenceScreens/components/LikeThisShelf/LikeThisShelf';

const CAST_PLACEHOLDERS = 5;

const LOGO_BOX = 'max-h-[20svh] w-auto max-w-[min(70vw,30rem)] object-contain object-left';

/**
 * Everything known about one item, for deciding whether to watch it: what it is about, who is in it,
 * how it was made, and where this viewer left it. Offers both carrying on and starting again, since
 * those are different intentions and only one of them can be the default.
 *
 * @param media - The item, or null while none is open.
 * @param onClose - Told when the dialog was dismissed.
 * @param onPlay - Told to start it, and where from.
 * @param resumeSeconds - Where this viewer left it.
 * @param resumeCopyId - Which linked server's copy they left it on, where it was not this server's
 *   own, so resuming carries on in that copy.
 * @param watchedFractionFor - How far through each sibling they are.
 * @param siblings - The other episodes of the same season.
 * @param onSelectSibling - Told which sibling was chosen.
 * @param onInspect - Told to open the page of a film like this one, where that is offered.
 * @param onOpenShow - Told to open the page of a programme like this one, where that is offered.
 * @param onBack - Told to go back to whatever opened this.
 * @param backLabel - What going back is called.
 * @param onAsk - Told to open a title from the catalogue, as its address names it.
 * @param isKept - Whether it is kept.
 * @param onToggleKept - Told to keep it, or stop.
 * @param isWatched - Whether this viewer has watched it through.
 * @param onMarkWatched - Told to record it as watched, or to take that back.
 * @param onRate - Told what they gave it, or null to take the rating back.
 * @param onOpenPerson - Told which performer to open from the cast, where opening one is offered.
 * @param onShare - Told to hand out a link to it, where this account may share at all.
 * @param onStartParty - Told to open a watch party on it, where this account may hold one.
 * @param onPlayOn - Told to play it on one of this person's televisions instead, from where they
 *   had got to, where one is open.
 */
const MediaDetailDialog = ({
  media,
  onClose,
  onPlay,
  resumeSeconds,
  resumeCopyId,
  watchedFractionFor,
  siblings = [],
  onSelectSibling,
  onInspect,
  onOpenShow,
  onBack,
  backLabel,
  onAsk,
  isKept = false,
  onToggleKept,
  isWatched = false,
  onMarkWatched,
  onRate,
  onOpenPerson,
  onShare,
  onHide,
  onDecideForSomebody,
  onStartParty,
  onPlayOn,
}: MediaDetailDialogProps) => {
  const hrefOf = useHrefOf();
  const asked = useQuery(libraryQueries.detail(media?.id ?? null));
  const detail = useHeldWhileLeaving(asked.data ?? null, media !== null);
  const isLoading = media !== null && asked.isPending;

  const [unlettered, setUnlettered] = useState<string | null>(null);
  const [lastShown, setLastShown] = useState<MediaSummary | null>(null);
  const [version, setVersion] = useState<string | null>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const { mark: pastTheArtwork, hasPassed: hasScrolledPast } = useHasScrolledPast();
  const [isDownloading, setIsDownloading] = useState(false);
  const [isWatchingTrailer, setIsWatchingTrailer] = useState(false);
  const [isCollecting, setIsCollecting] = useState(false);
  const { may } = useWhatIMayDo();

  const tint = useArtworkTint(
    media !== null && media.hasBackdrop
      ? artworkUrl(media.id, 'backdrop', { size: 'small' })
      : null,
  );

  const isKids = useIsWatchingKids();
  const mayKeepFiles = canKeepFiles() && !isKids;
  const prepared = useQuery({ ...downloadQueries.all(), enabled: mayKeepFiles });

  const prefersReducedMotion = useReducedMotionConfig();

  useEffect(() => {
    if (media === null) {
      return;
    }

    setLastShown(media);
    setUnlettered(null);
    setVersion(null);

    const returning = requestAnimationFrame(() => {
      scrollToTopOf(topRef.current, prefersReducedMotion !== true);
    });

    return () => {
      cancelAnimationFrame(returning);
    };
  }, [media, prefersReducedMotion]);

  const siblingKey = siblings.map((sibling) => sibling.id).join(',');
  const shown = media ?? lastShown;
  const isAFilm =
    shown !== null &&
    shown.seriesId === null &&
    (shown.seriesTitle ?? null) === null &&
    (shown.extraKind ?? null) === null;
  const isLettered = shown?.hasLogo === true && unlettered !== shown.id;

  const preparing = (prepared.data ?? []).find(
    (one) => one.mediaId === shown?.id && one.state !== 'ready' && one.state !== 'failed',
  );

  const percent = `${Math.round((preparing?.progress ?? 0) * 100).toString()}%`;
  const shownResume = useHeldWhileLeaving(resumeSeconds, media !== null);
  const shownSiblings = useHeldWhileLeaving(siblings, media !== null, siblingKey);
  const originOf = useOriginOf();
  const extras = (detail?.extras ?? []).filter((one) => !isKids || one.extraKind !== 'trailer');
  const trailer = extras.find((one) => one.extraKind === 'trailer') ?? null;
  const trailerKey = trailer === null ? (detail?.trailerKey ?? null) : null;
  const hasTrailer = !isKids && (trailer !== null || trailerKey !== null);
  const versions = detail?.versions ?? [];
  const filmCopies = useFilmCopies(media === null ? null : shown);
  const cardOrigin = useCardOrigin();
  const [firstServer = '', ...otherServers] = filmCopies.map(
    (copy) => copy.server ?? say('common.thisServer'),
  );
  const preferred = usePreferredCopy(shown, versions);

  if (shown === null) {
    return null;
  }

  const otherCopies = filmCopies.filter(
    (copy) => copy.media.id !== shown.id && !versions.some((one) => one.id === copy.media.id),
  );
  const chosenId = whichCopyToPlay(
    shown.id,
    [...versions, ...otherCopies.map((copy) => copy.media)],
    version,
    shownResume === undefined ? undefined : (resumeCopyId ?? null),
    preferred,
  );
  const chosenVersion = versions.find((one) => one.id === chosenId) ?? null;
  const chosenCopy = otherCopies.find((copy) => copy.media.id === chosenId) ?? null;
  const chosen = chosenCopy?.media ?? chosenVersion ?? shown;
  const isTheSameTitle = chosenVersion !== null && originOf(chosenVersion.libraryId) !== null;
  const choices = [
    ...editionOptionsOf(shown, detail?.versionLabel ?? null, versions),
    ...otherCopies.map((copy) => ({
      id: copy.media.id,
      label: copy.server ?? say('common.thisServer'),
      detail: [describePicture(copy.media), formatDuration(copy.media.durationSeconds)]
        .filter((part) => part !== null)
        .join(' · '),
    })),
  ];

  const metadata = detail?.metadata ?? null;
  const origin = originOf(shown.libraryId);
  const alsoOn = [
    ...new Set(
      versions.flatMap((one) => {
        const elsewhere = originOf(one.libraryId);

        return elsewhere === null ? [] : [elsewhere.name];
      }),
    ),
  ];
  const fromMarks = (
    filmCopies.length > 1
      ? filmCopies.map((copy) => copy.media.libraryId)
      : [shown.libraryId, ...versions.map((one) => one.libraryId)]
  )
    .flatMap((libraryId) => {
      const { origin: mark } = cardOrigin(libraryId);

      return mark === undefined ? [] : [mark];
    })
    .filter((mark, at, every) => every.findIndex((other) => other.label === mark.label) === at);
  const season = metadata?.seasonNumber ?? null;
  const genres = metadata?.genres ?? [];
  const cast = isKids ? [] : (metadata?.cast ?? []);
  const overview =
    typeof metadata?.overview === 'string' && metadata.overview !== '' ? metadata.overview : null;

  const fromSays =
    filmCopies.length > 1
      ? say('common.fromName', { name: sayAgain(sayingAll([firstServer, ...otherServers])) })
      : origin === null
        ? say('common.alsoOnNames', { names: alsoOn.join(', ') })
        : say('common.fromName', { name: origin.name });
  const resumes =
    chosenCopy === null && (chosenVersion === null || isTheSameTitle) ? shownResume : undefined;
  const startsFrom = resumes ?? 0;
  const playSays =
    resumes !== undefined
      ? say('screens.mediaDetailDialog.resumeFromShownResume', {
          shownResume: formatDuration(resumes),
        })
      : chosenCopy !== null && chosenCopy.server !== null
        ? say('common.playName', { name: chosenCopy.server })
        : chosenVersion === null
          ? say('common.play')
          : chosenVersion.versionLabel === null || chosenVersion.versionLabel === undefined
            ? say('screens.mediaDetailDialog.playThisEdition')
            : say('common.playName', { name: chosenVersion.versionLabel });

  const watchedShare =
    resumes === undefined || shown.durationSeconds <= 0 ? null : resumes / shown.durationSeconds;
  const play = (
    <PlayWithRestart
      size="pill"
      {...(shownResume === undefined
        ? {}
        : {
            onStartAgain: () => {
              onPlay(chosen, 0);
            },
          })}
    >
      {choices.length > 1 ? (
        <Button
          variant="primary"
          size="lg"
          morph={false}
          icon={PlayFilledIcon}
          {...(watchedShare === null ? {} : { progress: watchedShare })}
          onClick={() => {
            onPlay(chosen, startsFrom);
          }}
        >
          <ButtonContainer>
            {playSays}
            <ButtonSplit
              label={
                otherCopies.length > 0
                  ? say('common.playFrom')
                  : say('screens.mediaDetailDialog.whichEditionToPlay')
              }
            >
              <DropdownRadioGroup
                value={chosen.id}
                onValueChange={(id: string) => {
                  setVersion(id);
                }}
              >
                {choices.map((choice) => (
                  <DropdownRadioItem key={choice.id} value={choice.id} closeOnClick>
                    {choice.detail === '' ? choice.label : `${choice.label} · ${choice.detail}`}
                  </DropdownRadioItem>
                ))}
              </DropdownRadioGroup>
            </ButtonSplit>
          </ButtonContainer>
        </Button>
      ) : (
        <Button
          variant="primary"
          size="lg"
          morph={false}
          icon={PlayFilledIcon}
          {...(watchedShare === null ? {} : { progress: watchedShare })}
          onClick={() => {
            onPlay(shown, shownResume ?? 0);
          }}
        >
          {playSays}
        </Button>
      )}
    </PlayWithRestart>
  );

  const actions: RoundAction[] = [
    ...(onToggleKept === undefined
      ? []
      : [
          {
            id: 'favourite',
            label: isKept ? say('screens.bookDialog.stopKeeping') : say('screens.bookDialog.keep'),
            isChosen: isKept,
            icon: isKept ? HeartFilledIcon : HeartIcon,
            onChoose: () => {
              onToggleKept(shown);
            },
          },
        ]),
    ...(onMarkWatched === undefined
      ? []
      : [
          {
            id: 'watched',
            label: isWatched ? say('common.markAsUnwatched') : say('common.markAsWatched'),
            isChosen: isWatched,
            icon: isWatched ? CircleCheckFilledIcon : CircleCheckIcon,
            onChoose: () => {
              onMarkWatched(shown, !isWatched);
            },
          },
        ]),
    ...(mayKeepFiles
      ? [
          {
            id: 'download',
            label:
              preparing === undefined
                ? say('common.download')
                : say('screens.mediaDetailDialog.preparingPercent', { percent }),
            icon: DownloadIcon,
            isBusy: preparing !== undefined,
            onChoose: () => {
              setIsDownloading(true);
            },
          },
        ]
      : []),
    ...(onShare === undefined
      ? []
      : [
          {
            id: 'share',
            label: say('common.share'),
            icon: ShareIcon,
            onChoose: () => {
              onShare(shown);
            },
          },
        ]),
    ...(onPlayOn === undefined
      ? []
      : [
          {
            id: 'play-on',
            label: say('common.playOnTV'),
            icon: TvIcon,
            onChoose: () => {
              onPlayOn(chosen, startsFrom);
            },
          },
        ]),
    ...(!hasTrailer
      ? []
      : [
          {
            id: 'trailer',
            label: say('common.watchTheTrailer'),
            icon: SquarePlayIcon,
            onChoose: () => {
              if (trailer === null) {
                setIsWatchingTrailer(true);

                return;
              }

              onPlay(trailer, 0);
            },
          },
        ]),
    ...(onStartParty === undefined
      ? []
      : [
          {
            id: 'party',
            label: say('screens.mediaDetailDialog.watchTogether'),
            icon: UsersIcon,
            onChoose: () => {
              onStartParty(shown);
            },
          },
        ]),
    ...(may('library.edit')
      ? [
          {
            id: 'collection',
            label: say('common.addToACollection'),
            icon: LayersIcon,
            onChoose: () => {
              setIsCollecting(true);
            },
          },
        ]
      : []),
    ...(onDecideForSomebody === undefined
      ? []
      : [
          {
            id: 'decide',
            label: say('common.whoMayWatchThis'),
            icon: UserCheckIcon,
            onChoose: () => {
              onDecideForSomebody(shown);
            },
          },
        ]),
    ...(onHide === undefined
      ? []
      : [
          {
            id: 'hide',
            label: say('screens.mediaDetailDialog.hideThis'),
            icon: EyeOffIcon,
            onChoose: () => {
              onHide(shown);
            },
          },
        ]),
  ];

  return (
    <Dialog
      label={shown.title}
      open={media !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      size="stage"
      edge={tint ?? undefined}
    >
      <DialogContent>
        <div className="p-3 sm:p-4">
          <ScrolledTitle
            title={shown.title}
            artwork={shown.hasPoster ? artworkUrl(shown.id, 'poster', { size: 'small' }) : null}
            detail={
              <>
                <MediaFacts media={shown} hasRuntime size="xs" tone="muted" />
                <TitleBadges detail={detail} isBrief className="hidden flex-nowrap sm:flex" />
              </>
            }
            isShowing={hasScrolledPast}
            tint={tint}
          >
            <Button
              variant="primary"
              size="sm"
              icon={XIcon}
              label={say('common.close')}
              onClick={onClose}
            />
          </ScrolledTitle>

          <TintedGround tint={tint}>
            <DialogArrival key={shown.id}>
              <TitleHero
                ref={topRef}
                preview={
                  <MediaPreview
                    mediaId={shown.id}
                    backdropUrl={shown.hasBackdrop ? artworkUrl(shown.id, 'backdrop') : null}
                    durationSeconds={shown.durationSeconds}
                    hasSound
                    controlsAtTop
                    closing={
                      onBack === undefined ? (
                        <ArtworkCloseButton onClose={onClose} />
                      ) : (
                        <ArtworkBackButton
                          label={
                            backLabel === undefined
                              ? say('common.back')
                              : say('common.backToName', { name: backLabel })
                          }
                          onBack={onBack}
                        />
                      )
                    }
                    isRoomy
                    repeats={false}
                    fills
                  />
                }
              >
                <DialogHeadline className="flex flex-col items-start gap-8">
                  <DialogHeadlinePart
                    as="h2"
                    isTitle
                    className={
                      isLettered
                        ? 'flex'
                        : 'max-w-[18ch] text-[clamp(2rem,5vw,3.25rem)] font-semibold leading-[0.95] tracking-[-0.03em] text-on-scrim'
                    }
                  >
                    {isLettered ? (
                      <TitleLogo
                        src={titleLogoUrl(shown.id)}
                        alt={shown.seriesTitle ?? shown.title}
                        className={LOGO_BOX}
                        onError={() => {
                          setUnlettered(shown.id);
                        }}
                      />
                    ) : (
                      (shown.seriesTitle ?? shown.title)
                    )}
                  </DialogHeadlinePart>

                  <DialogHeadlinePart className="flex w-full flex-wrap items-center gap-3">
                    <div className="w-full md:w-[24rem]">{play}</div>

                    <RoundActions
                      label={say('screens.mediaDetailDialog.moreToDoWithThis')}
                      actions={actions}
                      className="md:ms-auto"
                    />
                  </DialogHeadlinePart>
                </DialogHeadline>
              </TitleHero>

              <span ref={pastTheArtwork} aria-hidden className="block h-px" />

              <DialogHeadline className="grid gap-x-12 gap-y-5 px-1 pt-2 sm:px-2 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
                <div className="flex min-w-0 flex-col gap-4">
                  {(shown.seriesTitle ?? '').trim() === '' ||
                  showIdOf(shown) === null ||
                  onOpenShow === undefined ? null : (
                    <DialogHeadlinePart as="span" className="-mb-3">
                      {hrefOf === null ? (
                        <Button
                          variant="link"
                          size="sm"
                          onClick={() => {
                            onOpenShow(shown);
                          }}
                        >
                          {shown.seriesTitle}
                        </Button>
                      ) : (
                        <Link
                          href={hrefOf({ ...NOTHING_OPEN, show: showIdOf(shown) ?? '' })}
                          look="bare"
                          onNavigate={() => {
                            onOpenShow(shown);
                          }}
                          className="text-sm font-medium"
                        >
                          {shown.seriesTitle}
                        </Link>
                      )}
                    </DialogHeadlinePart>
                  )}

                  {shown.seriesTitle === null || shown.seriesTitle === undefined ? null : (
                    <DialogHeadlinePart as="span" className="text-lg font-semibold text-text">
                      {shown.title}
                    </DialogHeadlinePart>
                  )}

                  <DialogHeadlinePart className="flex flex-col gap-2.5">
                    <MediaFacts
                      media={detail === null ? shown : { ...shown, sizeBytes: detail.sizeBytes }}
                      hasRuntime
                      hasSize
                      size="base"
                      tone="muted"
                    />
                    <TitleBadges detail={detail} />
                  </DialogHeadlinePart>

                  <DialogHeadlinePart>
                    {isLoading ? (
                      <Skeleton shape="text" lines={3} />
                    ) : overview === null ? (
                      <p className="flex items-center gap-2 text-sm text-text-muted">
                        <Icon of={InfoIcon} size={16} />
                        {say('screens.mediaDetailDialog.noSynopsisYetConfigureAMetadata')}
                      </p>
                    ) : (
                      <p className="max-w-[65ch] text-base leading-relaxed text-text">{overview}</p>
                    )}
                  </DialogHeadlinePart>
                </div>

                <DialogHeadlinePart className="flex flex-col gap-3 text-sm leading-relaxed">
                  {cast.length === 0 ? null : (
                    <p>
                      <span className="text-text-muted">{say('common.cast')}: </span>
                      <span className="text-text">
                        {cast
                          .slice(0, 3)
                          .map((member) => member.name)
                          .join(', ')}
                      </span>
                    </p>
                  )}

                  {genres.length === 0 ? null : (
                    <p>
                      <span className="text-text-muted">{say('common.genres')}: </span>
                      <span className="text-text">{genres.join(', ')}</span>
                    </p>
                  )}

                  {filmCopies.length < 2 && origin === null && alsoOn.length === 0 ? null : (
                    <div className="flex items-center gap-2.5 text-muted">
                      {fromMarks.length === 0 ? null : (
                        <AvatarGroup label={fromSays} size="xs" className="shrink-0">
                          {fromMarks.map((mark) => (
                            <Avatar
                              key={mark.label}
                              name={mark.label}
                              initials={mark.initial}
                              colour={mark.colour}
                              src={mark.pictureUrl ?? null}
                              size="xs"
                            />
                          ))}
                        </AvatarGroup>
                      )}
                      <span className="min-w-0">{fromSays}</span>
                    </div>
                  )}

                  {onRate === undefined || isKids ? null : (
                    <RatingPanel
                      subject={{ mediaId: shown.id }}
                      title={shown.title}
                      isBare
                      onRate={(given) => {
                        onRate(shown, given);
                      }}
                    />
                  )}
                </DialogHeadlinePart>
              </DialogHeadline>

              <DialogSections isOpen className="flex flex-col gap-10 px-1 pb-8 pt-10 sm:px-2">
                {origin === null || origin.isReachable ? null : (
                  <Alert
                    tone="warning"
                    title={say('common.nameCannotBeReachedRightNow', { name: origin.name })}
                  />
                )}

                {media !== null && asked.isError ? (
                  <ErrorState
                    title={say('screens.mediaDetailDialog.theRestOfThisCouldNotBeRead')}
                    size="compact"
                    tryingAgain={asked.isFetching}
                    onTryAgain={() => {
                      void asked.refetch();
                    }}
                  />
                ) : null}

                {isKids ? null : (
                  <TitleDetails
                    seriesTitle={metadata?.seriesTitle}
                    releaseDate={metadata?.releaseDate}
                    status={metadata?.status}
                    budget={metadata?.budget}
                    revenue={metadata?.revenue}
                    rottenTomatoes={metadata?.rottenTomatoes}
                  />
                )}

                <PartOfCollections subject={media === null ? null : subjectOfMedia(shown)} />

                <PluginPanels on="title" subjectId={shown.id} />

                {isKids ? null : (
                  <DialogSection
                    {...(isLoading || cast.length === 0 ? { heading: say('common.cast') } : {})}
                  >
                    {isLoading ? (
                      <>
                        <div aria-hidden className="flex gap-4">
                          {Array.from({ length: CAST_PLACEHOLDERS }, (_, index) => index).map(
                            (index) => (
                              <Skeleton key={index} shape="card" className="aspect-[2/3] flex-1" />
                            ),
                          )}
                        </div>
                      </>
                    ) : cast.length === 0 ? (
                      <>
                        <p className="flex items-center gap-2 text-sm text-text-muted">
                          <Icon of={InfoIcon} size={16} />
                          {say('screens.mediaDetailDialog.nobodyIsCreditedYetAMetadata')}
                        </p>
                      </>
                    ) : (
                      <CastGrid
                        members={cast}
                        {...(onOpenPerson === undefined ? {} : { onOpenPerson })}
                      />
                    )}
                  </DialogSection>
                )}

                {extras.length === 0 ? null : (
                  <Rail title={say('common.extras')} cards="wide">
                    {extras.map((extra) => (
                      <MediaTile
                        key={extra.id}
                        shape="wide"
                        title={extra.title}
                        label={extra.title}
                        subtitle={<MediaFacts media={extra} hasRuntime />}
                        {...(extra.extraKind === null || extra.extraKind === undefined
                          ? {}
                          : {
                              badges: [
                                { label: EXTRA_KIND_LABELS[extra.extraKind], tone: 'quiet' },
                              ],
                            })}
                        picture={
                          extra.hasBackdrop
                            ? artworkUrl(extra.id, 'backdrop', { size: 'medium' })
                            : null
                        }
                        onPress={() => {
                          onPlay(extra, 0);
                        }}
                      />
                    ))}
                  </Rail>
                )}

                {shownSiblings.length === 0 ? null : (
                  <DialogSection>
                    <Rail
                      title={
                        season === null
                          ? say('screens.mediaDetailDialog.moreFromThisSeries')
                          : say('screens.mediaDetailDialog.moreFromSeasonSeason', {
                              season: season.toString(),
                            })
                      }
                      look="title"
                      cards="wide"
                    >
                      {shownSiblings.map((sibling) => (
                        <SeasonMate
                          key={sibling.id}
                          episode={sibling}
                          watched={watchedFractionFor?.(sibling.id)}
                          onSelect={() => {
                            onSelectSibling?.(sibling);
                          }}
                        />
                      ))}
                    </Rail>
                  </DialogSection>
                )}

                {onInspect === undefined ||
                onOpenShow === undefined ||
                (shown.extraKind ?? null) !== null ? null : (
                  <LikeThisShelf
                    mediaId={shown.id}
                    kind={isAFilm ? 'film' : 'series'}
                    externalId={shown.externalId}
                    {...(onAsk === undefined ? {} : { onAsk })}
                    onPlay={onPlay}
                    onInspect={onInspect}
                    onOpenShow={onOpenShow}
                  />
                )}
              </DialogSections>
            </DialogArrival>
          </TintedGround>
        </div>
      </DialogContent>

      <DownloadDialog
        media={isDownloading ? shown : null}
        onClose={() => {
          setIsDownloading(false);
        }}
      />

      <Dialog
        label={say('common.titleTheTrailer', { title: shown.title })}
        open={isWatchingTrailer && trailerKey !== null}
        className="sm:w-[min(64rem,94vw)]"
        onOpenChange={(open) => {
          if (!open) {
            setIsWatchingTrailer(false);
          }
        }}
      >
        <DialogContent>
          {trailerKey === null ? null : (
            <EmbeddedVideo
              label={say('common.titleTheTrailer', { title: shown.title })}
              src={catalogueTrailerUrl(trailerKey)}
            />
          )}
        </DialogContent>
      </Dialog>

      <AddToCollectionDialog
        subject={isCollecting && media !== null ? subjectOfMedia(shown) : null}
        title={shown.seriesTitle ?? shown.title}
        onClose={() => {
          setIsCollecting(false);
        }}
      />
    </Dialog>
  );
};

MediaDetailDialog.displayName = 'MediaDetailDialog';

export { MediaDetailDialog };
