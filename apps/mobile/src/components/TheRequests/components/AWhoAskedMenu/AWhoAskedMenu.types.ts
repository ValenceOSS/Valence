import type { AnAsker } from '@ValenceMobile/hooks/useAskedBy';

type AWhoAskedMenuProps = {
  people: readonly AnAsker[];
  chosen: AnAsker | null;
  onChoose: (who: string | null) => void;
};

export type { AWhoAskedMenuProps };
