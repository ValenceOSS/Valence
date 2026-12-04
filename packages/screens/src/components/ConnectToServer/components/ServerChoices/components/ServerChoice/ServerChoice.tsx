import { useState } from 'react';
import { ChevronRight } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { FramedPicture } from '@ValenceUI/FramedPicture';
import { Icon } from '@ValenceUI/Icon';
import { Logo } from '@ValenceUI/Logo';
import type { ServerChoiceProps } from './ServerChoice.types';
import { say } from '@ValenceI18n/say';

/**
 * One server to press, as the phone lists them: its logo, or Valence's mark where it has none or
 * its logo cannot be read, what it is called and, beneath, where it is.
 *
 * @param choice - The server, with what to call it, where it is and its logo.
 * @param onChoose - Told its address when it is pressed.
 * @param isDisabled - Whether pressing is held off.
 */
const ServerChoice = ({ choice, onChoose, isDisabled }: ServerChoiceProps) => {
  const [missing, setMissing] = useState<string | null>(null);
  const logo = choice.logo ?? null;

  return (
    <Button
      type="button"
      variant="secondary"
      size="none"
      className="w-full items-center gap-3 rounded-xl px-4 py-3 text-start"
      disabled={isDisabled}
      aria-label={choice.detail === undefined ? choice.label : `${choice.label}, ${choice.detail}`}
      onClick={() => {
        onChoose(choice.address);
      }}
    >
      {logo === null || logo === missing ? (
        <span className="flex size-7 shrink-0 items-center justify-center">
          <Logo size={18} isSolid label={say('common.valence')} />
        </span>
      ) : (
        <span
          role="img"
          aria-label={say('common.logoOfName', { name: choice.label })}
          className="size-7 shrink-0 overflow-hidden rounded-md"
        >
          <FramedPicture
            src={logo}
            frame={null}
            aspect={1}
            className="object-contain"
            onError={() => {
              setMissing(logo);
            }}
          />
        </span>
      )}

      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate">{choice.label}</span>

        {choice.detail === undefined ? null : (
          <span className="truncate text-xs font-normal text-text-muted">{choice.detail}</span>
        )}
      </span>

      <Icon of={ChevronRight} tone="muted" />
    </Button>
  );
};

ServerChoice.displayName = 'ServerChoice';

export { ServerChoice };
