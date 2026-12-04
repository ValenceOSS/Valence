import { useState } from 'react';
import { ChevronRight } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { FramedPicture } from '@ValenceUI/FramedPicture';
import { Icon } from '@ValenceUI/Icon';
import { Logo } from '@ValenceUI/Logo';
import { cn } from '@ValenceUI/cn';
import type { ServerChoiceProps } from './ServerChoice.types';
import { say } from '@ValenceI18n/say';

const TWO_LINES = '\u00a0';

/**
 * One server to press, as the phone lists them: its logo, or Valence's mark where it has none or
 * its logo cannot be read, what it is called and, beneath, where it is, over the picture behind its
 * sign-in screen, blurred, faded onto black and darkened, where it has one. Its words are light over
 * it whatever the theme, so they stay clear even over a picture that is pure white. Every choice is as
 * tall as one with both lines, so one known only by its address is not the odd one out.
 *
 * @param choice - The server, with what to call it, where it is and its logo.
 * @param onChoose - Told its address when it is pressed.
 * @param isDisabled - Whether pressing is held off.
 */
const ServerChoice = ({ choice, onChoose, isDisabled }: ServerChoiceProps) => {
  const [missing, setMissing] = useState<ReadonlySet<string>>(() => new Set());
  const logo = choice.logo ?? null;
  const backdrop = choice.backdrop ?? null;
  const isMissing = (picture: string) => () => {
    setMissing((was) => new Set(was).add(picture));
  };
  const hasBackdrop = backdrop !== null && !missing.has(backdrop);

  return (
    <Button
      type="button"
      variant="secondary"
      size="none"
      className={cn(
        'relative w-full items-center gap-3 overflow-hidden rounded-xl px-4 py-3 text-start',
        hasBackdrop && 'text-on-scrim',
      )}
      disabled={isDisabled}
      aria-label={choice.detail === undefined ? choice.label : `${choice.label}, ${choice.detail}`}
      onClick={() => {
        onChoose(choice.address);
      }}
    >
      {backdrop === null || !hasBackdrop ? null : (
        <span
          aria-hidden
          data-backdrop={backdrop}
          className="pointer-events-none absolute inset-0 bg-shade"
        >
          <span className="absolute -inset-4 opacity-55 blur-xl">
            <FramedPicture src={backdrop} frame={null} aspect={4} onError={isMissing(backdrop)} />
          </span>
          <span className="absolute inset-0 bg-gradient-to-r from-shade/50 via-shade/40 to-shade/25" />
        </span>
      )}

      {logo === null || missing.has(logo) ? (
        <span className="relative flex size-7 shrink-0 items-center justify-center">
          <Logo
            size={18}
            {...(hasBackdrop ? { isCurrentColour: true } : { isSolid: true })}
            label={say('common.valence')}
          />
        </span>
      ) : (
        <span
          role="img"
          aria-label={say('common.logoOfName', { name: choice.label })}
          className="relative size-7 shrink-0 overflow-hidden rounded-md"
        >
          <FramedPicture
            src={logo}
            frame={null}
            aspect={1}
            className="object-contain"
            onError={isMissing(logo)}
          />
        </span>
      )}

      <span className="relative grid min-w-0 flex-1">
        <span aria-hidden className="invisible col-start-1 row-start-1 flex flex-col">
          <span>{TWO_LINES}</span>
          <span className="text-xs">{TWO_LINES}</span>
        </span>

        <span className="col-start-1 row-start-1 flex min-w-0 flex-col justify-center">
          <span className="truncate">{choice.label}</span>

          {choice.detail === undefined ? null : (
            <span
              className={cn(
                'truncate text-xs font-normal',
                hasBackdrop ? 'text-on-scrim/70' : 'text-text-muted',
              )}
            >
              {choice.detail}
            </span>
          )}
        </span>
      </span>

      <Icon
        of={ChevronRight}
        tone={hasBackdrop ? 'inherit' : 'muted'}
        className={cn('relative', hasBackdrop && 'text-on-scrim/70')}
      />
    </Button>
  );
};

ServerChoice.displayName = 'ServerChoice';

export { ServerChoice };
