import { canKeepFiles } from "@ValenceClient/downloads/canKeepFiles";
import { t } from "@ValenceI18n/t";

/**
 * The line under a page's name at the head of an account page, saying what the page holds, on
 * every client: the phone and the web name some pages differently, so both names are known.
 *
 * @param page - The page's id.
 * @returns The line, or nothing where the page's name says enough.
 */
const accountPageDetail = (page: string): string | null => {
  switch (page) {
    case "profile":
      return t("common.profileDetail");
    case "appearance":
      return t("common.appearanceDetail");
    case "watching":
    case "playback":
      return t("common.whileWatchingDetail");
    case "home":
      return t("common.chooseWhatShowsOnYourHomePage");
    case "downloads":
      return canKeepFiles()
        ? t("screens.downloadsDialog.onceOneIsOnThisDevice")
        : t("screens.downloadsDialog.whatYouHaveAskedForOn");
    case "requests":
      return t("common.requestsDetail");
    case "inbox":
      return t("common.inboxDetail");
    case "history":
      return t("common.historyDetail");
    case "hidden":
      return t("common.hiddenDetail");
    case "links":
    case "shares":
      return t("common.sharesDetail");
    case "profiles":
      return t("common.profilesDetail");
    case "security":
      return t("common.securityDetail");
    case "devices":
      return t("common.devicesDetail");
    default:
      return null;
  }
};

export { accountPageDetail };
