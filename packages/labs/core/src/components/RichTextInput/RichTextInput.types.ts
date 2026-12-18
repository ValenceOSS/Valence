type RichTextInputProps = {
  value?: string | undefined;
  defaultValue?: string | undefined;
  onValueChange?: ((value: string) => void) | undefined;
  limit: number;
  placeholder?: string | undefined;
  lines?: number | undefined;
  maxLines?: number | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  className?: string | undefined;
  'aria-label'?: string;
};

export type { RichTextInputProps };
