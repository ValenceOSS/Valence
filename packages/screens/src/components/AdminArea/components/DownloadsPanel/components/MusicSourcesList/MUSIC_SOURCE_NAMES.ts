import type { MusicSourceKind } from '@ValenceContracts/schemas/MusicSources';
import { say } from '@ValenceI18n/say';

const MUSIC_SOURCE_NAMES: Record<MusicSourceKind, () => string> = {
  soulseek: () => say('screens.adminArea.releaseColumns.soulseek'),
  torrent: () => say('screens.adminArea.releaseColumns.torrent'),
  usenet: () => say('screens.adminArea.releaseColumns.usenet'),
};

export { MUSIC_SOURCE_NAMES };
