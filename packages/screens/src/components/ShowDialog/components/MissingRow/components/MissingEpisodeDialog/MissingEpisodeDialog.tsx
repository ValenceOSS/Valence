import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { titleLogoUrl } from '@ValenceClient/library/titleLogoUrl';
import { ArtworkBackButton } from '@ValenceScreens/components/ArtworkBackButton/ArtworkBackButton';
import { CastGrid } from '@ValenceScreens/components/CastGrid/CastGrid';
import { DialogArrival } from '@ValenceScreens/components/DialogArrival/DialogArrival';
import { DialogHeadline } from '@ValenceScreens/components/DialogHeadline/DialogHeadline';
import { DialogHeadlinePart } from '@ValenceScreens/components/DialogHeadlinePart/DialogHeadlinePart';
import { DialogSection } from '@ValenceScreens/components/DialogSection/DialogSection';
import { DialogSections } from '@ValenceScreens/components/DialogSections/DialogSections';
import { TintedGround } from '@ValenceScreens/components/TintedGround/TintedGround';
import { TitleHero } from '@ValenceScreens/components/TitleHero/TitleHero';
import { TitleLogo } from '@ValenceScreens/components/TitleLogo/TitleLogo';
import { useArtworkTint } from '@ValenceScreens/library/useArtworkTint';
import type { MissingEpisodeDialogProps } from './MissingEpisodeDialog.types';
import { nameEpisodeOnTheWay } from '@ValenceClient/requests/nameEpisodeOnTheWay';
import { say } from '@ValenceI18n/say';

/**
 * The page about an episode the library does not have, laid out as the page about one it does: the
 * show's lettering over its still, asking for its season where playing it would be, then what it is called,
 * its facts and its cast. The cast is the show's, read from an episode that is here, since the
 * catalogue's listing of a missing episode does not name one.
 *
 * @param isOpen - Whether it is showing.
 * @param showTitle - The show it is from, and what going back returns to.
 * @param title - What the episode is called, with its number.
 * @param episodeNumber - Which episode it is.
 * @param seasonNumber - Which season it is in, where it has one.
 * @param airs - When it aired or airs, in words.
 * @param stillUrl - The catalogue's still, where it has one.
 * @param overview - What the catalogue says happens in it.
 * @param logoMediaId - An episode of the show that has its lettering.
 * @param castMediaId - An episode of the show to read the cast from.
 * @param genres - The show's genres.
 * @param onOpenPerson - Told which performer to open, where opening one is offered.
 * @param onRequest - Told to ask for what is missing, where whoever is watching may ask.
 * @param onTheWay - How far it has got, where somebody asked for it, said in place of asking.
 * @param onClose - Told to go back to the show.
 */
