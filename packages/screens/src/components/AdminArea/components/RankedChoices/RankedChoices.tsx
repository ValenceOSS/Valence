import {
  ChevronDown as ChevronDownIcon,
  ChevronUp as ChevronUpIcon,
  Plus as PlusIcon,
  X as XIcon,
} from '@keyline-icons/react/fill';
import { ActionMenu } from '@ValenceUI/ActionMenu';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { SettingRow } from '@ValenceUI/SettingRow';
import { SettingInfo } from '@ValenceScreens/components/SettingInfo/SettingInfo';
import type { RankedChoicesProps } from './RankedChoices.types';
import { say } from '@ValenceI18n/say';

/**
 * A setting that is a list somebody both picks from and puts in order, as one row of a settings
 * list: what is in the list is allowed, and its place says how much it is preferred, first best.
 * Only what is allowed is listed, numbered, with arrows to move it and a cross to take it out, and
 * the rest wait in the row's menu to be added, last.
 *
 * @param label - What the choices are.
 * @param detail - What the setting decides, a press away beside its name.
 * @param options - Every choice there is.
 * @param chosen - The allowed ones, best first.
 * @param onChange - Told the allowed ones, in their new order.
 */
const RankedChoices = <Choice extends string>({
  label,
  detail,
  options,
  chosen,
  onChange,
}: RankedChoicesProps<Choice>) => {
  const labelOf = (id: Choice) => options.find((option) => option.id === id)?.label ?? id;
  const unchosen = options.filter((option) => !chosen.includes(option.id));

  const move = (from: number, to: number) => {
    const next = [...chosen];
    const [moving] = next.splice(from, 1);

    if (moving !== undefined) {
      next.splice(to, 0, moving);
      onChange(next);
    }
  };

  return (
    <div className="flex flex-col">
      <SettingRow title={label} info={<SettingInfo name={label} detail={detail} />}>
        <ActionMenu
          label={say('common.add')}
          look="labelled"
          size="sm"
          align="end"
          className="h-7 px-2.5 text-[0.8125rem]"
          isDisabled={unchosen.length === 0}
          trigger={
            <span className="flex items-center gap-1.5">
              {say('common.add')}
              <Icon of={PlusIcon} size={14} />
            </span>
          }
          groups={[
            {
              items: unchosen.map((option) => ({
                id: option.id,
                label: option.label,
                keepsOpen: true,
                onChoose: () => {
                  onChange([...chosen, option.id]);
                },
              })),
            },
          ]}
        />
      </SettingRow>

      {chosen.length === 0 ? null : (
        <ol
          aria-label={label}
          className="valence-well my-3 flex flex-col divide-y divide-[var(--surface-line)] rounded-xl"
        >
          {chosen.map((id, place) => (
            <li key={id} className="flex h-11 items-center gap-3 ps-3.5 pe-1.5">
              <span className="w-4 text-end text-xs text-text-muted tabular-nums">
                {(place + 1).toString()}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-text">
                {labelOf(id)}
              </span>

              <Button
                variant="ghost"
                size="xs"
                isIconOnly
                label={say('screens.adminArea.rankedChoices.moveIdUp', { id: labelOf(id) })}
                disabled={place === 0}
                onClick={() => {
                  move(place, place - 1);
                }}
              >
                <Icon of={ChevronUpIcon} size={14} />
              </Button>

              <Button
                variant="ghost"
                size="xs"
                isIconOnly
                label={say('screens.adminArea.rankedChoices.moveIdDown', { id: labelOf(id) })}
                disabled={place === chosen.length - 1}
                onClick={() => {
                  move(place, place + 1);
                }}
              >
                <Icon of={ChevronDownIcon} size={14} />
              </Button>

              <Button
                variant="ghost"
                size="xs"
                isIconOnly
                label={say('common.forgetName', { name: labelOf(id) })}
                onClick={() => {
                  onChange(chosen.filter((one) => one !== id));
                }}
              >
                <Icon of={XIcon} size={14} />
              </Button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
};

RankedChoices.displayName = 'RankedChoices';

export { RankedChoices };
