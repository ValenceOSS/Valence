import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { ChevronDown as ChevronDownIcon, User as UserIcon } from "@keyline-icons/react";
import { useEffect, useState } from "react";
import { ReadMore } from "@ValenceLabs/core/components/ReadMore/ReadMore";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { Rail } from "@ValenceLabs/core/components/Rail/Rail";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Skeleton } from "@ValenceLabs/core/components/Skeleton/Skeleton";
import { hasAnythingToShow } from "@ValenceContracts/schemas/Person";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { useQuery } from "@tanstack/react-query";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { useRequestableKinds } from "@ValenceClient/requests/useRequestableKinds";
import { CatalogueTile } from "@ValenceScreens/components/RequestsPage/components/CatalogueTile/CatalogueTile";
import { PersonPortraits } from "@ValenceScreens/components/PersonDialog/components/PersonPortraits/PersonPortraits";
import { SeasonMate } from "@ValenceScreens/components/SeasonMate/SeasonMate";
import { askingOf } from "@ValenceScreens/requests/askingOf";
import { useHeldBadges } from "@ValenceScreens/library/useHeldBadges";
import type { CatalogueTitle, PersonCredit } from "@ValenceContracts/schemas/CatalogueTitle";
import { RailCard } from "@ValenceScreens/components/RailCard/RailCard";
import { DialogSection } from "@ValenceScreens/components/DialogSection/DialogSection";
import { DialogSections } from "@ValenceScreens/components/DialogSections/DialogSections";
import { TintedGround } from "@ValenceScreens/components/TintedGround/TintedGround";
import { ArtworkCloseButton } from "@ValenceScreens/components/ArtworkCloseButton/ArtworkCloseButton";
import { useArtworkTint } from "@ValenceScreens/library/useArtworkTint";
import { ArtworkBackButton } from "@ValenceScreens/components/ArtworkBackButton/ArtworkBackButton";
import { DialogHeadline } from "@ValenceScreens/components/DialogHeadline/DialogHeadline";
import { DialogHeadlinePart } from "@ValenceScreens/components/DialogHeadlinePart/DialogHeadlinePart";
import type { PersonCredits } from "@ValenceContracts/schemas/Person";
import type { PersonDialogProps } from "@ValenceScreens/components/PersonDialog/PersonDialog.types";
import { t } from "@ValenceI18n/t";
import { CreditRow } from "@ValenceScreens/components/PersonDialog/components/CreditRow/CreditRow";
import { SlidingList } from "@ValenceScreens/components/SlidingList/SlidingList";
import { opensFromTheTimeline } from "@ValenceClient/people/opensFromTheTimeline";
import { describePersonFacts } from "@ValenceClient/people/describePersonFacts";

const NOTHING: PersonCredits = { films: [], shows: [], episodes: [] };

const NO_WORK: readonly CatalogueTitle[] = [];

const NO_CREDITS: readonly PersonCredit[] = [];
const TIMELINE_AT_FIRST = 6;

/**
 * Everything Valence knows about somebody in its cast, and everything of theirs this server can play.
 * Opened from a name in a cast list, which is the moment the question arises — somebody recognises a
 * face and wants to know what else of theirs is here.
 *
 * What is held comes first, because it can be played now. Whoever may request gets the rest of what
 * the catalogue credits them with after it, to ask for. What the catalogue says about them is shown
 * where it says anything and left out entirely where it does not, rather than drawn as empty fields.
 *
 * @param personId - Who to open, or null while nobody is open.
 * @param role - The part they played in whatever this was opened from, where it was opened from one.
 * @param onClose - Told when the dialog was dismissed.
 * @param onPlay - Told to start something of theirs, and where from.
 * @param onInspect - Told to open the page about something of theirs.
 * @param onOpenShow - Told to open a programme of theirs.
 * @param onAsk - Told to open a title of theirs this server does not have, as its address names it,
 *   and left out for whoever may not request, who is only shown what is held.
 * @param onBack - Told to go back to the dialog this was opened from, where it was opened from one,
 *   which is offered in place of closing it.
 * @param backLabel - What that dialog is about.
 */
