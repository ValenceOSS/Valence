import { useMemo } from 'react';
import { Combobox } from '@ValenceLabs/core/components/Combobox/Combobox';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { say } from '@ValenceI18n/say';
import { sameWord } from './sameWord';
import type { TagsFieldProps } from './TagsField.types';

/**
 * A list of words, such as tags or genres, typed or picked from what the library already uses,
 * kept in the order given, each spelled as the library already spells it.
 */
const TagsField = ({
  label,
  values,
  onValuesChange,
  suggestions = [],
  placeholder,
  hideLabel = false,
  disabled = false,
  className,
}: TagsFieldProps) => {
  const options = useMemo(
    () =>
      suggestions
        .toSorted((one, other) => (other.count ?? 0) - (one.count ?? 0))
        .map((one) => ({ value: one.value, label: one.value })),
    [suggestions],
  );

  return (
    <Field label={label} hideLabel={hideLabel} className={className}>
      <Combobox
        multiple
        creatable
        sortable
        separator=","
        aria-label={label}
        options={options}
        value={values}
        placeholder={placeholder}
        disabled={disabled}
        emptyText={say('common.nothingMatchesThat')}
        addText={(word) => say('screens.tagsField.addWord', { word })}
        onValueChange={(next) => {
          const kept: string[] = [];

          for (const word of next) {
            const spelled =
              suggestions.find((one) => sameWord(one.value) === sameWord(word))?.value ?? word;

            if (spelled.trim() !== '' && !kept.some((one) => sameWord(one) === sameWord(spelled))) {
              kept.push(spelled.trim());
            }
          }

          onValuesChange(kept);
        }}
      />
    </Field>
  );
};

TagsField.displayName = 'TagsField';

export { TagsField };
