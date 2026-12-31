import type { TitleField } from "@ValenceContracts/schemas/TitleEdit";
import { t } from "@ValenceI18n/t";

/**
 * What an empty field of a title shows before anything is entered: what to write there, or the kind
 * of thing it takes, such as a language code.
 *
 * @param field - The field.
 * @returns What to show, or nothing for a field whose control says it already.
 */
const placeholderOf = (field: TitleField): string | undefined => {
  switch (field) {
    case "title":
      return t("screens.adminArea.titleDetails.placeholder.theNameItsShownUnder");
    case "originalTitle":
      return t("screens.adminArea.titleDetails.placeholder.theNameInItsOwnLanguage");
    case "tagline":
      return t("screens.adminArea.titleDetails.placeholder.aShortLineUnderTheName");
    case "overview":
      return t("screens.adminArea.titleDetails.placeholder.whatItsAboutInAFewSentences");
    case "releaseDate":
      return t("screens.adminArea.titleDetails.placeholder.pickADate");
    case "addedAt":
      return t("screens.adminArea.titleDetails.placeholder.pickADate");
    case "status":
      return t("screens.adminArea.titleDetails.placeholder.itsStatus");
    case "genres":
      return t("screens.adminArea.titleDetails.placeholder.addAGenre");
    case "tags":
      return t("screens.adminArea.titleDetails.placeholder.addATag");
    case "studios":
      return t("screens.adminArea.titleDetails.placeholder.addAStudio");
    case "networks":
      return t("screens.adminArea.titleDetails.placeholder.addANetwork");
    case "originalLanguage":
      return t("screens.adminArea.titleDetails.placeholder.aLanguageCode");
    case "countries":
      return t("screens.adminArea.titleDetails.placeholder.aCountryCode");
    case "creators":
      return t("screens.adminArea.titleDetails.placeholder.addACreator");
    case "directors":
      return t("screens.adminArea.titleDetails.placeholder.addADirector");
    case "writers":
      return t("screens.adminArea.titleDetails.placeholder.addAWriter");
    case "rating":
      return t("screens.adminArea.titleDetails.placeholder.fromNoughtToTen");
    case "rottenTomatoes":
      return t("screens.adminArea.titleDetails.placeholder.fromNoughtToAHundred");
    case "imdbId":
      return t("screens.adminArea.titleDetails.placeholder.anImdbId");
    case "tvdbId":
      return t("screens.adminArea.titleDetails.placeholder.aTvdbId");
    case "anilistId":
      return t("screens.adminArea.titleDetails.placeholder.anAnilistId");
    case "malId":
      return t("screens.adminArea.titleDetails.placeholder.aMyAnimeListId");
    case "note":
      return t("screens.adminArea.titleDetails.placeholder.aNoteForAdministrators");
    case "sortTitle":
    case "trailer":
    case "certifications":
    case "cast":
    case "guestStars":
      return undefined;
  }
};

export { placeholderOf };
