import type { MusicHomeSection } from '@ValenceContracts/schemas/MusicPreferences';

type CustomiseMusicHomeProps = {
  isOpen: boolean;
  onClose: () => void;
};

type SectionRow = { id: MusicHomeSection };

export type { CustomiseMusicHomeProps, SectionRow };
