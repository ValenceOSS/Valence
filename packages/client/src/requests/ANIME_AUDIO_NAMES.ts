import { t } from '@ValenceI18n/t';
import type { AnimeAudioPolicy } from '@ValenceContracts/schemas/AnimeAudioPolicy';

const ANIME_AUDIO_NAMES: Readonly<Record<AnimeAudioPolicy, string>> = {
  subbed: t('common.subtitles'),
  dubbed: t('client.requests.animeAudio.dubbed'),
  dual: t('client.requests.animeAudio.dual'),
  subbedUntilDubbed: t('client.requests.animeAudio.subbedUntilDubbed'),
};

export { ANIME_AUDIO_NAMES };
