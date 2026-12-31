import type { PointerEvent } from "react";
import { Delete as DeleteIcon } from "@keyline-icons/react";
import { Button } from "@ValenceUI/Button";
import { Icon } from "@ValenceUI/Icon";
import { t } from "@ValenceI18n/t";
import type { PinPadProps } from "@ValenceUI/PinPad.types";

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

const KEY = "size-14 text-xl font-medium tabular-nums";

/**
 * Keeps the focus where it was when a key is pressed, so the PIN's own field goes on taking the
 * keyboard and a phone's keyboard does not open.
 *
 * @param event - The press starting.
 */
const keepsTheFocus = (event: PointerEvent<HTMLButtonElement>) => {
  event.preventDefault();
};

/**
 * The pad a PIN is pressed on, as a phone's lock screen draws one: one to nine in three rows, and
 * beneath them nought and the key that takes the last digit away. Pressing a key leaves the focus
 * where it was, so typing on a keyboard carries on alongside it.
 *
 * @param onDigit - Told a digit was pressed.
 * @param onDelete - Told to take the last digit away.
 * @param isDisabled - Whether it takes no digits for now, while a PIN is being checked.
 */
const PinPad = ({ onDigit, onDelete, isDisabled }: PinPadProps) => {
  /**
   * Draws the key for one digit.
   *
   * @param digit - The digit.
   * @returns Its key.
   */
  const digitKey = (digit: string) => (
    <Button
      key={digit}
      variant="soft"
      size="none"
      isPill
      className={KEY}
      disabled={isDisabled}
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
      <span aria-hidden />
      {digitKey("0")}
      <Button
        variant="ghost"
        size="none"
        isPill
        isIconOnly
        label={t("common.delete")}
        className={KEY}
        disabled={isDisabled}
        onPointerDown={keepsTheFocus}
        onClick={onDelete}
      >
        <Icon of={DeleteIcon} size={24} />
      </Button>
    </div>
  );
};

PinPad.displayName = "PinPad";

export { PinPad };
