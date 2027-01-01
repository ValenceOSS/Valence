import { Autocomplete } from "@base-ui/react/autocomplete";
import { Search, X } from "@keyline-icons/react";
import { useRef, useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { useHighlightPill } from "@ValenceLabs/core/components/Dropdown/useHighlightPill";
import { Kbd } from "@ValenceLabs/core/components/Kbd/Kbd";
import type {
  CommandPaletteGroup,
  CommandPaletteItem,
  CommandPaletteProps,
} from "@ValenceLabs/core/components/CommandPalette/CommandPalette.types";
import { matches } from "@ValenceLabs/core/components/CommandPalette/matches";
import "@ValenceLabs/core/components/Dropdown/dropdown.css";
import { dialogFootStyles } from "@ValenceLabs/core/components/DialogFooter/dialogFootStyles";
import { dialogHeadStyles } from "@ValenceLabs/core/components/DialogHeader/dialogHeadStyles";
import { cn } from "@ValenceLabs/core/functions/cn";
import { dropdownHighlightStyles } from "@ValenceLabs/core/components/Dropdown/dropdownHighlightStyles";
import { dropdownItemStyles } from "@ValenceLabs/core/components/Dropdown/dropdownItemStyles";
import { dropdownPopupStyles } from "@ValenceLabs/core/components/Dropdown/dropdownPopupStyles";

/** A search box over places to go and things to do, in a Dialog that opens at once unless told to fade in, and is driven from the keyboard, where arrows move through the results, Enter chooses one and Escape closes it. A narrow screen is filled by it and has a button to close it in place of the hints about keys. */
const CommandPalette = ({
  label,
  open,
  onOpenChange,
  groups,
  onSelect,
  query,
  onQueryChange,
  placeholder = "Search",
  emptyLabel = "Nothing matches that",
  closeKey = "Esc",
  closeLabel = "Close",
  moveLabel = "Move",
  chooseLabel = "Open",
  instant = true,
}: CommandPaletteProps) => {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const pill = useRef<HTMLSpanElement | null>(null);
  useHighlightPill(el, pill);
  const choose = (item: CommandPaletteItem) => {
    onSelect(item.id);
    onOpenChange(false);
  };
  const searched = onQueryChange !== undefined;
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      instant={instant}
      focusFirst
      label={label}
      className="v-palette [&&]:w-[min(40rem,92vw)] [&&]:max-h-[min(40rem,76vh)] max-sm:[&&]:max-h-dvh max-sm:[&&]:w-full"
    >
      <Autocomplete.Root
        open
        inline
        items={groups.map((group) => ({ value: group.heading, items: group.items }))}
        autoHighlight="always"
        keepHighlight
        itemToStringValue={(item: CommandPaletteItem) => item.label}
        filter={searched ? null : matches}
        {...(searched ? { value: query ?? "", onValueChange: onQueryChange } : {})}
      >
        <div
          className={cn(
            dialogHeadStyles(),
            "[&&]:min-h-16 [&&]:flex-row [&&]:items-center [&&]:justify-start [&&]:gap-3 [&&]:[padding:0_20px_0_24px]",
          )}
        >
          <Search className="size-5 flex-none text-muted" aria-hidden="true" />
          <Autocomplete.Input
            className="min-w-0 flex-1 h-full m-0 p-0 cursor-auto [border:0] bg-transparent appearance-none box-content [corner-shape:round] [outline:none] [font:500_16px/1_var(--font-sans)] text-text caret-accent [letter-spacing:inherit] [word-spacing:inherit] [text-transform:inherit] [text-indent:inherit] [text-shadow:inherit] [text-align:inherit] placeholder:font-normal placeholder:text-muted"
            placeholder={placeholder}
            aria-label={label}
          />
          <span className="flex max-sm:hidden">
            <Kbd keys={[closeKey]} size="sm" />
          </span>
          <Button
            variant="ghost"
            size="sm"
            icon={X}
            label={closeLabel}
            className="sm:hidden"
            onClick={() => onOpenChange(false)}
          />
        </div>
        <div
          ref={setEl}
          className={cn(
            dropdownPopupStyles(),
            "min-w-0! min-h-0! flex-1! overflow-y-auto! overscroll-contain! p-2! [border:0]! rounded-none! [background:none]! [box-shadow:none]! [will-change:auto]! [&_.v-palette-groups>*]:animate-none! [&_.dd-hl]:rounded-[calc(28px*var(--round))]!",
          )}
        >
          <Autocomplete.Empty className="not-empty:px-4 not-empty:py-10 not-empty:text-center not-empty:text-[14px] not-empty:text-muted">
            {emptyLabel}
          </Autocomplete.Empty>
          <Autocomplete.List className="v-palette-groups grid gap-1">
            {(group: CommandPaletteGroup & { value: string }) => (
              <Autocomplete.Group key={group.value} items={group.items}>
                <Autocomplete.GroupLabel className="[padding:10px_16px_6px] text-[12px] font-medium text-muted">
                  {group.value}
                </Autocomplete.GroupLabel>
                <Autocomplete.Collection>
                  {(item: CommandPaletteItem) => {
                    const Icon = item.icon;
                    return (
                      <Autocomplete.Item
                        key={item.id}
                        value={item}
                        onClick={() => choose(item)}
                        className={cn(
                          dropdownItemStyles(),
                          "gap-3! rounded-[calc(28px*var(--round))]! [padding:9px_16px]!",
                        )}
                      >
                        {Icon === undefined ? null : <Icon aria-hidden="true" />}
                        <span className="grid min-w-0 flex-1 gap-0.5">
                          <span className="truncate text-[14px] font-medium">{item.label}</span>
                          {item.detail === undefined ? null : (
                            <span className="truncate text-[13px] text-muted">{item.detail}</span>
                          )}
                        </span>
                        {item.shortcut === undefined ? null : (
                          <Kbd keys={item.shortcut} size="sm" />
                        )}
                      </Autocomplete.Item>
                    );
                  }}
                </Autocomplete.Collection>
              </Autocomplete.Group>
            )}
          </Autocomplete.List>
          <span ref={pill} className={dropdownHighlightStyles()} aria-hidden="true" />
        </div>
        <div
          className={cn(
            dialogFootStyles(),
            "[&&]:min-h-11 [&&]:justify-start [&&]:gap-5 [&&]:[padding:0_24px] [&&]:text-[12px] [&&]:text-muted [&>span]:inline-flex [&>span]:items-center [&>span]:gap-2 max-sm:[&&]:hidden",
          )}
          aria-hidden="true"
        >
          <span>
            <Kbd keys={["↑", "↓"]} size="sm" />
            {moveLabel}
          </span>
          <span>
            <Kbd keys={["↵"]} size="sm" />
            {chooseLabel}
          </span>
        </div>
      </Autocomplete.Root>
    </Dialog>
  );
};
CommandPalette.displayName = "CommandPalette";

export { CommandPalette };
