import { t } from "@ValenceI18n/t";

const QUEUE_KIND_LABELS: Record<string, string> = {
  preview: t("screens.adminArea.describeQueueKind.makingAPreview"),
  thumbnails: t("screens.adminArea.describeQueueKind.drawingScrubPreviews"),
  fingerprint: t("screens.adminArea.describeQueueKind.comparingEpisodeAudio"),
  creditFrames: t("screens.adminArea.describeQueueKind.lookingForTheCredits"),
  keyframes: t("screens.adminArea.describeQueueKind.readingKeyframes"),
  faces: t("screens.adminArea.describeQueueKind.lookingForFaces"),
  songs: t("screens.adminArea.describeQueueKind.listeningForSongs"),
  renditions: t("screens.adminArea.describeQueueKind.encodingVersions"),
  downloads: t("screens.adminArea.describeQueueKind.preparingADownload"),
};

/**
 * Names a queue entry in words rather than in the identifier the service uses, falling back to that
 * identifier for any kind added since — an unfamiliar name is more use than a blank.
 *
 * @param kind - The queue entry's kind, as the service reports it.
 * @returns What to call it.
 */
const describeQueueKind = (kind: string): string => QUEUE_KIND_LABELS[kind] ?? kind;

export { describeQueueKind };
