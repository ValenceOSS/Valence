type NameDialogProps = {
  title: string;
  initialName: string;
  longest: number;
  isOpen: boolean;
  onClose: () => void;
  onSave: (name: string) => Promise<boolean>;
};

export type { NameDialogProps };
