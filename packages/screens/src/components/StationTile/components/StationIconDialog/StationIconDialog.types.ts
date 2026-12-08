import type { RadioStation } from '@ValenceContracts/schemas/RadioStation';

type StationIconDialogProps = {
  station: RadioStation;
  isOpen: boolean;
  onClose: () => void;
};

export type { StationIconDialogProps };
