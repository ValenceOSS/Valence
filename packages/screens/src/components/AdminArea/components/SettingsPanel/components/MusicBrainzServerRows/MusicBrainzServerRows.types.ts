import type { MusicBrainzServer } from '@ValenceContracts/schemas/MusicBrainzServer';

type MusicBrainzServerRowsProps = {
  server: MusicBrainzServer;
  onSaved: () => void;
};

export type { MusicBrainzServerRowsProps };
