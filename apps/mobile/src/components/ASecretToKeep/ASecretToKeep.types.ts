type ASecretToKeepProps = {
  says: string;
  secrets: readonly { name: string; value: string }[];
  onDone: () => void;
};

export type { ASecretToKeepProps };
