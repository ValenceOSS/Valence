import { X as XIcon } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';
import { blankRule } from '@ValenceClient/smart/blankRule';
import { Sentence } from '@ValenceScreens/components/Sentence/Sentence';
import { nameSmartRuleKind } from '@ValenceScreens/smart/nameSmartRuleKind';
import type { ReactNode } from 'react';
import type { RuleDraft } from '@ValenceClient/smart/SmartDraft';
import type { SmartRuleRowProps } from './SmartRuleRow.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const STARS = ['1', '2', '3', '4', '5'] as const;

/**
 * One rule of a smart playlist or smart collection, read along a line: what it is about, how it
 * compares, and the genres, libraries or numbers it compares with, then a button that takes it
 * away. Its fields say what they are by their placeholders and are named for whoever is listening.
 *
 * @param rule - The rule as it is being edited.
 * @param kinds - The kinds of rule it may be.
 * @param genres - The genres there are to choose among.
 * @param libraries - The libraries there are to choose among.
 * @param note - Something worth knowing about the rule as it stands, or nothing.
 * @param problem - Why it can't be saved yet, or nothing.
 * @param onChange - Told the rule as it changes.
 * @param onRemove - Takes it away.
 */
const SmartRuleRow = ({
  rule,
  kinds,
  genres,
  libraries,
  note,
  problem,
  onChange,
  onRemove,
}: SmartRuleRowProps) => {
  const choice = (label: string, options: readonly { id: string; label: string }[]) => (
    <Select
      aria-label={label}
      size="sm"
      value={rule.choice}
      onValueChange={(next) => {
        if (next !== null) {
          onChange({ ...rule, choice: next });
        }
      }}
      className="w-40"
    >
      {options.map((option) => (
        <SelectItem key={option.id} value={option.id}>
          {option.label}
        </SelectItem>
      ))}
    </Select>
  );

  const number = (field: 'first' | 'second', label: string) => (
    <Input
      aria-label={label}
      size="sm"
      inputMode="decimal"
      placeholder={label}
      value={rule[field]}
      onValueChange={(next) => {
        onChange({ ...rule, [field]: next });
      }}
      className="w-28"
    />
  );

  const phrase = (sentence: ReactNode) => (
    <span className="flex flex-wrap items-center gap-2 text-sm text-text-muted">{sentence}</span>
  );

  const counted = (field: 'first' | 'second') => {
    const said = Number(rule[field].replace(',', '.'));

    return Number.isFinite(said) ? said : 0;
  };

  const picker = (label: string, options: readonly { id: string; label: string }[]) => (
    <Select
      multiple
      aria-label={label}
      size="sm"
      placeholder={label}
      value={[...rule.picked]}
      onValueChange={(next) => {
        onChange({ ...rule, picked: next });
      }}
      className="min-w-40 flex-1"
    >
      {options.map((option) => (
        <SelectItem key={option.id} value={option.id}>
          {option.label}
        </SelectItem>
      ))}
    </Select>
  );

  const yesOrNo = [
    { id: 'is', label: say('screens.smartRules.yes') },
    { id: 'isNot', label: say('screens.profilesPanel.describeProfile.no') },
  ];

  const controlsOf = (draft: RuleDraft) => {
    switch (draft.kind) {
      case 'liked':
      case 'followedArtist':
        return choice(say('screens.smartRules.condition'), yesOrNo);
      case 'genre':
        return (
          <>
            {choice(say('screens.smartRules.condition'), [
              { id: 'is', label: say('screens.smartRules.isAnyOf') },
              { id: 'isNot', label: say('screens.smartRules.isNoneOf') },
            ])}
            {picker(
              say('common.genre'),
              [...new Set([...genres, ...draft.picked])].map((genre) => ({
                id: genre,
                label: genre,
              })),
            )}
          </>
        );
      case 'released':
        return phrase(
          <Sentence
            words="screens.smartRules.fromTo"
            fillings={{
              from: number('first', say('server.webhooks.discordEmbedFor.from')),
              to: number('second', say('screens.smartRules.to')),
            }}
          />,
        );
      case 'plays':
        return phrase(
          <Sentence
            words="screens.smartRules.fromToTimes"
            fillings={{
              from: number('first', say('screens.smartRules.atLeast')),
              to: number('second', say('screens.smartRules.atMost')),
            }}
          />,
        );
      case 'lastPlayed':
        return (
          <>
            {choice(say('screens.smartRules.condition'), [
              { id: 'within', label: say('screens.smartRules.inTheLast') },
              { id: 'notWithin', label: say('screens.smartRules.notInTheLast') },
            ])}
            {phrase(
              <Sentence
                counted="common.count.days"
                count={counted('first')}
                fillings={{ count: number('first', say('screens.smartRules.days')) }}
              />,
            )}
          </>
        );
      case 'added':
        return phrase(
          <Sentence
            counted="screens.smartRules.inTheLastDays"
            count={counted('first')}
            fillings={{ count: number('first', say('screens.smartRules.days')) }}
          />,
        );
      case 'runtime':
        return phrase(
          <Sentence
            words="screens.smartRules.fromToMinutes"
            fillings={{
              from: number('first', say('screens.smartRules.atLeast')),
              to: number('second', say('screens.smartRules.atMost')),
            }}
          />,
        );
      case 'watched':
        return choice(say('screens.smartRules.condition'), [
          { id: 'unwatched', label: say('screens.smartRules.notStarted') },
          { id: 'inProgress', label: say('common.inProgress') },
          { id: 'finished', label: say('common.finished') },
          { id: 'notFinished', label: say('screens.smartRules.notFinished') },
        ]);
      case 'rating':
        return phrase(
          <Sentence
            words="screens.smartRules.atLeastOutOfTen"
            fillings={{ rating: number('first', say('screens.smartRules.atLeast')) }}
          />,
        );
      case 'yourStars':
        return choice(
          say('screens.smartRules.condition'),
          STARS.map((stars) => ({
            id: stars,
            label: sayCount('screens.smartRules.starsOrMore', Number(stars)),
          })),
        );
      case 'library':
        return picker(
          say('common.libraries'),
          libraries.map((one) => ({ id: one.id, label: one.name })),
        );
      case 'ageRating':
        return number('first', say('screens.smartRules.upToAge'));
    }
  };

  return (
    <li className="flex flex-col gap-1.5 px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <Select
          aria-label={say('screens.smartRules.rule')}
          size="sm"
          value={rule.kind}
          onValueChange={(next) => {
            const kind = kinds.find((one) => one === next);

            if (kind !== undefined && kind !== rule.kind) {
              onChange(blankRule(kind, rule.key));
            }
          }}
          className="w-44"
        >
          {kinds.map((kind) => (
            <SelectItem key={kind} value={kind}>
              {nameSmartRuleKind(kind)}
            </SelectItem>
          ))}
        </Select>

        {controlsOf(rule)}

        <Button
          variant="ghost"
          size="xs"
          icon={XIcon}
          label={say('screens.smartRules.removeThisRule')}
          onClick={onRemove}
          className="ms-auto"
        />
      </div>

      {note === null ? null : <p className="text-[0.8125rem] text-text-muted">{note}</p>}

      {problem === null ? null : (
        <p role="alert" className="text-[0.8125rem] text-danger">
          {problem}
        </p>
      )}
    </li>
  );
};

SmartRuleRow.displayName = 'SmartRuleRow';

export { SmartRuleRow };
