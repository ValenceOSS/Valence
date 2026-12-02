type TrustedOriginsDialogProps = {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  origins: readonly string[];
  configuredOrigins: readonly string[];
  browserOrigin: string | null;
};

export type { TrustedOriginsDialogProps };
