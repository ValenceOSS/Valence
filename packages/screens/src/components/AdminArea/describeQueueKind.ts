import { say } from '@ValenceI18n/say';

const QUEUE_KIND_LABELS: Record<string, string> = {
  preview: say('screens.adminArea.describeQueueKind.makingAPreview'),
  thumbnails: say('screens.adminArea.describeQueueKind.drawingScrubPreviews'),
  fingerprint: say('screens.adminArea.describeQueueKind.comparingEpisodeAudio'),
  creditFrames: say('screens.adminArea.describeQueueKind.lookingForTheCredits'),
  keyframes: say('screens.adminArea.describeQueueKind.readingKeyframes'),
  faces: say('screens.adminArea.describeQueueKind.lookingForFaces'),
  songs: say('screens.adminArea.describeQueueKind.listeningForSongs'),
  renditions: say('screens.adminArea.describeQueueKind.encodingVersions'),
  downloads: say('screens.adminArea.describeQueueKind.preparingADownload'),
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
