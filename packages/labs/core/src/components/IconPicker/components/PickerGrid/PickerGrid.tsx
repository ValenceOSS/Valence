import { Search } from "@keyline-icons/react";
import { EmojiPicker } from "frimousse";
import { useState } from "react";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { iconData } from "@ValenceLabs/core/components/IconPicker/components/PickerGrid/iconData";
import { PickerCell } from "@ValenceLabs/core/components/IconPicker/components/PickerCell/PickerCell";
import { PickerGroupName } from "@ValenceLabs/core/components/IconPicker/components/PickerGroupName/PickerGroupName";
import { PickerLook } from "@ValenceLabs/core/components/IconPicker/PickerLook";
import { SkinToneButton } from "@ValenceLabs/core/components/IconPicker/components/SkinToneButton/SkinToneButton";

const PARTS = { Emoji: PickerCell, CategoryHeader: PickerGroupName };

type PickerGridProps = {
  kind: "icons" | "emoji";
  colour: string;
  chosen: string | null;
  onPick: (value: string) => void;
};

/** The picker's grid of icons or emoji in named groups, found by searching with our Input, walked with the arrow keys and chosen with Enter, with the emoji's skin tone chosen beside the search. */
const PickerGrid = ({ kind, colour, chosen, onPick }: PickerGridProps) => {
  const [query, setQuery] = useState("");
  const noun = kind === "icons" ? "icons" : "emoji";
  return (
    <PickerLook value={{ kind, colour, chosen }}>
      <EmojiPicker.Root
        key={kind}
        className="flex min-h-0 flex-col gap-2.5"
        columns={8}
        {...(kind === "icons" ? { resolveEmojiData: iconData } : {})}
        onEmojiSelect={({ emoji }) => onPick(emoji)}
      >
        <EmojiPicker.Search
          className="sr-only"
          value={query}
          tabIndex={-1}
          aria-hidden="true"
          readOnly
        />
        <div className="flex items-center gap-1.5 [&&>.v-input]:min-w-0 [&&>.v-input]:flex-1 [&>:first-child]:min-w-0 [&>:first-child]:flex-1">
          <Input
            size="sm"
            shape="pill"
            icon={Search}
            placeholder={`Search ${noun}`}
            aria-label={`Search ${noun}`}
            value={query}
            onValueChange={setQuery}
            frimousse-search=""
          />
          {kind === "emoji" ? <SkinToneButton /> : null}
        </div>
        <EmojiPicker.Viewport
          className="v-ip-emoji-grid -mx-1 px-1 min-h-24 flex-none h-[min(260px,calc(var(--available-height,600px)-160px))] max-h-none overflow-y-auto overscroll-contain [scrollbar-width:thin] [outline:0] rounded-[12px] focus-visible:[box-shadow:inset_0_0_0_2px_var(--color-ring)] [&_[frimousse-row]]:gap-0.5 [&_[frimousse-row]]:pb-0.5"
          tabIndex={0}
          aria-label={kind === "icons" ? "Icons" : "Emoji"}
        >
          <EmojiPicker.Loading className="grid min-h-[120px] place-items-center [margin:12px_0] text-center text-[length:var(--text-sm)] text-muted">
            <Spinner label={`Loading ${noun}`} size="sm" />
          </EmojiPicker.Loading>
          <EmojiPicker.Empty className="grid min-h-[120px] place-items-center [margin:12px_0] text-center text-[length:var(--text-sm)] text-muted">
            {({ search }) => `Nothing matches “${search}”.`}
          </EmojiPicker.Empty>
          <EmojiPicker.List components={PARTS} />
        </EmojiPicker.Viewport>
      </EmojiPicker.Root>
    </PickerLook>
  );
};
PickerGrid.displayName = "PickerGrid";

export { PickerGrid };
