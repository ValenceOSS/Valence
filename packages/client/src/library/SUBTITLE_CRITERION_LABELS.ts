import { t } from '@ValenceI18n/t';
import type { SubtitleCriterion } from '@ValenceContracts/schemas/SubtitleFinding';

const SUBTITLE_CRITERION_LABELS = {
  source: t('common.source'),
  edition: t('screens.findSubtitlesDialog.edition'),
  releaseGroup: t('screens.profileEditor.customFormats.releaseGroup'),
  resolution: t('common.resolution'),
  videoCodec: t('screens.profileEditor.customFormats.videoCodec'),
  audioCodec: t('screens.findSubtitlesDialog.audioCodec'),
  streamingService: t('screens.findSubtitlesDialog.streamingService'),
  frameRate: t('tv.player.streamStats.frameRate'),
} as const satisfies Record<SubtitleCriterion, string>;

export { SUBTITLE_CRITERION_LABELS };
