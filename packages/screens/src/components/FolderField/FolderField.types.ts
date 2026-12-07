type FolderFieldProps = {
  label: string;
  value: string;
  onValueChange: (folder: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  description?: string;
  error?: string;
  isLabelHidden?: boolean;
};

export type { FolderFieldProps };
