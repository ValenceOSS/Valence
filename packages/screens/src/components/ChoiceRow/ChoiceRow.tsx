import { ChevronRight as ChevronRightIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import type { ChoiceRowProps } from "@ValenceScreens/components/ChoiceRow/ChoiceRow.types";

/**
 * One of the things a dialog's first step offers to start from — a kind of library, a kind of
 * profile, a way to add a source, a catalogue to search — as a row with its tile, its name, a line
 * saying what it is for and an arrow on to the next step. One that cannot be chosen yet is greyed
 * out, its line saying why.
 *
 * @param label - Its name.
 * @param about - What it is for, or why it cannot be chosen.
 * @param lead - Its tile.
 * @param onChoose - Goes on with it.
 * @param isDisabled - Whether it cannot be chosen.
 */
const ChoiceRow = ({ label, about, lead, onChoose, isDisabled = false }: ChoiceRowProps) => (
  <Button
    variant="ghost"
    size="xs"
    aria-label={label}
    tooltip={false}
    morph={false}
    className="flex h-auto w-full items-center justify-start gap-3.5 px-3 py-3 text-start whitespace-normal [&>.v-btn-text]:contents"
    disabled={isDisabled}
    onClick={onChoose}
  >
    {lead}
    <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-start">
      <span className="text-sm font-medium text-text">{label}</span>
      <span className="text-xs text-muted">{about}</span>
    </span>
    <Icon of={ChevronRightIcon} size={15} tone="muted" className="shrink-0" />
  </Button>
);

ChoiceRow.displayName = "ChoiceRow";

export { ChoiceRow };
