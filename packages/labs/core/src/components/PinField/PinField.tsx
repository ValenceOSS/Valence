import { useEffect, useRef } from "react";
import { reduced } from "@ValenceLabs/core/animations/reduced";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { OtpInput } from "@ValenceLabs/core/components/OtpInput/OtpInput";
import { cn } from "@ValenceLabs/core/functions/cn";
import { PinPad } from "@ValenceLabs/core/components/PinField/components/PinPad/PinPad";
import type { PinFieldProps } from "@ValenceLabs/core/components/PinField/PinField.types";

const FULL_AFTER = 180;

const SHAKE: Keyframe[] = [0, -12, 10, -8, 6, -3, 0].map((x) => ({
  transform: `translateX(${x.toString()}px)`,
}));

/**
 * Where a PIN is typed: a box for each digit, each one typed shown as a dot, and keys to tap it in
 * on a screen with no keyboard. Once the last digit is in, it waits a moment so that digit's dot is
 * seen, then hands the PIN on. Each new wrong PIN shakes the boxes, unless motion is turned down.
 *
 * @param label - What the PIN is for, read out and shown above the boxes.
 * @param length - How many digits it has.
 * @param value - The digits typed so far.
 * @param onValueChange - Called with the digits as they change.
 * @param onComplete - Called with the PIN once every digit is in.
 * @param description - A line under the label.
 * @param error - What was wrong, shown under the boxes.
 * @param wrongs - How many times a PIN has been wrong; each rise shakes the boxes.
 * @param choosing - Whether a new PIN is being chosen, so a password manager offers to keep it.
 * @param disabled - Whether it takes no digits for now.
 * @param autoFocus - Whether the boxes take the focus as they appear.
 * @param keypad - Whether the keys to tap it in are shown.
 * @param deleteLabel - What the key that takes a digit back is called.
 * @param className - Extra classes for the caller's own layout.
 */
const PinField = ({
  label,
  length = 4,
  value,
  onValueChange,
  onComplete,
  description,
  error,
  wrongs = 0,
  choosing = false,
  disabled = false,
  autoFocus = false,
  keypad = true,
  deleteLabel = "Delete",
  className,
}: PinFieldProps) => {
  const row = useRef<HTMLDivElement>(null);
  const shaken = useRef(wrongs);
  const filling = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const isNewWrong = wrongs > shaken.current;

    shaken.current = wrongs;

    const element = row.current;

    if (isNewWrong && !reduced() && element !== null && "animate" in element) {
      element.animate(SHAKE, { duration: 300, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
    }
  }, [wrongs]);

  useEffect(
    () => () => {
      if (filling.current !== null) {
        clearTimeout(filling.current);
      }
    },
    [],
  );

  /**
   * Takes what was typed, tapped or pasted as the digits, and hands the PIN on once it is whole.
   *
   * @param typed - The digits as they now stand.
   */
  const take = (typed: string) => {
    if (disabled || filling.current !== null) {
      return;
    }

    const kept = typed.replace(/\D/gu, "").slice(0, length);

    onValueChange(kept);

    if (kept.length === length && value.length < length && onComplete !== undefined) {
      filling.current = setTimeout(() => {
        filling.current = null;
        onComplete(kept);
      }, FULL_AFTER);
    }
  };

  return (
    <div data-slot="pin-field" className={cn("flex flex-col items-center gap-4", className)}>
      <Field
        label={label}
        description={description}
        error={error}
        invalid={error !== undefined}
        className="justify-items-center text-center *:first:justify-center"
      >
        <div ref={row}>
          <OtpInput
            length={length}
            mask
            size="lg"
            value={value}
            onValueChange={take}
            autoFocus={autoFocus}
            autoComplete={choosing ? "new-password" : "off"}
          />
        </div>
      </Field>

      {keypad ? (
        <PinPad
          disabled={disabled}
          deleteLabel={deleteLabel}
          onDigit={(digit) => {
            take(value + digit);
          }}
          onDelete={() => {
            take(value.slice(0, -1));
          }}
        />
      ) : null}
    </div>
  );
};
PinField.displayName = "PinField";

export { PinField };
