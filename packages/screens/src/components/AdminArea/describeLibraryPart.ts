import type { LibraryPart } from '@ValenceContracts/schemas/LibraryPart';
import { t } from '@ValenceI18n/t';

const PARTS: Record<LibraryPart, { label: string; description: string }> = {
  descriptions: {
    label: t('screens.adminArea.describeLibraryPart.descriptions'),
    description: t('screens.adminArea.describeLibraryPart.overviewsTaglinesGenresAndTheCatalogue'),
  },
  cast: {
    label: t('common.cast'),
    description: t('screens.adminArea.describeLibraryPart.whoIsInEachFilmAnd'),
  },
  ageRatings: {
    label: t('screens.adminArea.describeLibraryPart.ageRatings'),
    description: t('screens.adminArea.describeLibraryPart.certificatesAndTheAgesTheyAllow'),
  },
  trailers: {
    label: t('screens.adminArea.describeLibraryPart.trailers'),
    description: t('screens.adminArea.describeLibraryPart.trailersFoundInTheCatalogueNot'),
  },
  artwork: {
    label: t('common.artwork'),
    description: t('screens.adminArea.describeLibraryPart.postersBackdropsAndEpisodeStillsAnd'),
  },
  logos: {
    label: t('screens.adminArea.describeLibraryPart.logos'),
    description: t('screens.adminArea.describeLibraryPart.theLetteringEachTitleIsWritten'),
  },
  previews: {
    label: t('common.previewClips'),
    description: t('screens.adminArea.describeLibraryPart.theClipsThatPlayWhenHovering'),
  },
  scrubPreviews: {
    label: t('screens.adminArea.describeLibraryPart.scrubPreviews'),
    description: t('screens.adminArea.describeLibraryPart.thePicturesShownWhenDraggingAlong'),
  },
  intros: {
    label: t('screens.adminArea.describeLibraryPart.introsAndOutros'),
    description: t('screens.adminArea.describeLibraryPart.detectedIntrosRecapsAndCreditsSeasons'),
  },
  albumCovers: {
    label: t('screens.adminArea.describeLibraryPart.albumCovers'),
    description: t('screens.adminArea.describeLibraryPart.coversFromTagsFoldersAndThe'),
  },
  artistPictures: {
    label: t('screens.adminArea.describeLibraryPart.artistPictures'),
    description: t('screens.adminArea.describeLibraryPart.picturesFromFoldersAndTheWeb'),
  },
  lyrics: {
    label: t('common.lyrics'),
    description: t('screens.adminArea.describeLibraryPart.lyricsFromTagsLyricFilesAnd'),
  },
  musicVideos: {
    label: t('screens.adminArea.describeLibraryPart.musicVideos'),
    description: t('screens.adminArea.describeLibraryPart.videosFoundOnTheWebFor'),
  },
};

/**
 * What a part of a library is called, and what clearing it takes away.
 *
 * @param part - The part.
 * @returns Its name, and a line on what it holds.
 */
const describeLibraryPart = (part: LibraryPart): { label: string; description: string } =>
  PARTS[part];

export { describeLibraryPart };
