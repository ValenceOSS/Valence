type RichTextFieldProps = {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  limit: number;
  placeholder?: string;
  description?: string;
  disabled?: boolean;
  className?: string;
};

export type { RichTextFieldProps };
