import { useRef, useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { EditableList } from '@ValenceLabs/core/components/EditableList/EditableList';
import { EditableListRow } from '@ValenceLabs/core/components/EditableListRow/EditableListRow';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';

type Rule = { key: string; kind: string; value: string };

const KINDS = [
  { id: 'genre', label: 'Genre', hint: 'Drama' },
  { id: 'released', label: 'Released after', hint: '1990' },
  { id: 'ageRating', label: 'Age rating', hint: '12' },
  { id: 'runtime', label: 'Runs under', hint: '120 minutes' },
] as const;

const hintOf = (kind: string) => KINDS.find((one) => one.id === kind)?.hint ?? '';

const Rules = ({ starts }: { starts: readonly Rule[] }) => {
  const [rules, setRules] = useState<readonly Rule[]>(starts);
  const made = useRef(0);

  return (
    <EditableList
      label="Rules"
      addLabel="Add a rule"
      empty="With no rules, it holds every film and show you can see."
      onAdd={() => {
        made.current += 1;
        const unused = KINDS.find((kind) => !rules.some((rule) => rule.kind === kind.id));
        setRules([
          ...rules,
          { key: `new-${String(made.current)}`, kind: unused?.id ?? 'genre', value: '' },
        ]);
      }}
    >
      {rules.map((rule) => (
        <EditableListRow
          key={rule.key}
          removeLabel="Remove this rule"
          onRemove={() => {
            setRules(rules.filter((one) => one.key !== rule.key));
          }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <Select
              size="sm"
              aria-label="Rule"
              value={rule.kind}
              onValueChange={(next) => {
                if (next !== null) {
                  setRules(
                    rules.map((one) => (one.key === rule.key ? { ...one, kind: next } : one)),
                  );
                }
              }}
              className="w-44"
            >
              {KINDS.map((kind) => (
                <SelectItem key={kind.id} value={kind.id}>
                  {kind.label}
                </SelectItem>
              ))}
            </Select>
            <Input
              size="sm"
              aria-label="Value"
              placeholder={hintOf(rule.kind)}
              value={rule.value}
              onValueChange={(next) => {
                setRules(
                  rules.map((one) => (one.key === rule.key ? { ...one, value: next } : one)),
                );
              }}
              className="min-w-32 flex-1"
            />
          </div>
        </EditableListRow>
      ))}
    </EditableList>
  );
};

const EditableListPage = () => (
  <Section
    title="EditableList"
    note="An EditableList holds rows somebody builds up one at a time, like a smart collection's rules. Each EditableListRow carries its own controls and an × at its end, and a button beneath adds another. A row added while the list is showing opens into place, and one taken away folds shut before it goes, with the focus moving to the add button rather than falling to the page; with less motion asked for, rows come and go at once. While there are no rows a line says what that means."
  >
    <Demo title="A smart collection's rules" wide>
      <Rules
        starts={[
          { key: 'a', kind: 'genre', value: 'Drama' },
          { key: 'b', kind: 'ageRating', value: '12' },
        ]}
      />
    </Demo>
    <Demo title="With no rules yet" wide>
      <Rules starts={[]} />
    </Demo>
  </Section>
);

EditableListPage.displayName = 'EditableListPage';

export { EditableListPage };
