import { useEffect, useRef } from 'react';
import { useAnimate, useReducedMotionConfig } from 'motion/react';
import { FIELD_TEXT } from '@ValenceUI/tokens/FIELD_TEXT';
import { cn } from '@ValenceUI/cn';
import { TextField } from '@ValenceUI/TextField';
import { PinPad } from './components/PinPad/PinPad';
import type { PinFieldProps } from './PinField.types';

const FULL_AFTER = 180;

const SHAKE = { x: [0, -12, 10, -8, 6, -3, 0] };

const SHAKES_FOR = { duration: 0.3, ease: 'easeOut' } as const;

/**
 * Where a PIN is typed: a box for each of its digits, each typed digit shown as a dot and the box the
 * next one goes in lit while the field has focus, and beneath them a pad to press the digits on, as
 * a phone's lock screen asks for its passcode. The typing itself is done by a TextField laid unseen
 * over the boxes, so a keyboard, pasting and a password manager all work as they would anywhere,
 * and the description is read out from there. The PIN is handed on the moment its last digit is
 * in, once that digit's dot has had a moment to show. A new wrong PIN shakes the boxes, except for
 * somebody who has asked for less motion, and the error is said once, beneath them, as an alert.
 * While a PIN is being checked the field keeps its focus but takes no digits.
 *
 * @param label - What the PIN is for.
 * @param digits - How many digits a PIN has.
 * @param value - The digits typed so far.
 * @param onValueChange - Told the digits, anything else typed or pasted taken out.
 * @param onFull - Told the PIN once all its digits are in.
 * @param description - A line under the label.
 * @param error - What is wrong with what was typed.
 * @param wrongs - How many times a PIN was wrong, each new one shaking the boxes.
 * @param isNew - Whether a new PIN is being chosen, so a password manager offers to save it.
 * @param isDisabled - Whether it takes no digits for now, while a PIN is being checked.
 * @param hasFocusOnMount - Whether it takes focus as it appears.
 * @param className - Extra classes for the caller's own layout.
 */
const PinField = ({
  label,
  digits,
  value,
  onValueChange,
  onFull,
  description,
  error,
  wrongs = 0,
  isNew = false,
  isDisabled = false,
  hasFocusOnMount = false,
  className,
}: PinFieldProps) => {
  const [row, animate] = useAnimate<HTMLDivElement>();
  const isStill = useReducedMotionConfig() === true;
  const filling = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shaken = useRef(wrongs);
  const next = Math.min(value.length, digits - 1);

  useEffect(() => {
    const isNewWrong = wrongs > shaken.current;

    shaken.current = wrongs;

    if (isNewWrong && !isStill) {
      void animate(row.current, SHAKE, SHAKES_FOR);
    }
  }, [wrongs, isStill, animate, row]);

  useEffect(
    () => () => {
      if (filling.current !== null) {
        clearTimeout(filling.current);
      }
    },
    [],
  );

  /**
   * Takes what was typed, pressed or pasted as the digits, and hands the PIN on once it is whole.
   *
   * @param typed - The digits as they now stand, anything else in them taken out.
   */
  const take = (typed: string) => {
    if (isDisabled || filling.current !== null) {
      return;
    }

    const kept = typed.replace(/\D/gu, '').slice(0, digits);

    onValueChange(kept);

    if (kept.length === digits && value.length < digits && onFull !== undefined) {
      filling.current = setTimeout(() => {
        filling.current = null;
        onFull(kept);
      }, FULL_AFTER);
    }
  };

  return (
    <div data-slot="pin-field" className={cn('flex flex-col items-center gap-4', className)}>
      <div className="group/pin flex flex-col items-center gap-1.5">
        <span aria-hidden className="text-[0.8125rem] font-medium text-text">
          {label}
        </span>

        {description === undefined ? null : (
          <p aria-hidden className={cn(FIELD_TEXT.note, 'text-center')}>
            {description}
          </p>
        )}

        <div ref={row} className="relative flex gap-2.5">
          {Array.from({ length: digits }, (_, at) => (
            <span
              key={at}
              aria-hidden
              data-slot="pin-box"
              className={cn(
                'flex h-14 w-12 items-center justify-center rounded-lg border bg-[var(--surface-hover)] backdrop-blur-xl',
                'transition-[border-color,box-shadow] duration-[var(--duration-instant)] ease-[var(--ease-out)] motion-reduce:transition-none',
                error === undefined ? 'border-[var(--surface-line)]' : 'border-destructive',
                at === next ? 'group-focus-within/pin:focus-ring' : '',
              )}
            >
              {at < value.length ? (
                <span className="size-2.5 rounded-full bg-text motion-safe:animate-in motion-safe:zoom-in-50" />
              ) : null}
              {at === value.length ? (
                <span className="hidden h-5 w-px animate-pulse bg-text group-focus-within/pin:block motion-reduce:animate-none" />
              ) : null}
            </span>
          ))}

          <TextField
            label={label}
            value={value}
            onValueChange={take}
            type="password"
            inputMode="numeric"
            autoComplete={isNew ? 'new-password' : 'off'}
            isLabelHidden
            isBare
            hasFocusOnMount={hasFocusOnMount}
            {...(description === undefined ? {} : { description })}
            className={cn(
              'absolute inset-0 gap-0',
              '[&>span]:h-full [&>span]:border-0 [&>span]:p-0 [&_input]:h-full [&_input]:cursor-text [&_input]:opacity-0',
              '[&_p]:sr-only',
            )}
          />
        </div>
      </div>

      <p role="alert" className={cn(FIELD_TEXT.error, 'min-h-5 text-center')}>
        {error}
      </p>

      <PinPad
        isDisabled={isDisabled}
        onDigit={(digit) => {
          take(value + digit);
        }}
        onDelete={() => {
          take(value.slice(0, -1));
        }}
      />
    </div>
  );
};

PinField.displayName = 'PinField';

export { PinField };
