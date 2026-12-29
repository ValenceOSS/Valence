import type { Reason } from '@ValenceContracts/schemas/PlaybackPlan';
import { t } from '@ValenceI18n/t';

const REASON_NAMES: Readonly<Record<Reason['code'], string>> = {
  ClientSupportsSource: t('screens.admin.reasonNames.clientSupportsSource'),
  ContainerNotSupported: t('screens.admin.reasonNames.containerNotSupported'),
  VideoCodecNotSupported: t('screens.admin.reasonNames.videoCodecNotSupported'),
  VideoProfileNotSupported: t('screens.admin.reasonNames.videoProfileNotSupported'),
  VideoBitrateAboveLimit: t('screens.admin.reasonNames.videoBitrateAboveLimit'),
  VideoResolutionAboveLimit: t('screens.admin.reasonNames.videoResolutionAboveLimit'),
  VideoRangeNotSupported: t('screens.admin.reasonNames.videoRangeNotSupported'),
  VideoNotSegmentable: t('screens.admin.reasonNames.videoNotSegmentable'),
  VideoLevelNotSupported: t('screens.admin.reasonNames.videoLevelNotSupported'),
  VideoFramerateNotSupported: t('screens.admin.reasonNames.videoFramerateNotSupported'),
  InterlacedVideoNotSupported: t('screens.admin.reasonNames.interlacedVideoNotSupported'),
  RefFramesNotSupported: t('screens.admin.reasonNames.refFramesNotSupported'),
  AnamorphicVideoNotSupported: t('screens.admin.reasonNames.anamorphicVideoNotSupported'),
  VideoRotationNotSupported: t('screens.admin.reasonNames.videoRotationNotSupported'),
  AudioSampleRateNotSupported: t('screens.admin.reasonNames.audioSampleRateNotSupported'),
  AudioProfileNotSupported: t('screens.admin.reasonNames.audioProfileNotSupported'),
  AudioCodecNotSupported: t('screens.admin.reasonNames.audioCodecNotSupported'),
  AudioChannelsAboveLimit: t('screens.admin.reasonNames.audioChannelsAboveLimit'),
  AudioBitrateAboveLimit: t('screens.admin.reasonNames.audioBitrateAboveLimit'),
  SubtitleFormatNotSupported: t('screens.admin.reasonNames.subtitleFormatNotSupported'),
  SubtitleNotCarryableInContainer: t('screens.admin.reasonNames.subtitleNotCarryableInContainer'),
  UserForcedTranscode: t('screens.admin.reasonNames.userForcedTranscode'),
  ClientCouldNotPlayTheCopy: t('screens.admin.reasonNames.clientCouldNotPlayTheCopy'),
};

export { REASON_NAMES };
