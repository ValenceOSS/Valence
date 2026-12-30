import { askForSeries, fetchSeriesDownloadOffer } from "@ValenceClient/downloads/fetchDownloads";
import { thePhonesProfile } from "@ValenceMobile/playback/thePhonesProfile";
import { chooseADownloadQuality } from "@ValenceMobile/downloads/chooseADownloadQuality";
import { t } from "@ValenceI18n/t";

/**
 * Offers the qualities some of a programme can be downloaded at, each costed across every episode
 * asked for, and asks the server to prepare them, which this phone then fetches once each is ready.
 *
 * @param seriesId - The programme.
 * @param title - What it is called, for the sheet.
 * @param mediaIds - The episodes wanted.
 * @returns Whether anything was asked for.
 */
const askToKeepAProgrammeOnThisPhone = async (
  seriesId: string,
  title: string,
  mediaIds: readonly string[],
): Promise<boolean> => {
  if (mediaIds.length === 0) {
    return false;
  }

  const offer = await fetchSeriesDownloadOffer(seriesId, thePhonesProfile(), mediaIds);

  if (offer === null || offer.options.length === 0) {
    return false;
  }

  const quality = await chooseADownloadQuality(
    offer,
    t("common.downloadTitle", { title }),
    t("common.count.episodes", { count: mediaIds.length }),
  );

  if (quality === null) {
    return false;
  }

  return (await askForSeries(seriesId, quality, [], mediaIds)).length > 0;
};

export { askToKeepAProgrammeOnThisPhone };
