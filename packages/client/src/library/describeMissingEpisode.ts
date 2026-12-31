import type { EpisodeOnTheWay } from "@ValenceContracts/schemas/CatalogueTitle";
import { nameEpisodeOnTheWay } from "@ValenceClient/requests/nameEpisodeOnTheWay";
import { t } from "@ValenceI18n/t";

/**
 * What an episode a library is missing says beneath its name: that it is not in any library, or,
 * once somebody has asked for it, how far it has got, each with when it aired where that is known.
 *
 * @param airs - When it aired or airs, in words, or nothing where the catalogue does not date it.
 * @param onTheWay - How far it has got, where somebody asked for it.
 * @returns The line.
 */
const describeMissingEpisode = (
  airs: string,
  onTheWay: EpisodeOnTheWay["state"] | null,
): string => {
  if (airs === "") {
    return onTheWay === null ? t("common.notInTheLibrary") : nameEpisodeOnTheWay(onTheWay);
  }

  switch (onTheWay) {
    case null:
      return t("common.notInThisLibraryAirs", { airs });
    case "awaitingApproval":
      return t("client.library.describeMissingEpisode.waitingForApprovalAirs", { airs });
    case "requested":
      return t("client.library.describeMissingEpisode.requestedAirs", { airs });
    case "downloading":
      return t("client.library.describeMissingEpisode.downloadingAirs", { airs });
  }
};

export { describeMissingEpisode };
