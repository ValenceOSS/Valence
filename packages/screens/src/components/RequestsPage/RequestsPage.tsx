import { PageCard } from '@ValenceScreens/components/PageCard/PageCard';
import { PageTitle } from '@ValenceScreens/components/PageTitle/PageTitle';
import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotionConfig } from 'motion/react';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { usePlace } from '@ValenceScreens/navigation/usePlace';
import { placeOfArrival } from '@ValenceScreens/requests/placeOfArrival';
import { describeBrowsing } from '@ValenceScreens/requests/describeBrowsing';
import { readBrowsing } from '@ValenceScreens/requests/readBrowsing';
import { viewOfBrowsing } from '@ValenceScreens/requests/viewOfBrowsing';
import { requestsViewShown } from '@ValenceScreens/requests/requestsViewShown';
import { requestsViewsFor } from '@ValenceScreens/requests/requestsViewsFor';
import { useRequestableKinds } from '@ValenceClient/requests/useRequestableKinds';
import { sessionQueries } from '@ValenceClient/query/sessionQueries';
import { useShell } from '@ValenceClient/shell/useShell';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { Inbox as InboxIcon } from '@keyline-icons/react';
import { CatalogueBrowser } from './components/CatalogueBrowser/CatalogueBrowser';
import { DiscoverShelves } from './components/DiscoverShelves/DiscoverShelves';
import { BooksDiscover } from './components/BooksDiscover/BooksDiscover';
import { RequestsList } from './components/RequestsList/RequestsList';
import { DiscoverResults } from './components/DiscoverResults/DiscoverResults';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { readDiscoverSearch } from '@ValenceScreens/requests/readDiscoverSearch';
import { readDiscoverFound } from '@ValenceScreens/requests/readDiscoverFound';
import { viewOfDiscoverFound } from '@ValenceScreens/requests/viewOfDiscoverFound';
import { describeCatalogueSearch } from '@ValenceClient/requests/describeCatalogueSearch';
import { CatalogueGrid } from './components/CatalogueGrid/CatalogueGrid';
import { viewOfDiscoverSearch } from '@ValenceScreens/requests/viewOfDiscoverSearch';
import { say } from '@ValenceI18n/say';

/**
 * The Requests page: somewhere to find things that are not in the library yet and ask for them, in
 * the spirit of Overseerr, and to follow what you have asked for until it arrives. Explore shows
 * what is trending, popular and coming, and what the search sheet finds in the catalogues for anything else;
 * Movies and Shows are those lists whole, going on as far as
 * they are scrolled; My requests shows where each of yours has got to. Which is showing is in the
 * address, so any of them can be linked to; one for a kind no library takes requests for shows
 * Explore instead. Somebody
 * who may not ask is told so, and who could change it, rather than shown a search that fails.
 */
const RequestsPage = () => {
  const { place, go } = usePlace();
  const prefersReducedMotion = useReducedMotionConfig();
  const discovered = useQuery(requestsQueries.discover());
  const kinds = useRequestableKinds();
  const held = useQuery(sessionQueries.permissions()).data?.permissions;
  const { watcher } = useShell();
  const isKnown = useQuery(requestsQueries.availability()).data !== undefined;
  const browsing = readBrowsing(place.requestsView);
  const finding = readDiscoverSearch(place.requestsView);
  const found = readDiscoverFound(place.requestsView);
  const shown = requestsViewShown(place.requestsView);
  const showing =
    !isKnown || requestsViewsFor(kinds).some((view) => view.id === shown) ? shown : 'discover';

  const ask = (asking: string) => {
    go({ asking });
  };

  const studioName =
    discovered.data?.studios.find((studio) => studio.id === browsing?.studio)?.name ?? null;

  if (held !== undefined && !held.includes('requests.ask') && !held.includes('requests.askMusic')) {
    return (
      <main className="flex flex-1 flex-col px-4 sm:px-6">
        <ErrorState
          quiet
          size="page"
          icon={InboxIcon}
          title={say('screens.requestsPage.requestingIsOff')}
          detail={
            watcher?.mayRequest === false
              ? say('screens.requestsPage.theOwnerCanAllowIt')
              : say('screens.requestsPage.anAdministratorCanAllowIt')
          }
        />
      </main>
    );
  }

  return (
    <PageCard
      header={
        <div className="flex min-h-10 flex-wrap items-center gap-3">
          <PageTitle className="me-auto font-display text-4xl font-medium">
            {say('common.explore')}
          </PageTitle>
        </div>
      }
    >
      <motion.div
        key={place.requestsView ?? 'discover'}
        initial={{ opacity: 0, y: prefersReducedMotion === true ? 0 : 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          prefersReducedMotion === true
            ? { duration: 0.2 }
            : { type: 'spring', duration: 0.45, bounce: 0.15 }
        }
        className="flex flex-col gap-6 px-[var(--rail-lane)]"
      >
        {found !== null ? (
          <>
            <span className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-semibold tracking-tight text-text">
                {describeCatalogueSearch(found)}
              </h2>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  go({ requestsView: viewOfDiscoverSearch(found.query) });
                }}
              >
                {say('screens.requestsPage.backToResults')}
              </Button>
            </span>

            <CatalogueGrid browsing={found} onAsk={ask} />
          </>
        ) : showing === 'discover' && finding !== null ? (
          <>
            <span className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-semibold tracking-tight text-text">
                {say('screens.requestsPage.resultsForQuery', { query: finding })}
              </h2>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  go({ requestsView: null });
                }}
              >
                {say('screens.requestsPage.backToExplore')}
              </Button>
            </span>

            <DiscoverResults
              query={finding}
              onAsk={ask}
              onSeeAll={(searching) => {
                go({ requestsView: viewOfDiscoverFound(searching) });
              }}
            />
          </>
        ) : showing === 'discover' ? (
          <DiscoverShelves
            onAsk={ask}
            onBrowse={(next) => {
              go({ requestsView: viewOfBrowsing(next) });
            }}
            onOpenRequests={() => {
              go({ requestsView: 'mine' });
            }}
            onBrowseStudio={(studioId) => {
              go({
                requestsView: viewOfBrowsing({
                  kind: 'film',
                  list: 'popular',
                  studio: studioId,
                }),
              });
            }}
          />
        ) : browsing !== null && (!isKnown || kinds.has(browsing.kind)) ? (
          <>
            <h2 className="text-2xl font-semibold tracking-tight text-text">
              {describeBrowsing(browsing, studioName)}
            </h2>

            <CatalogueBrowser key={browsing.kind} browsing={browsing} onAsk={ask} />
          </>
        ) : showing === 'books' ? (
          <BooksDiscover onAsk={ask} />
        ) : (
          <RequestsList
            onAsk={ask}
            onOpen={(kind, mediaId) => {
              go(placeOfArrival(kind, mediaId));
            }}
          />
        )}
      </motion.div>
    </PageCard>
  );
};

RequestsPage.displayName = 'RequestsPage';

export { RequestsPage };
