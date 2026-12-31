import { PageTitle } from "@ValenceScreens/components/PageTitle/PageTitle";
import { useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useWheelInto } from "@ValenceScreens/navigation/useWheelInto";
import { motion, useReducedMotionConfig } from "motion/react";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { usePlace } from "@ValenceScreens/navigation/usePlace";
import { placeOfArrival } from "@ValenceScreens/requests/placeOfArrival";
import { describeBrowsing } from "@ValenceScreens/requests/describeBrowsing";
import { readBrowsing } from "@ValenceScreens/requests/readBrowsing";
import { viewOfBrowsing } from "@ValenceScreens/requests/viewOfBrowsing";
import { requestsViewShown } from "@ValenceScreens/requests/requestsViewShown";
import { requestsViewsFor } from "@ValenceScreens/requests/requestsViewsFor";
import { useRequestableKinds } from "@ValenceClient/requests/useRequestableKinds";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import { useShell } from "@ValenceClient/shell/useShell";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Inbox as InboxIcon } from "@keyline-icons/react";
import { CatalogueBrowser } from "@ValenceScreens/components/RequestsPage/components/CatalogueBrowser/CatalogueBrowser";
import { DiscoverShelves } from "@ValenceScreens/components/RequestsPage/components/DiscoverShelves/DiscoverShelves";
import { BooksDiscover } from "@ValenceScreens/components/RequestsPage/components/BooksDiscover/BooksDiscover";
import { RequestsList } from "@ValenceScreens/components/RequestsPage/components/RequestsList/RequestsList";
import { DiscoverResults } from "@ValenceScreens/components/RequestsPage/components/DiscoverResults/DiscoverResults";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { readDiscoverSearch } from "@ValenceScreens/requests/readDiscoverSearch";
import { readDiscoverFound } from "@ValenceScreens/requests/readDiscoverFound";
import { viewOfDiscoverFound } from "@ValenceScreens/requests/viewOfDiscoverFound";
import { describeCatalogueSearch } from "@ValenceClient/requests/describeCatalogueSearch";
import { CatalogueGrid } from "@ValenceScreens/components/RequestsPage/components/CatalogueGrid/CatalogueGrid";
import { viewOfDiscoverSearch } from "@ValenceScreens/requests/viewOfDiscoverSearch";
import { t } from "@ValenceI18n/t";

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
  const page = useRef<HTMLElement>(null);

  useWheelInto(page);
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
    !isKnown || requestsViewsFor(kinds).some((view) => view.id === shown) ? shown : "discover";

  const ask = (asking: string) => {
    go({ asking });
  };

  const studioName =
    discovered.data?.studios.find((studio) => studio.id === browsing?.studio)?.name ?? null;

  if (held !== undefined && !held.includes("requests.ask") && !held.includes("requests.askMusic")) {
    return (
      <main className="flex flex-1 flex-col px-4 sm:px-6">
        <ErrorState
          quiet
          size="page"
          icon={InboxIcon}
          title={t("screens.requestsPage.requestingIsOff")}
          detail={
            watcher?.mayRequest === false
              ? t("screens.requestsPage.theOwnerCanAllowIt")
              : t("screens.requestsPage.anAdministratorCanAllowIt")
          }
        />
      </main>
    );
  }

  return (
    <main
      ref={page}
      className="flex h-[calc(100*var(--app-svh,1svh)-var(--nav-clearance)-var(--music-bar-room,0px))] min-h-[28rem] flex-col"
    >
      <PageTitle className="sr-only">{t("common.explore")}</PageTitle>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-raised [--rail-lane:1rem] sm:[--rail-lane:1.5rem]">
        <motion.div
          key={place.requestsView ?? "discover"}
          initial={{ opacity: 0, y: prefersReducedMotion === true ? 0 : 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            prefersReducedMotion === true
              ? { duration: 0.2 }
              : { type: "spring", duration: 0.45, bounce: 0.15 }
          }
          className="flex flex-col gap-8 px-[var(--rail-lane)] pt-6 pb-10"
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
                  {t("screens.requestsPage.backToResults")}
                </Button>
              </span>

              <CatalogueGrid browsing={found} onAsk={ask} />
            </>
          ) : showing === "discover" && finding !== null ? (
            <>
              <span className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-2xl font-semibold tracking-tight text-text">
                  {t("screens.requestsPage.resultsForQuery", { query: finding })}
                </h2>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    go({ requestsView: null });
                  }}
                >
                  {t("screens.requestsPage.backToExplore")}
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
          ) : showing === "discover" ? (
            <DiscoverShelves
              onAsk={ask}
              onBrowse={(next) => {
                go({ requestsView: viewOfBrowsing(next) });
              }}
              onOpenRequests={() => {
                go({ requestsView: "mine" });
              }}
              onBrowseStudio={(studioId) => {
                go({
                  requestsView: viewOfBrowsing({
                    kind: "film",
                    list: "popular",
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
          ) : showing === "books" ? (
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
      </div>
    </main>
  );
};

RequestsPage.displayName = "RequestsPage";

export { RequestsPage };
