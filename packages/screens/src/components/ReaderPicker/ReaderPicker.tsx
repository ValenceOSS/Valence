import {
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  ChevronsUpDown as ChevronsUpDownIcon,
} from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownGroup } from "@ValenceLabs/core/components/DropdownGroup/DropdownGroup";
import { DropdownRadioGroup } from "@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup";
import { DropdownRadioItem } from "@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import type { ReaderPickerProps } from "@ValenceScreens/components/ReaderPicker/ReaderPicker.types";

/**
 * One place in a book to jump to — a page, a chapter, an entry in the contents — with a step either
 * side of it.
 *
 * What is chosen reads as a field, its name above its value, and opens into the whole list; the
 * arrows either side take one step without opening anything, which is how somebody mostly moves. An
 * arrow with nowhere to go is shown but cannot be pressed, so the row does not change shape at the
 * start and the end of a book.
 *
 * @param label - What is being chosen: a page, a chapter.
 * @param value - What is chosen now, as it should read.
 * @param options - Everything that could be chosen.
 * @param selectedId - Which of them is chosen.
 * @param onSelect - Told what was chosen from the list.
 * @param onPrevious - Takes one step back, where there is one.
 * @param onNext - Takes one step on, where there is one.
 * @param previousLabel - What stepping back is called, for anybody not looking at the arrow.
 * @param nextLabel - What stepping on is called.
 */
const ReaderPicker = ({
  label,
  value,
  options,
  selectedId,
  onSelect,
  onPrevious,
  onNext,
  previousLabel,
  nextLabel,
}: ReaderPickerProps) => (
  <div className="flex items-stretch gap-2">
    <Button
      variant="secondary"
      icon={ChevronLeftIcon}
      label={previousLabel}
      disabled={onPrevious === undefined}
      className="h-auto shrink-0"
      onClick={onPrevious}
    />

    <Button
      variant="secondary"
      morph={false}
      tooltip={false}
      aria-label={label}
      className="h-auto min-w-0 flex-1 justify-between gap-2 py-2 text-start"
    >
      <span className="flex min-w-0 flex-col items-start gap-0.5">
        <span className="text-xs font-normal text-muted">{label}</span>
        <span className="max-w-full truncate text-sm text-text">{value}</span>
      </span>
      <Icon of={ChevronsUpDownIcon} size={15} tone="muted" className="shrink-0" />
      <ButtonMenu align="start" maxHeight={420}>
        <DropdownGroup label={label}>
          <DropdownRadioGroup
            value={selectedId}
            onValueChange={(id: string) => {
              onSelect(id);
            }}
          >
            {options.map((option) => (
              <DropdownRadioItem
                key={option.id}
                value={option.id}
                {...(option.detail === undefined ? {} : { detail: option.detail })}
              >
                {option.label}
              </DropdownRadioItem>
            ))}
          </DropdownRadioGroup>
        </DropdownGroup>
      </ButtonMenu>
    </Button>

    <Button
      variant="secondary"
      icon={ChevronRightIcon}
      label={nextLabel}
      disabled={onNext === undefined}
      className="h-auto shrink-0"
      onClick={onNext}
    />
  </div>
);

ReaderPicker.displayName = "ReaderPicker";

export { ReaderPicker };