const PersonDialog = ({
  personId,
  role,
  onClose,
  onPlay,
  onInspect,
  onOpenShow,
  onAsk,
  onBack,
  backLabel,
}: PersonDialogProps) => {
  const heldBadgesOf = useHeldBadges();
  const kinds = useRequestableKinds();
  const [lastOpened, setLastOpened] = useState<number | null>(null);
  const [isTimelineWhole, setIsTimelineWhole] = useState(false);

  const asked = useQuery(libraryQueries.person(personId));
  const theirs = useQuery(libraryQueries.credits(personId));
  const catalogued = useQuery(requestsQueries.personWork(personId, onAsk !== undefined));

  const person = personId === null ? null : (asked.data ?? null);
  const credited = personId === null ? NOTHING : (theirs.data ?? NOTHING);
  const credits = {
    ...credited,
    films: [
      ...new Map(
        credited.films.map((media) => [media.externalId ?? media.id, media] as const).reverse(),
      ).values(),
    ].reverse(),
  };
  const isLoading = personId !== null && (asked.isPending || theirs.isPending);
  const tint = useArtworkTint(person?.portraitUrl ?? null);

  useEffect(() => {
    if (personId !== null) {
      setLastOpened(personId);
      setIsTimelineWhole(false);
    }
  }, [personId]);

  const shown = personId ?? lastOpened;

  if (shown === null) {
    return null;
  }

  const couldNotRead = personId !== null && (asked.isError || theirs.isError);
  const work = personId === null ? NO_WORK : (catalogued.data?.titles ?? NO_WORK);
  const timeline = personId === null ? NO_CREDITS : (catalogued.data?.timeline ?? NO_CREDITS);
  const facts = describePersonFacts(person, timeline.length);
  const notHeld = work.filter(
    (title) => title.standing.status !== "library" && title.standing.status !== "linked",
  );
  const moreRows = [
    {
      kind: "film" as const,
      heading: credits.films.length === 0 ? t("common.films") : t("screens.personDialog.moreFilms"),
    },
    {
      kind: "series" as const,
      heading:
        credits.shows.length === 0 ? t("common.programmes") : t("screens.personDialog.moreShows"),
    },
  ].filter((row) => kinds.has(row.kind));
  const timelineShown = isTimelineWhole ? timeline : timeline.slice(0, TIMELINE_AT_FIRST);
  const isEmpty =
    !isLoading && !couldNotRead && !hasAnythingToShow(person, credits) && notHeld.length === 0;

  return (
    <Dialog
      label={person?.name ?? t("screens.personDialog.somebodyInTheCast")}
      open={personId !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      size="stage"
      className="[&_.v-dialog-scroll]:p-3 sm:[&_.v-dialog-scroll]:p-4"
      edge={tint ?? undefined}
    >
      <DialogContent>
        <TintedGround tint={tint}>
          {onBack === undefined ? (
            <div className="absolute end-4 top-4 z-10 sm:end-6 sm:top-6">
              <ArtworkCloseButton onClose={onClose} />
            </div>
          ) : (
            <div className="absolute end-4 top-4 z-10 sm:end-6 sm:top-6">
              <ArtworkBackButton
                label={
                  backLabel === undefined
                    ? t("common.back")
                    : t("common.backToName", { name: backLabel })
                }
                onBack={onBack}
              />
            </div>
          )}

          <div
            key={personId ?? "nobody"}
            className="grid gap-8 px-1 pb-8 pt-1 sm:px-2 sm:pt-2 md:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] md:gap-12"
          >
            <DialogHeadline className="flex flex-col gap-4 md:sticky md:top-0 md:self-start">
              <DialogHeadlinePart
                as="span"
                className="mx-auto flex aspect-[3/4] w-full max-w-64 items-center justify-center overflow-hidden rounded-[calc(28px*var(--round))] bg-wash ring-1 ring-border md:max-w-none"
              >
                {person?.portraitUrl === null || person?.portraitUrl === undefined ? (
                  <Icon of={UserIcon} size={64} tone="muted" />
                ) : (
                  <PersonPortraits
                    portraits={
                      person.portraits === null ||
                      person.portraits === undefined ||
                      person.portraits.length === 0
                        ? [person.portraitUrl]
                        : person.portraits
                    }
                  />
                )}
              </DialogHeadlinePart>

              <span className="flex min-w-0 flex-col gap-2 text-center md:text-start">
                <DialogHeadlinePart
                  as="h2"
                  isTitle
                  className="text-[clamp(1.75rem,3.5vw,2.5rem)] font-semibold leading-[1] tracking-[-0.03em] text-text"
                >
                  {person?.name ?? t("screens.personDialog.somebodyInTheCast")}
                </DialogHeadlinePart>

                {role === null || role === undefined || role === "" ? null : (
                  <DialogHeadlinePart as="span" className="text-base text-muted">
                    {t("screens.personDialog.asRole", { role })}
                  </DialogHeadlinePart>
                )}
              </span>

              {facts.length === 0 &&
              (person?.instagram === null || person?.instagram === undefined) ? null : (
                <DialogHeadlinePart className="flex flex-col gap-4">
                  <h3 className="text-base font-semibold text-text">
                    {t("screens.personDialog.personalInfo")}
                  </h3>

                  {person?.instagram === null || person?.instagram === undefined ? null : (
                    <Link
                      href={`https://www.instagram.com/${person.instagram}`}
                      className="text-sm"
                    >
                      {t("screens.personDialog.instagram")}
                    </Link>
                  )}

                  <dl className="flex flex-col gap-3">
                    {facts.map((fact) => (
                      <div key={fact.label} className="flex flex-col gap-0.5">
                        <dt className="text-xs text-muted">{fact.label}</dt>
                        <dd className="text-sm text-text">{fact.value}</dd>
                      </div>
                    ))}
                  </dl>
                </DialogHeadlinePart>
              )}
            </DialogHeadline>

            <DialogSections isOpen className="flex min-w-0 flex-col gap-10">
              {isLoading ? (
                <div aria-hidden>
                  <Skeleton shape="text" lines={3} />
                </div>
              ) : null}

              {isLoading || couldNotRead ? null : (
                <div className="md:pe-14">
                  <DialogSection heading={t("screens.personDialog.biography")}>
                    {person?.biography === null || person?.biography === undefined ? (
                      <p className="text-sm text-muted">
                        {t("screens.personDialog.noBiographyProvided")}
                      </p>
                    ) : (
                      <ReadMore
                        lines={6}
                        moreLabel={t("common.readMore")}
                        lessLabel={t("common.readLess")}
                      >
                        {person.biography}
                      </ReadMore>
                    )}
                  </DialogSection>
                </div>
              )}

              {couldNotRead ? (
                <ErrorState
                  title={t("common.anythingAboutThemCouldNotBeRead")}
                  size="compact"
                  tryingAgain={asked.isFetching || theirs.isFetching}
                  onTryAgain={() => {
                    void asked.refetch();
                    void theirs.refetch();
                  }}
                />
              ) : null}

              {isEmpty ? (
                <p className="text-sm text-muted">
                  {t("screens.personDialog.nothingIsKnownAboutThemAnd")}
                </p>
              ) : null}

              {credits.films.length === 0 ? null : (
                <DialogSection>
                  <Rail title={t("common.films")} cards="poster" look="title">
                    {credits.films.map((media) => (
                      <RailCard
                        key={media.id}
                        {...(onAsk === undefined ? {} : { badges: heldBadgesOf(media.libraryId) })}
                        growsOnHover={false}
                        shape="poster"
                        media={media}
                        onPlay={onPlay}
                        onInspect={onInspect}
                      />
                    ))}
                  </Rail>
                </DialogSection>
              )}

              {credits.shows.length === 0 ? null : (
                <DialogSection>
                  <Rail title={t("common.programmes")} cards="poster" look="title">
                    {credits.shows.map((media) => (
                      <RailCard
                        key={media.id}
                        {...(onAsk === undefined ? {} : { badges: heldBadgesOf(media.libraryId) })}
                        growsOnHover={false}
                        isSeries
                        shape="poster"
                        media={media}
                        onPlay={onPlay}
                        onInspect={onInspect}
                        {...(onOpenShow === undefined ? {} : { onOpenShow })}
                      />
                    ))}
                  </Rail>
                </DialogSection>
              )}

              {credits.episodes.length === 0 ? null : (
                <DialogSection>
                  <Rail title={t("common.episodes")} cards="wide" look="title">
                    {credits.episodes.map((episode) => (
                      <SeasonMate
                        key={episode.id}
                        episode={episode}
                        namesItsShow
                        onSelect={() => {
                          onInspect(episode);
                        }}
                      />
                    ))}
                  </Rail>
                </DialogSection>
              )}

              {moreRows.map(({ kind, heading }) => {
                const titles = notHeld.filter((title) => title.kind === kind);

                return titles.length === 0 || onAsk === undefined ? null : (
                  <DialogSection key={kind}>
                    <Rail title={heading} cards="poster" look="title">
                      {titles.map((title) => (
                        <CatalogueTile
                          key={`${title.kind}:${title.id}`}
                          title={title}
                          subtitle={title.year?.toString() ?? ""}
                          onAsk={onAsk}
                        />
                      ))}
                    </Rail>
                  </DialogSection>
                );
              })}

              {timeline.length === 0 ? null : (
                <DialogSection heading={t("common.timeline")}>
                  <SlidingList
                    label={t("common.timeline")}
                    items={timelineShown}
                    keyOf={(credit) => `${credit.kind}:${credit.id}`}
                    renderItem={(credit) => (
                      <CreditRow
                        credit={credit}
                        {...(onAsk === undefined || !opensFromTheTimeline(credit, kinds)
                          ? {}
                          : {
                              onSelect: () => {
                                onAsk(askingOf(credit));
                              },
                            })}
                      />
                    )}
                  />

                  {isTimelineWhole || timeline.length <= TIMELINE_AT_FIRST ? null : (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={ChevronDownIcon}
                      onClick={() => {
                        setIsTimelineWhole(true);
                      }}
                      className="self-start"
                    >
                      {t("common.showMore")}
                    </Button>
                  )}
                </DialogSection>
              )}
            </DialogSections>
          </div>
        </TintedGround>
      </DialogContent>
    </Dialog>
  );
};

PersonDialog.displayName = "PersonDialog";

export { PersonDialog };
