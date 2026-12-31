import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { pageInTheLibrary } from "@ValenceMobile/components/SignedIn/pageInTheLibrary";
import type { QueryClient } from "@tanstack/react-query";
import type { MediaRequestKind } from "@ValenceContracts/schemas/MediaRequest";
import type { APage } from "@ValenceMobile/components/SignedIn/SignedIn.types";

/**
 * The page to open for something somebody wants to ask about: its own page in the library where it is
 * already known to be there, so the page that would ask for it is never opened only to be swapped
 * away mid-slide, or the page that asks for it otherwise.
 *
 * @param cache - What has already been read, and nothing more; this never waits on the network.
 * @param about - What kind of thing it is.
 * @param id - The id it was listed under.
 * @returns The page to open.
 */
const pageToAskAbout = (cache: QueryClient, about: MediaRequestKind, id: string): APage => {
  const standing = cache.getQueryData(requestsQueries.askable(about, id).queryKey)?.standing;

  return standing?.status === "library" &&
    standing.mediaId !== null &&
    (about === "film" || about === "series")
    ? pageInTheLibrary(about, standing.mediaId)
    : { kind: "asking", about, id };
};

export { pageToAskAbout };
