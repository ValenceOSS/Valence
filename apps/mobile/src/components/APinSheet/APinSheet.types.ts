type APinSheetProps = {
  isOpen: boolean;
  title: string;
  why?: string;
  onClose: () => void;
  onSet: (pin: string) => Promise<string | null>;
};

export type { APinSheetProps };
