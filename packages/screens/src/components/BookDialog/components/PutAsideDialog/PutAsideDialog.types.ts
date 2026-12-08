type PutAsideDialogProps = {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  onPutAside: (note: string | null) => void;
};

export type { PutAsideDialogProps };
