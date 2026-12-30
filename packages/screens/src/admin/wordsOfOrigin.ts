import type { MediaOrigin } from "@ValenceContracts/schemas/MediaOrigin";
import { t } from "@ValenceI18n/t";

/**
 * Says in a few words where a library file came from, and that it is linked to a download where it
 * shares its data with one still on the disk, naming the download client or app where it is known.
 *
 * @param origin - Where it came from.
 * @returns What to say.
 */
const wordsOfOrigin = ({ source, via, link }: MediaOrigin): string => {
  const isLinked = link === "linked";

  switch (source) {
    case "download":
    case "handOff":
      if (isLinked) {
        return via === null
          ? t("screens.admin.wordsOfOrigin.linkedToADownload")
          : t("screens.admin.wordsOfOrigin.linkedToADownloadVia", { client: via });
      }

      if (source === "handOff") {
        return via === null
          ? t("screens.admin.wordsOfOrigin.fetchedByAConnectedApp")
          : t("screens.admin.wordsOfOrigin.fetchedByApp", { app: via });
      }

      return via === null
        ? t("common.downloaded")
        : t("screens.admin.wordsOfOrigin.downloadedVia", { client: via });
    case "upload":
      return t("screens.admin.wordsOfOrigin.uploaded");
    case "import":
      return via === null
        ? t("screens.admin.wordsOfOrigin.imported")
        : t("screens.admin.wordsOfOrigin.importedFrom", { source: via });
    case "disk":
      return isLinked
        ? t("screens.admin.wordsOfOrigin.foundOnDiskLinked")
        : t("screens.admin.wordsOfOrigin.foundOnDisk");
  }
};

export { wordsOfOrigin };
