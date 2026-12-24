import { useState } from 'react';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { SearchArea } from '@ValenceScreens/components/SearchArea/SearchArea';
import { usePlace } from '@ValenceScreens/navigation/usePlace';
import { useShell } from '@ValenceClient/shell/useShell';
import { useFavourites } from '@ValenceClient/library/useFavourites';
import { useWatchingProfile } from '@ValenceClient/profiles/useWatchingProfile';
import { useHidden } from '@ValenceClient/library/useHidden';
import { ConfirmHiding } from '@ValenceScreens/components/ConfirmHiding/ConfirmHiding';
import { watchedFraction } from '@ValenceContracts/schemas/WatchProgress';
import { showSlug } from '@ValenceCore/functions/showSlug';
import { resumeFor } from '@ValenceClient/playback/resumeFor';
import { say } from '@ValenceI18n/say';
import { viewOfDiscoverFound } from '@ValenceScreens/requests/viewOfDiscoverFound';
import { filtersOf } from '@ValenceScreens/navigation/filtersOf';

/**
 * Searching the whole server, as a sheet risen over whatever page it was opened from. What is typed
 * and narrowed belongs to the sheet alone rather than to the page beneath, so the rails behind it do
 * not empty as somebody types; a rail that opens search hands its filters over as the sheet rises,
 * and they are taken back off the home page once it is lowered.
 */
const SearchSheet = () => {
  const { rememberItems, progress, setStartOverride } = useShell();
  const { place, go, replace } = usePlace();
  const watching = useWatchingProfile();
  const favourites = useFavourites(watching);
  const hiding = useHidden(watching);
  const isOpen = place.finding !== null;
  const [filters, setFilters] = useState<ReadonlySet<string>>(() => filtersOf(place));
  const [wasOpen, setWasOpen] = useState(isOpen);

  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);

    if (isOpen) {
      setFilters(filtersOf(place));
    }
  }

  return (
    <>
      <ConfirmHiding hiding={hiding} />

      <Dialog
        label={say('common.search')}
        open={isOpen}
        onOpenChange={(open) => {
          if (!open) {
            go({
              finding: null,
              ...(place.section === 'home' ? { genre: null, filters: null } : {}),
            });
          }
        }}
        size="sheet"
        closeLabel={say('common.close')}
      >
        <SearchArea
          search={place.finding ?? ''}
          onSearchChange={(next) => {
            replace({ finding: next });
          }}
          filters={filters}
          onFiltersChange={setFilters}
          onPlay={(media, startSeconds) => {
            setStartOverride({ mediaId: media.id, seconds: Math.floor(startSeconds) });
            go({ playing: media.id });
          }}
          onInspect={(media) => {
            go({ inspecting: media.id });
          }}
          onAsk={(asking) => {
            go({ asking });
          }}
          onSeeAllRequestable={(searching) => {
            go({
              finding: null,
              section: 'requests',
              requestsView: viewOfDiscoverFound(searching),
            });
          }}
          onItemsLoaded={rememberItems}
          onOpenShow={(media) => {
            const series = media.seriesId ?? showSlug(media.seriesTitle ?? '');

            if (series !== '') {
              go({ show: series });
            }
          }}
          watchedFractionFor={(mediaId) => {
            const found = progress.get(mediaId);

            return found === undefined ? undefined : watchedFraction(found);
          }}
          resumeFor={(mediaId) => resumeFor(progress, mediaId)}
          isKept={favourites.isKept}
          onToggleKept={(media) => {
            favourites.toggle(media.id);
          }}
          onHide={(media) => {
            hiding.ask(media);
          }}
          onOpenBook={(book) => {
            go({ book: book.id });
          }}
          onOpenPerson={(personId) => {
            go({ person: personId });
          }}
        />
      </Dialog>
    </>
  );
};

SearchSheet.displayName = 'SearchSheet';

export { SearchSheet };
