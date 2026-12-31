import type { PointerEvent } from "react";
import { Delete } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import type { PinPadProps } from "@ValenceLabs/core/components/PinField/components/PinPad/PinPad.types";

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

const KEY = "size-14 text-xl tabular-nums";

/**
 * Keeps the focus in the PIN while a key is pressed, so a keyboard on a phone does not close.
 *
 * @param event - The press.
 */
const keepsTheFocus = (event: PointerEvent<HTMLButtonElement>) => {
  event.preventDefault();
};

/**
 * The digits to tap a PIN in with, for a screen with no keyboard to hand: a phone, a tablet, or a
 * television's remote moving between the keys.
 */
const PinPad = ({ onDigit, onDelete, deleteLabel, disabled = false }: PinPadProps) => {
  /**
   * Draws the key for one digit.
   *
   * @param digit - The digit.
   * @returns Its key.
   */
  const digitKey = (digit: string) => (
    <Button
      key={digit}
      variant="secondary"
      shape="pill"
      morph={false}
      className={KEY}
      disabled={disabled}
      onPointerDown={keepsTheFocus}
      onClick={() => {
        onDigit(digit);
      }}
    >
      {digit}
    </Button>
  );

  return (
    <div
      data-slot="pin-pad"
      className="grid grid-cols-[repeat(3,3.5rem)] justify-center gap-x-5 gap-y-3"
    >
      {DIGITS.map(digitKey)}
      <span aria-hidden="true" />
      {digitKey("0")}
      <Button
        variant="ghost"
        shape="pill"
        icon={Delete}
        label={deleteLabel}
        tooltip={false}
        className={KEY}
        disabled={disabled}
        onPointerDown={keepsTheFocus}
        onClick={onDelete}
      />
    </div>
  );
};
PinPad.displayName = "PinPad";

export { PinPad };
