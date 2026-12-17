type RichTextInputProps = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  limit: number;
  placeholder?: string;
  lines?: number;
  maxLines?: number;
  disabled?: boolean;
  readOnly?: boolean;
  className?: string;
  'aria-label'?: string;
};

export type { RichTextInputProps };
