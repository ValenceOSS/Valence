type TagSuggestion = { value: string; count?: number | undefined };

type TagsFieldProps = {
  label: string;
  values: readonly string[];
  onValuesChange: (values: string[]) => void;
  suggestions?: readonly TagSuggestion[] | undefined;
  placeholder?: string | undefined;
  hideLabel?: boolean | undefined;
  disabled?: boolean | undefined;
  className?: string | undefined;
};

export type { TagSuggestion, TagsFieldProps };
