import { useRef } from "react";
import type { KeyboardEvent, MouseEvent } from "react";
import { cn } from "@ValenceUI/cn";
import { TextField } from "@ValenceUI/TextField";
import { FIELD_SURFACE } from "@ValenceUI/tokens/FIELD_SURFACE";
import type { PartsFieldProps } from "@ValenceUI/PartsField.types";

const NUMBER =
  "shrink-0 [&_input]:h-6 [&_input]:w-auto [&_input]:min-w-[1ch] [&_input]:px-0 [&_input]:field-sizing-content [&_input]:tabular-nums";

/**
 * One field made of small numbers typed in place, each followed by a word such as h, min or a colon,
 * as a length of time or a time of day is written: 1 h 30 min, 20 : 00. Pressing anywhere on a part,
 * its word included, takes you to its number with it chosen, so typing replaces it; a part that
 * fills the rest of the field takes the presses there too. What is typed is handed back as it
 * changes and kept once Enter is pressed or a number is left.
 *
 * @param label - What the field is, read out for the whole of it.
 * @param parts - The numbers, in order, each with what it is read out as and the word after it.
 * @param onCommit - Told to keep what is typed.
 * @param trailing - Anything drawn at the end, inside the field, such as a menu of choices.
 * @param isInvalid - Whether what is typed makes nothing that can be kept, which edges the field red.
 * @param hasFocusOnMount - Whether the first number takes the focus as the field appears.
 * @param className - Extra classes for the caller's own layout.
 */
const PartsField = ({
  label,
  parts,
  onCommit,
  trailing,
  isInvalid = false,
  hasFocusOnMount = false,
  className,
}: PartsFieldProps) => {
  const fields = useRef<(HTMLInputElement | null)[]>([]);

  const pointTo = (at: number) => (event: MouseEvent) => {
    const field = fields.current[at] ?? null;

    if (event.target !== field) {
      event.preventDefault();
      field?.focus();
      field?.select();
    }
  };

  const keepOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      onCommit();
    }
  };

  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        FIELD_SURFACE,
        "flex h-8 items-center pe-[3px] text-[0.8125rem] text-text-muted",
        "hover:border-[var(--surface-divider)] focus-within:focus-ring",
        isInvalid ? "border-destructive" : "",
        className,
      )}
    >
      {parts.map((part, at) => (
        <div
          key={part.label}
          className={cn(
            "flex h-full cursor-text items-center gap-1 pe-2",
            at === 0 ? "ps-3" : "",
            part.isFilling === true ? "min-w-0 flex-1" : "",
          )}
          onMouseDown={pointTo(at)}
        >
          <TextField
            ref={(element) => {
              fields.current[at] = element;
            }}
            label={part.label}
            isLabelHidden
            isInset
            value={part.value}
            onValueChange={part.onValueChange}
            inputMode="numeric"
            hasFocusOnMount={hasFocusOnMount && at === 0}
            onBlur={onCommit}
            onKeyDown={keepOnEnter}
            className={NUMBER}
          />
          {part.after === undefined ? null : <span className="truncate">{part.after}</span>}
        </div>
      ))}

      {trailing}
    </div>
  );
};

PartsField.displayName = "PartsField";

export { PartsField };