const MissingEpisodeDialog = ({
  isOpen,
  showTitle,
  title,
  episodeNumber,
  seasonNumber,
  airs,
  stillUrl,
  overview,
  logoMediaId,
  castMediaId,
  genres = [],
  onOpenPerson,
  onRequest,
  onTheWay = null,
  onClose,
}: MissingEpisodeDialogProps) => {
  const tint = useArtworkTint(isOpen ? (stillUrl ?? null) : null);
  const [hasNoLogo, setHasNoLogo] = useState(false);
  const asked = useQuery(libraryQueries.detail(isOpen ? (castMediaId ?? null) : null));
  const cast = asked.data?.metadata.cast ?? [];
  const facts = [
    say('screens.mediaFacts.ePEpisodeNumber', { episodeNumber: episodeNumber.toString() }),
    ...(seasonNumber === null || seasonNumber === undefined
      ? []
      : [say('screens.mediaFacts.sSeasonNumber', { seasonNumber: seasonNumber.toString() })]),
    ...(airs === undefined || airs === '' ? [] : [airs]),
  ];

  return (
    <Dialog
      label={title}
      open={isOpen}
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
          <TintedGround tint={tint}>
            <DialogArrival>
              <TitleHero
                preview={
                  stillUrl === null || stillUrl === undefined ? null : (
                    <img
                      src={stillUrl}
                      alt=""
                      className="absolute inset-0 size-full object-cover"
                    />
                  )
                }
                corner={
                  <ArtworkBackButton
                    label={say('common.backToName', { name: showTitle })}
                    onBack={onClose}
                  />
                }
              >
                <DialogHeadline className="flex flex-col items-start gap-8">
                  <DialogHeadlinePart
                    as="h2"
                    isTitle
                    className={
                      logoMediaId === null || logoMediaId === undefined || hasNoLogo
                        ? 'max-w-[18ch] text-[clamp(2rem,5vw,3.25rem)] font-semibold leading-[0.95] tracking-[-0.03em] text-on-scrim'
                        : 'flex'
                    }
                  >
                    {logoMediaId === null || logoMediaId === undefined || hasNoLogo ? (
                      showTitle
                    ) : (
                      <TitleLogo
                        src={titleLogoUrl(logoMediaId)}
                        alt={showTitle}
                        className="max-h-[20svh] w-auto max-w-[min(70vw,30rem)] object-contain object-left-bottom"
                        onError={() => {
                          setHasNoLogo(true);
                        }}
                      />
                    )}
                  </DialogHeadlinePart>

                  {onTheWay !== null || onRequest === undefined ? null : (
                    <DialogHeadlinePart className="w-full sm:w-[21rem]">
                      <Button
                        variant="primary"
                        size="lg"
                        className="w-full"
                        onClick={() => {
                          onClose();
                          onRequest();
                        }}
                      >
                        {say('screens.missingEpisodeDialog.requestSeason')}
                      </Button>
                    </DialogHeadlinePart>
                  )}
                </DialogHeadline>
              </TitleHero>

              <DialogHeadline className="grid gap-x-12 gap-y-5 px-1 pt-2 sm:px-2 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
                <div className="flex min-w-0 flex-col gap-4">
                  <DialogHeadlinePart as="span" className="text-lg font-semibold text-text">
                    {title}
                  </DialogHeadlinePart>

                  <DialogHeadlinePart className="flex flex-col items-start gap-2.5">
                    <span className="text-base text-muted">{facts.join(' · ')}</span>
                    <Badge size="sm" soft>
                      {onTheWay === null
                        ? say('common.notInTheLibrary')
                        : nameEpisodeOnTheWay(onTheWay)}
                    </Badge>
                  </DialogHeadlinePart>

                  {overview === null || overview === undefined || overview === '' ? null : (
                    <DialogHeadlinePart>
                      <p className="max-w-[65ch] text-base leading-relaxed text-text">{overview}</p>
                    </DialogHeadlinePart>
                  )}
                </div>

                <DialogHeadlinePart className="flex flex-col gap-4 text-sm leading-relaxed">
                  {cast.length === 0 ? null : (
                    <p>
                      <span className="text-muted">{say('common.cast')}: </span>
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
                      <span className="text-muted">{say('common.genres')}: </span>
                      <span className="text-text">{genres.slice(0, 3).join(', ')}</span>
                    </p>
                  )}
                </DialogHeadlinePart>
              </DialogHeadline>

              {cast.length === 0 ? null : (
                <DialogSections isOpen className="flex flex-col gap-10 px-1 pb-8 pt-10 sm:px-2">
                  <DialogSection>
                    <CastGrid
                      members={cast}
                      {...(onOpenPerson === undefined
                        ? {}
                        : {
                            onOpenPerson: (member) => {
                              onClose();
                              onOpenPerson(member);
                            },
                          })}
                    />
                  </DialogSection>
                </DialogSections>
              )}
            </DialogArrival>
          </TintedGround>
        </div>
      </DialogContent>
    </Dialog>
  );
};

MissingEpisodeDialog.displayName = 'MissingEpisodeDialog';

export { MissingEpisodeDialog };
